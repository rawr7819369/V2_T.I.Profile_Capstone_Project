import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AddressInfo } from 'node:net'
import { PDFDocument } from 'pdf-lib'
import { createSimulatedDriver } from '../scan-agent/src/drivers/simulated.js'
import { createScanAgentServer } from '../scan-agent/src/server.js'
import {
  createPairingToken,
  writePairingInstructions,
} from '../scan-agent/src/pairingToken.js'
import {
  LocalScanAgentClient,
  type ScanOptions,
} from '../src/services/scanSource'

const origin = 'http://localhost:5173'
const pairingToken = 'test-only-local-pairing-token'
const options: ScanOptions = {
  deviceId: 'simulated-document-scanner',
  dpi: 300,
  colorMode: 'color',
  source: 'flatbed',
  duplex: false,
  paperSize: 'letter',
}

const runningServers: ReturnType<typeof createScanAgentServer>[] = []

async function createClient(
  driver = createSimulatedDriver(),
  allowedOrigins = [origin],
) {
  const server = createScanAgentServer({
    driver,
    pairingToken,
    allowedOrigins,
  })
  runningServers.push(server)
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  const address = server.address() as AddressInfo
  const fetcher: typeof fetch = (input, init = {}) => {
    const headers = new Headers(init.headers)
    if (!headers.has('Origin')) headers.set('Origin', origin)
    return fetch(input, { ...init, headers })
  }
  const client = new LocalScanAgentClient({
    baseUrl: `http://127.0.0.1:${address.port}`,
    fetcher,
  })
  client.setPairingToken(pairingToken)
  return { client, server, baseUrl: `http://127.0.0.1:${address.port}` }
}

afterEach(async () => {
  await Promise.all(runningServers.splice(0).map(server =>
    new Promise<void>(resolve => server.close(() => resolve())),
  ))
})

