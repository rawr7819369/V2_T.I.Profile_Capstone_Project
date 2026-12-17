import { existsSync, readFileSync } from 'node:fs'
import { createServer as createHttpServer } from 'node:http'
import { createServer as createHttpsServer } from 'node:https'
import { createEsclDriver } from './drivers/escl.js'
import { createNaps2Driver } from './drivers/naps2.js'
import { createSimulatedDriver } from './drivers/simulated.js'
import {
  createPairingToken,
  writePairingInstructions,
} from './pairingToken.js'
import { createScanAgentHandler } from './server.js'

function enabled(value) {
  return value === '1' || value?.toLowerCase() === 'true'
}

function selectDriver() {
  const name = process.env.SCAN_AGENT_DRIVER || 'simulated'
  if (name === 'simulated') return createSimulatedDriver()
  if (name === 'naps2' && enabled(process.env.SCAN_AGENT_ENABLE_NAPS2)) {
    return createNaps2Driver()
  }
  if (name === 'escl' && enabled(process.env.SCAN_AGENT_ENABLE_ESCL)) {
    return createEsclDriver()
  }
  throw new Error(`Driver "${name}" is disabled or unsupported. See scan-agent/README.md.`)
}

const port = Number(process.env.SCAN_AGENT_PORT || 8765)
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('SCAN_AGENT_PORT must be an integer from 1 to 65535.')
}

const allowedOrigins = (process.env.SCAN_AGENT_ALLOWED_ORIGINS ||
  'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean)

const configuredToken = process.env.SCAN_AGENT_PAIRING_TOKEN
const { token: pairingToken, generated: generatedPairingToken } =
  createPairingToken(configuredToken)

const driver = selectDriver()
const handler = createScanAgentHandler({
  driver,
  pairingToken,
  allowedOrigins,
  maxOutputBytes: 50 * 1024 * 1024,
  maxPages: 300,
})

const certificatePath = process.env.SCAN_AGENT_TLS_CERT
const keyPath = process.env.SCAN_AGENT_TLS_KEY
if (Boolean(certificatePath) !== Boolean(keyPath)) {
  throw new Error('Set both SCAN_AGENT_TLS_CERT and SCAN_AGENT_TLS_KEY to enable HTTPS.')
}

let server
if (certificatePath && keyPath) {
  if (!existsSync(certificatePath) || !existsSync(keyPath)) {
    throw new Error('The configured Scan Agent TLS certificate or key file does not exist.')
  }
  server = createHttpsServer({
    cert: readFileSync(certificatePath),
    key: readFileSync(keyPath),
  }, handler)
} else {
  server = createHttpServer(handler)
}

server.requestTimeout = 30000
server.headersTimeout = 10000
server.listen(port, '127.0.0.1', () => {
  const scheme = certificatePath ? 'https' : 'http'
  console.log(`[Scan Agent] Listening at ${scheme}://127.0.0.1:${port}`)
  console.log(`[Scan Agent] Driver: ${driver.name}`)
  console.log(`[Scan Agent] Allowed origins: ${allowedOrigins.join(', ')}`)
  writePairingInstructions({
    token: pairingToken,
    generated: generatedPairingToken,
    output: process.stdout,
  })
})

async function shutdown() {
  await new Promise(resolve => server.close(resolve))
  await driver.cancel?.()
  process.exit(0)
}

process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)
