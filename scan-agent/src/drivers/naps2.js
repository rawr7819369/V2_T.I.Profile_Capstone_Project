import { spawn } from 'node:child_process'
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  DEFAULT_SCANNER_CAPABILITIES,
  parseCapabilitiesByDevice,
} from '../capabilities.js'

function runCommand(executable, args, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Scan cancelled.', 'AbortError'))
      return
    }

    const child = spawn(executable, args, {
      windowsHide: true,
      shell: false,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let stdout = ''
    let stderr = ''

    const abort = () => child.kill()
    signal?.addEventListener('abort', abort, { once: true })
    child.stdout.setEncoding('utf8').on('data', chunk => {
      if (stdout.length < 1024 * 1024) stdout += chunk.slice(0, 1024 * 1024 - stdout.length)
    })
    child.stderr.setEncoding('utf8').on('data', chunk => {
      if (stderr.length < 1024 * 1024) stderr += chunk.slice(0, 1024 * 1024 - stderr.length)
    })
    child.once('error', error => {
      signal?.removeEventListener('abort', abort)
      reject(error)
    })
    child.once('close', code => {
      signal?.removeEventListener('abort', abort)
      if (signal?.aborted) {
        reject(new DOMException('Scan cancelled.', 'AbortError'))
      } else if (code !== 0) {
        reject(new Error(stderr.trim() || `NAPS2 exited with code ${code}.`))
      } else {
        resolve(stdout)
      }
    })
  })
}

export function createNaps2Driver({
  executable = process.env.SCAN_NAPS2_EXECUTABLE ||
    (process.platform === 'win32' ? 'NAPS2.Console.exe' : 'naps2.console'),
  driver = process.env.SCAN_NAPS2_DRIVER || 'wia',
  maxOutputBytes = 50 * 1024 * 1024,
  deviceCapabilities = parseCapabilitiesByDevice(
    process.env.SCAN_NAPS2_DEVICE_CAPABILITIES,
  ),
} = {}) {
  let activeProcessController

  async function listDevices() {
    const output = await runCommand(
      executable,
      ['--listdevices', '--driver', driver],
      AbortSignal.timeout(15000),
    )

    return output
      .split(/\r?\n/)
      .map(name => name.trim())
      .filter(Boolean)
      .map(name => ({
        id: name,
        name,
        online: true,
        capabilities: deviceCapabilities[name] || DEFAULT_SCANNER_CAPABILITIES,
      }))
  }

  return {
    name: 'naps2',
    async listDevices() {
      return listDevices()
    },
    async scan(options, signal) {
      const devices = await listDevices()
      const device = devices.find(item => item.id === options.deviceId)
      if (!device) {
        throw new Error('The selected NAPS2 scanner is no longer available.')
      }

      const directory = await mkdtemp(join(tmpdir(), 'ti-profile-scan-'))
      const outputPath = join(directory, 'scan.pdf')
      const source = options.source === 'flatbed'
        ? 'glass'
        : options.duplex
          ? 'duplex'
          : 'feeder'
      const args = [
        '-o', outputPath,
        '--noprofile',
        '--driver', driver,
        '--device', device.name,
        '--source', source,
        '--dpi', String(options.dpi),
        '--bitdepth', options.colorMode,
      ]

      if (options.paperSize !== 'auto') {
        args.push('--pagesize', options.paperSize)
      }

      activeProcessController = new AbortController()
      const abortScan = () => activeProcessController.abort()
      signal.addEventListener('abort', abortScan, { once: true })

      try {
        await runCommand(executable, args, activeProcessController.signal)
        const outputStats = await stat(outputPath)
        if (outputStats.size > maxOutputBytes) {
          throw new Error('The scanner output exceeds the 50 MiB transfer limit. Use a lower resolution or smaller batches.')
        }
        const data = await readFile(outputPath)
        if (!data.length) throw new Error('NAPS2 produced an empty scan file.')

        return [{
          name: 'scanner-scan.pdf',
          mimeType: 'application/pdf',
          data,
        }]
      } finally {
        signal.removeEventListener('abort', abortScan)
        activeProcessController = undefined
        await rm(directory, { recursive: true, force: true })
      }
    },
    async cancel() {
      activeProcessController?.abort()
    },
  }
}
