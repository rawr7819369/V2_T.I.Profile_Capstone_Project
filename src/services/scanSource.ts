export type ScanSourceState =
  | 'connected'
  | 'not-installed'
  | 'scanner-offline'

export interface ScanDevice {
  id: string
  name: string
  online: boolean
  capabilities: ScanCapabilities
}

export interface ScanCapabilities {
  sources: Array<'flatbed' | 'adf'>
  resolutions: number[]
  colorModes: Array<'color' | 'gray' | 'bw'>
  paperSizes: Array<'auto' | 'a4' | 'letter' | 'legal'>
  duplex: boolean
}

export interface ScanOptions {
  deviceId: string
  dpi: number
  colorMode: 'color' | 'gray' | 'bw'
  source: 'flatbed' | 'adf'
  duplex: boolean
  paperSize: 'auto' | 'a4' | 'letter' | 'legal'
}

export interface ScanAgentStatus {
  state: ScanSourceState
  detail: string
  driver?: string
}

export function getScannerAvailabilityStatus(
  status: ScanAgentStatus,
  devices: ScanDevice[],
): ScanAgentStatus {
  const availableCount = devices.filter(device => device.online).length
  if (availableCount === 0) {
    return {
      ...status,
      state: 'scanner-offline',
      detail: 'The agent is running, but no scanner is currently available.',
    }
  }

  return {
    ...status,
    state: 'connected',
    detail: `${availableCount} scanner${availableCount === 1 ? '' : 's'} available.`,
  }
}

export function getScannerListErrorStatus(
  status: ScanAgentStatus,
  error: unknown,
): ScanAgentStatus {
  const reason = error instanceof Error ? error.message : 'Unknown error.'
  return {
    ...status,
    detail: `Unable to load scanner list: ${reason}`,
  }
}

export function getScanAgentStatusMessage(status: ScanAgentStatus): string {
  const label = status.state === 'connected'
    ? 'Connected'
    : status.state === 'scanner-offline'
      ? 'Scanner offline'
      : 'Agent not installed or not running'
  return `${label} - ${status.detail}`
}

export interface ScanSource {
  status(): Promise<ScanAgentStatus>
  listDevices(): Promise<ScanDevice[]>
  scan(options: ScanOptions): Promise<File[]>
  cancel(): Promise<void>
  setPairingToken(token: string): void
}

export function getScanEmptyStateMessage(agentConnected: boolean): string {
  return agentConnected
    ? 'No pages yet. Click Scan pages to start.'
    : 'No scanner connected? Start the Scan Agent on this computer, or add a scanned PDF or image.'
}

interface AgentErrorBody {
  error?: {
    code?: string
    message?: string
  }
}

interface AgentPage {
  name: string
  mimeType: string
  dataBase64: string
}

export class ScanAgentError extends Error {
  readonly code: string
  readonly status?: number

  constructor(
    message: string,
    code: string,
    status?: number,
  ) {
    super(message)
    this.name = 'ScanAgentError'
    this.code = code
    this.status = status
  }
}

const DEFAULT_AGENT_URL =
  import.meta.env.VITE_SCAN_AGENT_URL || 'http://127.0.0.1:8765'

function friendlyUnreachableError(): ScanAgentError {
  return new ScanAgentError(
    'Could not reach the local Scan Agent. Start it on this workstation, allow this app origin in its configuration, and allow the browser local-network prompt if shown. If this page is HTTPS and the browser blocks HTTP local requests, configure the agent for HTTPS with a locally trusted certificate.',
    'AGENT_UNREACHABLE',
  )
}

function base64ToFile(page: AgentPage): File {
  if (!['application/pdf', 'image/jpeg', 'image/png'].includes(page.mimeType)) {
    throw new ScanAgentError(
      'The Scan Agent returned a file format that is not supported.',
      'UNSUPPORTED_SCAN_FORMAT',
    )
  }
  if (typeof page.name !== 'string' || typeof page.dataBase64 !== 'string') {
    throw new ScanAgentError(
      'The Scan Agent returned an invalid page.',
      'INVALID_SCAN_RESPONSE',
    )
  }

  let binary: string
  try {
    binary = atob(page.dataBase64)
  } catch {
    throw new ScanAgentError(
      'The Scan Agent returned an unreadable page.',
      'INVALID_SCAN_RESPONSE',
    )
  }
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return new File([bytes], page.name, { type: page.mimeType })
}

