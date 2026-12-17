const PAPER_SIZES = {
  a4: { width: 2480, height: 3508 },
  letter: { width: 2550, height: 3300 },
  legal: { width: 2550, height: 4200 },
}

function isPrivateOrLocalHostname(hostname) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (host === 'localhost' || host.endsWith('.local')) return true

  const octets = host.split('.').map(Number)
  if (octets.length !== 4 || octets.some(value => !Number.isInteger(value) || value < 0 || value > 255)) {
    return host === '::1' || host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80:')
  }

  return octets[0] === 10 ||
    (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) ||
    (octets[0] === 192 && octets[1] === 168) ||
    (octets[0] === 169 && octets[1] === 254)
}

function parseConfiguredDevices(value) {
  if (!value) return []

  let entries
  try {
    entries = JSON.parse(value)
  } catch {
    throw new Error('SCAN_ESCL_DEVICES must be a JSON array.')
  }
  if (!Array.isArray(entries)) throw new Error('SCAN_ESCL_DEVICES must be a JSON array.')

  return entries.map((entry, index) => {
    if (!entry || typeof entry.id !== 'string' || typeof entry.name !== 'string' || typeof entry.url !== 'string') {
      throw new Error(`eSCL device ${index + 1} needs string id, name, and url fields.`)
    }

    const url = new URL(entry.url)
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
      throw new Error(`eSCL device ${entry.id} must use an HTTP(S) URL without embedded credentials.`)
    }
    if (!isPrivateOrLocalHostname(url.hostname)) {
      throw new Error(`eSCL device ${entry.id} must use a private-network or .local hostname.`)
    }

    return {
      id: entry.id,
      name: entry.name,
      url: url.toString(),
      capabilities: parseDeviceCapabilities(entry.capabilities),
    }
  })
}

function timeoutSignal(signal, timeoutMs = 300000) {
  return signal
    ? AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)])
    : AbortSignal.timeout(timeoutMs)
}

async function readBoundedResponse(response, maxBytes) {
  if (!response.body) return Buffer.alloc(0)
  const reader = response.body.getReader()
  const chunks = []
  let total = 0

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > maxBytes) {
        await reader.cancel()
        throw new Error('The scanner output exceeds the 50 MiB transfer limit. Use a lower resolution or smaller batches.')
      }
      chunks.push(Buffer.from(value))
    }
  } finally {
    reader.releaseLock()
  }

  return Buffer.concat(chunks, total)
}

function sameOriginUrl(location, baseUrl) {
  const jobUrl = new URL(location, baseUrl)
  if (jobUrl.origin !== new URL(baseUrl).origin) {
    throw new Error('The scanner returned a job URL outside its configured origin.')
  }
  return jobUrl
}