describe('local scanner agent', () => {
  it('creates a random token by default and does not print it to captured output', () => {
    const first = createPairingToken(undefined)
    const second = createPairingToken(undefined)
    const output = {
      isTTY: false,
      write: vi.fn(),
    }

    expect(first.generated).toBe(true)
    expect(first.token).toHaveLength(43)
    expect(first.token).not.toBe(second.token)
    writePairingInstructions({ ...first, output })
    expect(output.write).toHaveBeenCalledOnce()
    expect(output.write.mock.calls[0][0]).not.toContain(first.token)
    expect(output.write.mock.calls[0][0]).toContain('visible terminal')
  })

  it('prints the generated token and entry location only to an interactive terminal', () => {
    const output = {
      isTTY: true,
      write: vi.fn(),
    }
    writePairingInstructions({
      token: 'generated-token-for-test',
      generated: true,
      output,
    })

    expect(output.write.mock.calls.map(call => call[0]).join('')).toContain(
      'generated-token-for-test',
    )
    expect(output.write.mock.calls.map(call => call[0]).join('')).toContain(
      '/staff/scan or /admin/scanned',
    )
  })

  it('does not echo an explicitly configured token', () => {
    const output = {
      isTTY: true,
      write: vi.fn(),
    }
    const configured = createPairingToken('configured-token-kept-secret')
    writePairingInstructions({ ...configured, output })

    const text = output.write.mock.calls.map(call => call[0]).join('')
    expect(configured.generated).toBe(false)
    expect(text).toContain('SCAN_AGENT_PAIRING_TOKEN')
    expect(text).not.toContain(configured.token)
  })

  it('creates a valid multi-page PDF in simulated mode', async () => {
    const driver = createSimulatedDriver({ pageCount: 3 })
    const files = await driver.scan(options, new AbortController().signal)
    const document = await PDFDocument.load(files[0].data)

    expect(files[0].mimeType).toBe('application/pdf')
    expect(document.getPageCount()).toBe(3)
  })

  it('stops simulated scanning when cancelled', async () => {
    const driver = createSimulatedDriver({ pageCount: 10 })
    const controller = new AbortController()
    const scan = driver.scan(options, controller.signal)
    setTimeout(() => controller.abort(), 10)

    await expect(scan).rejects.toMatchObject({ name: 'AbortError' })
  })

  it('checks agent health, lists paired devices, and converts scanned files', async () => {
    const { client } = await createClient()

    await expect(client.status()).resolves.toMatchObject({
      state: 'connected',
      driver: 'simulated',
    })
    await expect(client.listDevices()).resolves.toEqual([{
      id: 'simulated-document-scanner',
      name: 'Simulated Document Scanner',
      online: true,
      capabilities: {
        sources: ['flatbed', 'adf'],
        resolutions: [200, 300, 600],
        colorModes: ['color', 'gray', 'bw'],
        paperSizes: ['auto', 'a4', 'letter', 'legal'],
        duplex: true,
      },
    }])

    const files = await client.scan(options)
    expect(files).toHaveLength(1)
    expect(files[0].type).toBe('application/pdf')
    expect(files[0].size).toBeGreaterThan(0)
    await expect(PDFDocument.load(await files[0].arrayBuffer())).resolves.toBeTruthy()
  })

  it('returns a clear pairing error when a token is missing or invalid', async () => {
    const { client } = await createClient()
    client.setPairingToken('')
    await expect(client.listDevices()).rejects.toMatchObject({
      code: 'PAIRING_REQUIRED',
    })

    client.setPairingToken('wrong-token')
    await expect(client.listDevices()).rejects.toMatchObject({
      code: 'INVALID_PAIRING_TOKEN',
      status: 401,
      message: 'The pairing token is not valid.',
    })
  })

  it('refuses to send pairing credentials to non-loopback agent URLs', async () => {
    const fetcher = vi.fn<typeof fetch>()
    const client = new LocalScanAgentClient({
      baseUrl: 'https://scanner.example.test',
      fetcher,
    })

    await expect(client.status()).resolves.toMatchObject({
      state: 'not-installed',
      detail: expect.stringContaining('loopback origin'),
    })
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('rejects web origins not explicitly allowed by the agent', async () => {
    const { baseUrl } = await createClient()
    const response = await fetch(`${baseUrl}/health`, {
      headers: { Origin: 'https://unexpected.example' },
    })

    expect(response.status).toBe(403)
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'ORIGIN_NOT_ALLOWED' },
    })
  })

  it('refuses wildcard and non-origin CORS configuration', () => {
    expect(() => createScanAgentServer({
      driver: createSimulatedDriver(),
      pairingToken,
      allowedOrigins: ['*'],
    })).toThrow(/exact HTTP\(S\) origins/)
    expect(() => createScanAgentServer({
      driver: createSimulatedDriver(),
      pairingToken,
      allowedOrigins: ['https://example.test/scan'],
    })).toThrow(/exact HTTP\(S\) origins/)
  })

  it('cancels an active scan through the paired endpoint', async () => {
    const { client } = await createClient(createSimulatedDriver({ pageCount: 20 }))
    const scan = client.scan(options)
    await new Promise(resolve => setTimeout(resolve, 20))
    await client.cancel()

    await expect(scan).rejects.toMatchObject({
      code: 'SCAN_CANCELLED',
    })
  })

  it('surfaces scanner driver errors with a readable message', async () => {
    const driver = createSimulatedDriver()
    driver.listDevices = async () => {
      throw new Error('NAPS2 is not installed on this workstation.')
    }
    const { client } = await createClient(driver)

    await expect(client.listDevices()).rejects.toMatchObject({
      code: 'DRIVER_ERROR',
      status: 502,
      message: 'NAPS2 is not installed on this workstation.',
    })
  })

  it('rejects scan settings the selected device does not advertise', async () => {
    const driver = createSimulatedDriver()
    driver.listDevices = async () => [{
      id: 'flatbed-only',
      name: 'Flatbed only',
      online: true,
      capabilities: {
        sources: ['flatbed'],
        resolutions: [300],
        colorModes: ['gray'],
        paperSizes: ['a4'],
        duplex: false,
      },
    }]
    const { client } = await createClient(driver)

    await expect(client.scan({
      ...options,
      deviceId: 'flatbed-only',
      source: 'adf',
    })).rejects.toMatchObject({
      code: 'UNSUPPORTED_SCAN_OPTION',
      status: 400,
    })
  })
})
