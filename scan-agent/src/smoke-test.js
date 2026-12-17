import assert from 'node:assert/strict'
import { createSimulatedDriver } from './drivers/simulated.js'
import { createScanAgentServer } from './server.js'

const appOrigin = 'http://localhost:5173'
const pairingToken = 'runtime-test-local-agent-token'
const server = createScanAgentServer({
  driver: createSimulatedDriver(),
  pairingToken,
  allowedOrigins: [appOrigin],
})

await new Promise((resolve, reject) => {
  server.once('error', reject)
  server.listen(0, '127.0.0.1', resolve)
})

const address = server.address()
const baseUrl = `http://127.0.0.1:${address.port}`

async function request(path, options = {}) {
  const headers = new Headers(options.headers)
  headers.set('Origin', appOrigin)
  if (options.authenticated) headers.set('Authorization', `Bearer ${pairingToken}`)
  if (options.body !== undefined) headers.set('Content-Type', 'application/json')
  return fetch(`${baseUrl}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  })
}

try {
  const healthResponse = await request('/health')
  assert.equal(healthResponse.status, 200)
  assert.deepEqual(await healthResponse.json(), {
    status: 'ok',
    driver: 'simulated',
  })

  const deviceResponse = await request('/devices', { authenticated: true })
  assert.equal(deviceResponse.status, 200)
  const { devices } = await deviceResponse.json()
  assert.equal(devices.length, 1)
  assert.equal(devices[0].online, true)

  const scanResponse = await request('/scan', {
    method: 'POST',
    authenticated: true,
    body: {
      deviceId: devices[0].id,
      dpi: 300,
      colorMode: 'color',
      source: 'flatbed',
      duplex: false,
      paperSize: 'letter',
    },
  })
  assert.equal(scanResponse.status, 200)
  const { pages } = await scanResponse.json()
  assert.equal(pages.length, 1)
  assert.equal(pages[0].mimeType, 'application/pdf')
  assert.equal(
    Buffer.from(pages[0].dataBase64, 'base64').subarray(0, 8).toString('ascii'),
    '%PDF-1.4',
  )

  const unauthorized = await request('/devices')
  assert.equal(unauthorized.status, 401)

  const deniedOrigin = await fetch(`${baseUrl}/health`, {
    headers: { Origin: 'https://not-allowed.example' },
  })
  assert.equal(deniedOrigin.status, 403)
} finally {
  await new Promise(resolve => server.close(resolve))
}