export function createEsclDriver({
  devices = parseConfiguredDevices(process.env.SCAN_ESCL_DEVICES),
  maxOutputBytes = 50 * 1024 * 1024,
} = {}) {
  let activeJob
  let activeJobController

  return {
    name: 'escl',
    async listDevices() {
      return Promise.all(devices.map(async device => {
        try {
          const statusUrl = new URL('/eSCL/ScannerStatus', device.url)
          const response = await fetch(statusUrl, {
            signal: AbortSignal.timeout(1500),
            redirect: 'manual',
          })
          return {
            id: device.id,
            name: device.name,
            online: response.ok,
            capabilities: device.capabilities,
          }
        } catch {
          return {
            id: device.id,
            name: device.name,
            online: false,
            capabilities: device.capabilities || DEFAULT_SCANNER_CAPABILITIES,
          }
        }
      }))
    },
    async scan(options, signal) {
      const device = devices.find(item => item.id === options.deviceId)
      if (!device) throw new Error('The selected eSCL scanner is not configured.')

      const base = new URL(device.url)
      const paper = PAPER_SIZES[options.paperSize]
      const regionSettings = paper
        ? `<scan:ScanRegions><scan:ScanRegion>
    <scan:ContentRegionUnits>escl:ThreeHundredthsOfInches</scan:ContentRegionUnits>
    <scan:Width>${paper.width}</scan:Width><scan:Height>${paper.height}</scan:Height>
    <scan:OffsetX>0</scan:OffsetX><scan:OffsetY>0</scan:OffsetY>
  </scan:ScanRegion></scan:ScanRegions>`
        : ''
      const inputSource = options.source === 'flatbed' ? 'Platen' : 'Feeder'
      const colorMode = {
        color: 'RGB24',
        gray: 'Grayscale8',
        bw: 'BlackAndWhite1',
      }[options.colorMode]
      const settings = `<?xml version="1.0" encoding="UTF-8"?>
<scan:ScanSettings xmlns:scan="http://schemas.hp.com/imaging/escl/2011/05/03">
  <scan:Version>2.0</scan:Version>
  <scan:Intent>Document</scan:Intent>
  ${regionSettings}
  <scan:InputSource>${inputSource}</scan:InputSource>
  <scan:ColorMode>${colorMode}</scan:ColorMode>
  <scan:DocumentFormat>image/jpeg</scan:DocumentFormat>
  <scan:XResolution>${options.dpi}</scan:XResolution>
  <scan:YResolution>${options.dpi}</scan:YResolution>
  <scan:Duplex>${options.source === 'adf' && options.duplex ? 'true' : 'false'}</scan:Duplex>
</scan:ScanSettings>`

      activeJobController = new AbortController()
      const abortScan = () => activeJobController.abort()
      signal.addEventListener('abort', abortScan, { once: true })

      try {
        const jobResponse = await fetch(new URL('/eSCL/ScanJobs', base), {
          method: 'POST',
          headers: { 'Content-Type': 'text/xml; charset=utf-8' },
          body: settings,
          signal: timeoutSignal(activeJobController.signal),
          redirect: 'manual',
        })
        if (jobResponse.status !== 201 && jobResponse.status !== 200) {
          throw new Error(`The eSCL scanner rejected the scan settings (HTTP ${jobResponse.status}).`)
        }

        const location = jobResponse.headers.get('location')
        if (!location) throw new Error('The eSCL scanner did not return a scan-job location.')
        activeJob = sameOriginUrl(location, base)
        const pages = []

        let totalBytes = 0
        while (pages.length <= 300) {
          if (activeJobController.signal.aborted) {
            throw new DOMException('Scan cancelled.', 'AbortError')
          }
          const nextUrl = new URL(activeJob)
          nextUrl.pathname = `${nextUrl.pathname.replace(/\/$/, '')}/NextDocument`
          const response = await fetch(nextUrl, {
            signal: timeoutSignal(activeJobController.signal),
            redirect: 'manual',
          })
          if (response.status === 404 || response.status === 204 || response.status === 410) break
          if (!response.ok) {
            throw new Error(`The eSCL scanner could not return a page (HTTP ${response.status}).`)
          }
          if (pages.length === 300) {
            throw new Error('The scanner returned more than the 300-page limit.')
          }

          const mimeType = (response.headers.get('content-type') || 'image/jpeg').split(';')[0]
          if (!['image/jpeg', 'image/png', 'application/pdf'].includes(mimeType)) {
            throw new Error(`The eSCL scanner returned an unsupported format: ${mimeType}.`)
          }
          const data = await readBoundedResponse(response, maxOutputBytes - totalBytes)
          totalBytes += data.length
          pages.push({
            name: `scanner-page-${pages.length + 1}.${mimeType === 'image/png' ? 'png' : mimeType === 'application/pdf' ? 'pdf' : 'jpg'}`,
            mimeType,
            data,
          })
        }

        if (!pages.length) throw new Error('The eSCL scanner completed without returning pages.')
        return pages
      } finally {
        signal.removeEventListener('abort', abortScan)
        activeJobController = undefined
        activeJob = undefined
      }
    },
    async cancel() {
      activeJobController?.abort()
      if (activeJob) {
        try {
          await fetch(activeJob, {
            method: 'DELETE',
            signal: AbortSignal.timeout(3000),
            redirect: 'manual',
          })
        } catch {
          // The local abort still stops waiting for the scanner; job deletion is best-effort.
        }
      }
      activeJob = undefined
    },
  }
}

export { isPrivateOrLocalHostname, parseConfiguredDevices }
import {
  DEFAULT_SCANNER_CAPABILITIES,
  parseDeviceCapabilities,
} from '../capabilities.js'

