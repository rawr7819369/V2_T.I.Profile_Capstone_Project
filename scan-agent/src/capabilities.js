export const DEFAULT_SCANNER_CAPABILITIES = Object.freeze({
  sources: ['flatbed'],
  resolutions: [300],
  colorModes: ['gray'],
  paperSizes: ['a4'],
  duplex: false,
})

export const SIMULATED_SCANNER_CAPABILITIES = Object.freeze({
  sources: ['flatbed', 'adf'],
  resolutions: [200, 300, 600],
  colorModes: ['color', 'gray', 'bw'],
  paperSizes: ['auto', 'a4', 'letter', 'legal'],
  duplex: true,
})

const VALID_SOURCES = new Set(['flatbed', 'adf'])
const VALID_RESOLUTIONS = new Set([200, 300, 600])
const VALID_COLOR_MODES = new Set(['color', 'gray', 'bw'])
const VALID_PAPER_SIZES = new Set(['auto', 'a4', 'letter', 'legal'])

export function normalizeScanCapabilities(value, fallback = DEFAULT_SCANNER_CAPABILITIES) {
  const capabilities = value && typeof value === 'object' && !Array.isArray(value)
    ? value
    : fallback

  const filterValues = (property, allowed) => {
    const raw = capabilities[property]
    if (!Array.isArray(raw)) {
      throw new Error(`Scanner capabilities must include a ${property} array.`)
    }
    return [...new Set(raw.filter(item => allowed.has(item)))]
  }

  const normalized = {
    sources: filterValues('sources', VALID_SOURCES),
    resolutions: filterValues('resolutions', VALID_RESOLUTIONS),
    colorModes: filterValues('colorModes', VALID_COLOR_MODES),
    paperSizes: filterValues('paperSizes', VALID_PAPER_SIZES),
    duplex: capabilities.duplex,
  }

  if (
    !normalized.sources.length ||
    !normalized.resolutions.length ||
    !normalized.colorModes.length ||
    !normalized.paperSizes.length ||
    typeof normalized.duplex !== 'boolean'
  ) {
    throw new Error('Scanner capabilities must provide supported options and a duplex flag.')
  }
  if (normalized.duplex && !normalized.sources.includes('adf')) {
    throw new Error('Duplex capability requires an automatic document feeder.')
  }

  return normalized
}

export function parseDeviceCapabilities(value, defaults = DEFAULT_SCANNER_CAPABILITIES) {
  if (value === undefined || value === null) {
    return normalizeScanCapabilities(defaults)
  }
  return normalizeScanCapabilities(value, defaults)
}

export function parseCapabilitiesByDevice(value) {
  if (!value) return {}

  let entries
  try {
    entries = JSON.parse(value)
  } catch {
    throw new Error('Device capabilities must be a JSON object keyed by device name.')
  }
  if (!entries || typeof entries !== 'object' || Array.isArray(entries)) {
    throw new Error('Device capabilities must be a JSON object keyed by device name.')
  }

  return Object.fromEntries(
    Object.entries(entries).map(([name, capabilities]) => [
      name,
      parseDeviceCapabilities(capabilities),
    ]),
  )
}
