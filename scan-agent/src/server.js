import { createServer } from 'node:http'
import { timingSafeEqual } from 'node:crypto'
import { parseDeviceCapabilities } from './capabilities.js'

const MAX_REQUEST_BYTES = 16 * 1024
const ALLOWED_OPTIONS = {
  dpi: new Set([75, 100, 150, 200, 300, 400, 600, 1200]),
  colorMode: new Set(['color', 'gray', 'bw']),
  source: new Set(['flatbed', 'adf']),
  paperSize: new Set(['auto', 'a4', 'letter', 'legal']),
}

class AgentError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

function sendJson(response, status, body, extraHeaders = {}) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  })
  response.end(JSON.stringify(body))
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    let tooLarge = false
    request.on('data', chunk => {
      if (tooLarge) return
      size += chunk.length
      if (size > MAX_REQUEST_BYTES) {
        tooLarge = true
        chunks.length = 0
        reject(new AgentError(413, 'REQUEST_TOO_LARGE', 'The scan request is too large.'))
        request.resume()
        return
      }
      chunks.push(chunk)
    })
    request.on('end', () => {
      if (tooLarge) return
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))
      } catch {
        reject(new AgentError(400, 'INVALID_JSON', 'Send a valid JSON request body.'))
      }
    })
    request.on('error', reject)
  })
}

function authorize(request, pairingToken) {
  const authorization = request.headers.authorization || ''
  const match = /^Bearer (.+)$/.exec(authorization)
  if (!match) throw new AgentError(401, 'PAIRING_REQUIRED', 'Enter the Scan Agent pairing token.')

  const provided = Buffer.from(match[1])
  const expected = Buffer.from(pairingToken)
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
    throw new AgentError(401, 'INVALID_PAIRING_TOKEN', 'The pairing token is not valid.')
  }
}

function validateOptions(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AgentError(400, 'INVALID_SCAN_OPTIONS', 'Scan options must be a JSON object.')
  }
  if (typeof body.deviceId !== 'string' || body.deviceId.length < 1 || body.deviceId.length > 256) {
    throw new AgentError(400, 'INVALID_SCAN_OPTIONS', 'Choose a scanner device.')
  }
  for (const [field, values] of Object.entries(ALLOWED_OPTIONS)) {
    const value = body[field]
    if (field === 'dpi' ? !values.has(value) : !values.has(value)) {
      throw new AgentError(400, 'INVALID_SCAN_OPTIONS', `The ${field} setting is not supported.`)
    }
  }
  if (typeof body.duplex !== 'boolean') {
    throw new AgentError(400, 'INVALID_SCAN_OPTIONS', 'The duplex setting must be true or false.')
  }
  if (body.source === 'flatbed' && body.duplex) {
    throw new AgentError(400, 'INVALID_SCAN_OPTIONS', 'Duplex scanning is available only with the document feeder.')
  }
  return body
}

function validateDeviceOptions(options, device) {
  const capabilities = parseDeviceCapabilities(device.capabilities)
  if (!capabilities.sources.includes(options.source)) {
    throw new AgentError(400, 'UNSUPPORTED_SCAN_OPTION', 'The selected scanner does not support this scan source.')
  }
  if (!capabilities.resolutions.includes(options.dpi)) {
    throw new AgentError(400, 'UNSUPPORTED_SCAN_OPTION', 'The selected scanner does not support this resolution.')
  }
  if (!capabilities.colorModes.includes(options.colorMode)) {
    throw new AgentError(400, 'UNSUPPORTED_SCAN_OPTION', 'The selected scanner does not support this color mode.')
  }
  if (!capabilities.paperSizes.includes(options.paperSize)) {
    throw new AgentError(400, 'UNSUPPORTED_SCAN_OPTION', 'The selected scanner does not support this paper size.')
  }
  if (options.duplex && (!capabilities.duplex || options.source !== 'adf')) {
    throw new AgentError(400, 'UNSUPPORTED_SCAN_OPTION', 'The selected scanner does not support duplex scanning with this source.')
  }
}

function validateAllowedOrigins(allowedOrigins) {
  for (const origin of allowedOrigins) {
    if (origin === '*') {
      throw new Error('Scan Agent origins must be exact HTTP(S) origins: *')
    }
    let parsed
    try {
      parsed = new URL(origin)
    } catch {
      throw new Error(`Invalid Scan Agent allowed origin: ${origin}`)
    }
    if (
      !['http:', 'https:'].includes(parsed.protocol) ||
      parsed.origin !== origin
    ) {
      throw new Error(`Scan Agent origins must be exact HTTP(S) origins: ${origin}`)
    }
  }
}