export function normalizeScanCapabilities(value: unknown): ScanCapabilities {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ScanAgentError(
      'The Scan Agent returned invalid scanner capabilities.',
      'INVALID_AGENT_RESPONSE',
    )
  }
  const raw = value as Record<string, unknown>
  const sources = Array.isArray(raw.sources)
    ? [...new Set(raw.sources.filter(
        (source): source is ScanCapabilities['sources'][number] =>
          source === 'flatbed' || source === 'adf',
      ))]
    : []
  const resolutions = Array.isArray(raw.resolutions)
    ? [...new Set(raw.resolutions.filter(
        (resolution): resolution is number =>
          typeof resolution === 'number' && [200, 300, 600].includes(resolution),
      ))]
    : []
  const colorModes = Array.isArray(raw.colorModes)
    ? [...new Set(raw.colorModes.filter(
        (mode): mode is ScanCapabilities['colorModes'][number] =>
          mode === 'color' || mode === 'gray' || mode === 'bw',
      ))]
    : []
  const paperSizes = Array.isArray(raw.paperSizes)
    ? [...new Set(raw.paperSizes.filter(
        (size): size is ScanCapabilities['paperSizes'][number] =>
          size === 'auto' || size === 'a4' || size === 'letter' || size === 'legal',
      ))]
    : []

  if (
    !sources.length ||
    !resolutions.length ||
    !colorModes.length ||
    !paperSizes.length ||
    typeof raw.duplex !== 'boolean' ||
    (raw.duplex && !sources.includes('adf'))
  ) {
    throw new ScanAgentError(
      'The Scan Agent returned incomplete scanner capabilities.',
      'INVALID_AGENT_RESPONSE',
    )
  }

  return {
    sources,
    resolutions,
    colorModes,
    paperSizes,
    duplex: raw.duplex,
  }
}

export function getDefaultScanOptions(
  capabilities: ScanCapabilities,
  preferred?: Partial<Omit<ScanOptions, 'deviceId'>>,
): Omit<ScanOptions, 'deviceId'> {
  const source = preferred?.source && capabilities.sources.includes(preferred.source)
    ? preferred.source
    : capabilities.sources.includes('flatbed')
      ? 'flatbed'
      : capabilities.sources[0]
  const dpi = preferred?.dpi && capabilities.resolutions.includes(preferred.dpi)
    ? preferred.dpi
    : capabilities.resolutions.includes(300)
      ? 300
      : capabilities.resolutions[0]
  const colorMode = preferred?.colorMode && capabilities.colorModes.includes(preferred.colorMode)
    ? preferred.colorMode
    : capabilities.colorModes.includes('gray')
      ? 'gray'
      : capabilities.colorModes[0]
  const paperSize = preferred?.paperSize && capabilities.paperSizes.includes(preferred.paperSize)
    ? preferred.paperSize
    : capabilities.paperSizes.includes('auto')
      ? 'auto'
      : capabilities.paperSizes.includes('a4')
        ? 'a4'
        : capabilities.paperSizes[0]

  return {
    source,
    dpi,
    colorMode,
    paperSize,
    duplex: Boolean(preferred?.duplex && capabilities.duplex && source === 'adf'),
  }
}

export function getScanSettingsModel(
  capabilities: ScanCapabilities,
  options: Omit<ScanOptions, 'deviceId'>,
) {
  return {
    showScanFrom: capabilities.sources.length > 1,
    disableScanFrom: capabilities.sources.length < 2,
    sources: capabilities.sources,
    resolutions: capabilities.resolutions,
    disableResolution: capabilities.resolutions.length < 2,
    colorModes: capabilities.colorModes,
    disableColorMode: capabilities.colorModes.length < 2,
    paperSizes: capabilities.paperSizes,
    disablePaperSize: capabilities.paperSizes.length < 2,
    showDuplex: capabilities.duplex &&
      capabilities.sources.includes('adf') &&
      options.source === 'adf',
  }
}

function normalizeAgentUrl(value: string): string {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new ScanAgentError(
      'The configured Scan Agent URL is invalid.',
      'INVALID_AGENT_URL',
    )
  }
  const isLoopbackHost = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    !isLoopbackHost ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  ) {
    throw new ScanAgentError(
      'The Scan Agent URL must be an HTTP(S) loopback origin (127.0.0.1 or localhost) without credentials or a path.',
      'INVALID_AGENT_URL',
    )
  }
  return url.origin
}

export class LocalScanAgentClient implements ScanSource {
  private pairingToken = ''
  private readonly baseUrl: string
  private readonly configurationError: ScanAgentError | null
  private readonly fetcher: typeof fetch