function applyCors(request, response, allowedOrigins) {
  const origin = request.headers.origin
  if (!origin || !allowedOrigins.has(origin)) {
    sendJson(response, 403, {
      error: { code: 'ORIGIN_NOT_ALLOWED', message: 'This web app origin is not allowed by the Scan Agent.' },
    })
    return false
  }

  response.setHeader('Access-Control-Allow-Origin', origin)
  response.setHeader('Vary', 'Origin')
  if (request.method === 'OPTIONS') {
    response.writeHead(204, {
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Allow-Private-Network': 'true',
      'Access-Control-Max-Age': '600',
    })
    response.end()
    return false
  }
  return true
}

function safeDevice(device) {
  const capabilities = parseDeviceCapabilities(device.capabilities)
  return {
    id: device.id,
    name: device.name,
    online: device.online !== false,
    capabilities,
  }
}

export function createScanAgentHandler({
  driver,
  pairingToken,
  allowedOrigins = ['http://localhost:5173', 'http://127.0.0.1:5173'],
  maxOutputBytes = 50 * 1024 * 1024,
  maxPages = 300,
}) {
  validateAllowedOrigins(allowedOrigins)
  const origins = new Set(allowedOrigins)
  let activeScan

  return async (request, response) => {
    if (!applyCors(request, response, origins)) return

    let route
    try {
      route = new URL(request.url || '/', 'http://127.0.0.1').pathname

      if (request.method === 'GET' && route === '/health') {
        sendJson(response, 200, { status: 'ok', driver: driver.name })
        return
      }

      if (route === '/devices' && request.method === 'GET') {
        authorize(request, pairingToken)
        const devices = await driver.listDevices()
        sendJson(response, 200, { devices: devices.map(safeDevice) })
        return
      }

      if (route === '/scan' && request.method === 'POST') {
        authorize(request, pairingToken)
        if (activeScan) {
          throw new AgentError(409, 'SCAN_IN_PROGRESS', 'A scan is already in progress.')
        }

        const options = validateOptions(await readJson(request))
        const devices = await driver.listDevices()
        const selectedDevice = devices.find(
          device => device.id === options.deviceId && device.online !== false,
        )
        if (!selectedDevice) {
          throw new AgentError(409, 'SCANNER_OFFLINE', 'The selected scanner is offline or unavailable.')
        }
        validateDeviceOptions(options, selectedDevice)

        const controller = new AbortController()
        activeScan = controller
        try {
          const pages = await driver.scan(options, controller.signal)
          if (controller.signal.aborted) {
            throw new AgentError(409, 'SCAN_CANCELLED', 'The scan was cancelled.')
          }
          if (!Array.isArray(pages) || pages.length === 0 || pages.length > maxPages) {
            throw new AgentError(422, 'INVALID_SCAN_RESULT', `The scanner must return between 1 and ${maxPages} pages.`)
          }

          let totalBytes = 0
          const serialized = pages.map((page, index) => {
            const data = Buffer.from(page.data)
            totalBytes += data.length
            if (!page.name || !['application/pdf', 'image/jpeg', 'image/png'].includes(page.mimeType)) {
              throw new AgentError(422, 'INVALID_SCAN_RESULT', `Scanner page ${index + 1} has an unsupported format.`)
            }
            if (totalBytes > maxOutputBytes) {
              throw new AgentError(413, 'SCAN_OUTPUT_TOO_LARGE', 'The scan exceeds the 50 MiB transfer limit. Use a lower resolution or smaller batches.')
            }
            return {
              name: page.name,
              mimeType: page.mimeType,
              dataBase64: data.toString('base64'),
            }
          })
          sendJson(response, 200, { pages: serialized })
        } catch (error) {
          if (controller.signal.aborted || error?.name === 'AbortError') {
            throw new AgentError(409, 'SCAN_CANCELLED', 'The scan was cancelled.')
          }
          throw error
        } finally {
          if (activeScan === controller) activeScan = undefined
        }
        return
      }

      if (route === '/cancel' && request.method === 'POST') {
        authorize(request, pairingToken)
        if (activeScan) {
          activeScan.abort()
          await driver.cancel()
        }
        sendJson(response, 200, { cancelled: true })
        return
      }

      throw new AgentError(404, 'NOT_FOUND', 'The Scan Agent endpoint was not found.')
    } catch (error) {
      if (response.headersSent || response.destroyed) return
      if (error instanceof AgentError) {
        sendJson(response, error.status, { error: { code: error.code, message: error.message } })
        return
      }
      sendJson(response, 502, {
        error: {
          code: 'DRIVER_ERROR',
          message: error instanceof Error ? error.message : 'The scanner operation failed.',
        },
      })
    }
  }
}

export function createScanAgentServer(options) {
  return createServer(createScanAgentHandler(options))
}

export { AgentError, validateDeviceOptions, validateOptions }