  constructor(options: {
    baseUrl?: string
    fetcher?: typeof fetch
  } = {}) {
    try {
      this.baseUrl = normalizeAgentUrl(options.baseUrl || DEFAULT_AGENT_URL)
      this.configurationError = null
    } catch (error) {
      this.baseUrl = ''
      this.configurationError = error instanceof ScanAgentError
        ? error
        : new ScanAgentError('The configured Scan Agent URL is invalid.', 'INVALID_AGENT_URL')
    }
    this.fetcher = options.fetcher || globalThis.fetch.bind(globalThis)
  }

  setPairingToken(token: string) {
    this.pairingToken = token.trim()
  }

  private async request<T>(
    path: string,
    options: {
      method?: 'GET' | 'POST'
      body?: unknown
      authenticated?: boolean
    } = {},
  ): Promise<T> {
    if (this.configurationError) throw this.configurationError
    const headers = new Headers()
    if (options.body !== undefined) headers.set('Content-Type', 'application/json')
    if (options.authenticated) {
      if (!this.pairingToken) {
        throw new ScanAgentError(
          'Enter the Scan Agent pairing token printed when the agent started.',
          'PAIRING_REQUIRED',
        )
      }
      headers.set('Authorization', `Bearer ${this.pairingToken}`)
    }

    let response: Response
    try {
      response = await this.fetcher(`${this.baseUrl}${path}`, {
        method: options.method || 'GET',
        headers,
        body: options.body === undefined
          ? undefined
          : JSON.stringify(options.body),
        mode: 'cors',
        cache: 'no-store',
      })
    } catch {
      throw friendlyUnreachableError()
    }

    let payload: unknown
    try {
      payload = await response.json()
    } catch {
      throw new ScanAgentError(
        'The local Scan Agent returned an unreadable response.',
        'INVALID_AGENT_RESPONSE',
        response.status,
      )
    }

    if (!response.ok) {
      const error = payload as AgentErrorBody
      throw new ScanAgentError(
        error.error?.message || 'The local scanner request failed.',
        error.error?.code || 'AGENT_REQUEST_FAILED',
        response.status,
      )
    }
    return payload as T
  }

  async status(): Promise<ScanAgentStatus> {
    try {
      const health = await this.request<{ status: string; driver?: string }>('/health')
      if (health.status !== 'ok') {
        throw new ScanAgentError(
          'The local Scan Agent did not report a ready status.',
          'AGENT_NOT_READY',
        )
      }

      return this.pairingToken
        ? {
            state: 'connected',
            detail: 'Agent is running; checking scanner availability.',
            driver: health.driver,
          }
        : {
            state: 'connected',
            detail: 'Agent is running. Enter its pairing token to check scanner availability.',
            driver: health.driver,
          }
    } catch (error) {
      return {
        state: 'not-installed',
        detail: error instanceof Error ? error.message : friendlyUnreachableError().message,
      }
    }
  }

  async listDevices(): Promise<ScanDevice[]> {
    const result = await this.request<{ devices: ScanDevice[] }>('/devices', {
      authenticated: true,
    })
    if (!Array.isArray(result.devices)) {
      throw new ScanAgentError(
        'The Scan Agent returned an invalid scanner list.',
        'INVALID_AGENT_RESPONSE',
      )
    }
    return result.devices.map(device => {
      if (
        !device ||
        typeof device.id !== 'string' ||
        typeof device.name !== 'string' ||
        typeof device.online !== 'boolean'
      ) {
        throw new ScanAgentError(
          'The Scan Agent returned an invalid scanner entry.',
          'INVALID_AGENT_RESPONSE',
        )
      }
      return {
        ...device,
        capabilities: normalizeScanCapabilities(device.capabilities),
      }
    })
  }

  async scan(options: ScanOptions): Promise<File[]> {
    const result = await this.request<{ pages: AgentPage[] }>('/scan', {
      method: 'POST',
      body: options,
      authenticated: true,
    })
    if (!Array.isArray(result.pages) || result.pages.length === 0) {
      throw new ScanAgentError(
        'The scanner completed without returning pages.',
        'EMPTY_SCAN',
      )
    }
    return result.pages.map(base64ToFile)
  }

  async cancel(): Promise<void> {
    await this.request<{ cancelled: boolean }>('/cancel', {
      method: 'POST',
      body: {},
      authenticated: true,
    })
  }
}

export function createLocalScanAgentClient(options?: {
  baseUrl?: string
  fetcher?: typeof fetch
}): LocalScanAgentClient {
  return new LocalScanAgentClient(options)
}

export { normalizeAgentUrl }
