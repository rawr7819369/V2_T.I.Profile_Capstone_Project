import { describe, expect, it } from 'vitest'
import {
  getDefaultScanOptions,
  getScanEmptyStateMessage,
  getScanSettingsModel,
  getScanAgentStatusMessage,
  getScannerAvailabilityStatus,
  getScannerListErrorStatus,
  normalizeScanCapabilities,
  type ScanCapabilities,
} from '../src/services/scanSource'

const flatbedOnly: ScanCapabilities = {
  sources: ['flatbed'],
  resolutions: [300],
  colorModes: ['gray'],
  paperSizes: ['a4'],
  duplex: false,
}

describe('scanner capability settings', () => {
  it('uses the Scan Agent empty state only when the agent is not connected', () => {
    expect(getScanEmptyStateMessage(false)).toBe(
      'No scanner connected? Start the Scan Agent on this computer, or add a scanned PDF or image.',
    )
    expect(getScanEmptyStateMessage(true)).toBe(
      'No pages yet. Click Scan pages to start.',
    )
  })

  it('hides feeder source and duplex and disables single-choice settings', () => {
    const options = getDefaultScanOptions(flatbedOnly)
    const model = getScanSettingsModel(flatbedOnly, options)

    expect(model.showScanFrom).toBe(false)
    expect(model.disableScanFrom).toBe(true)
    expect(model.showDuplex).toBe(false)
    expect(model.disableResolution).toBe(true)
    expect(model.disableColorMode).toBe(true)
    expect(model.disablePaperSize).toBe(true)
  })

  it('shows duplex only for a supported document feeder, not flatbed', () => {
    const capabilities = normalizeScanCapabilities({
      sources: ['flatbed', 'adf'],
      resolutions: [200, 300, 600, 1200],
      colorModes: ['gray', 'bw'],
      paperSizes: ['auto', 'a4'],
      duplex: true,
    })
    const options = getDefaultScanOptions(capabilities, { source: 'adf' })
    const model = getScanSettingsModel(capabilities, options)

    expect(model.showScanFrom).toBe(true)
    expect(model.sources).toEqual(['flatbed', 'adf'])
    expect(model.resolutions).toEqual([200, 300, 600])
    expect(model.colorModes).toEqual(['gray', 'bw'])
    expect(model.paperSizes).toEqual(['auto', 'a4'])
    expect(model.showDuplex).toBe(true)

    const flatbedOptions = { ...options, source: 'flatbed' as const }
    expect(getScanSettingsModel(capabilities, flatbedOptions).showDuplex).toBe(false)
  })

  it('updates status when scanners load and clearly reports list failures', () => {
    const checkingStatus = {
      state: 'connected' as const,
      detail: 'Agent is running; checking scanner availability.',
      driver: 'simulated',
    }
    const availableDevices = [
      {
        id: 'one',
        name: 'Scanner one',
        online: true,
        capabilities: flatbedOnly,
      },
      {
        id: 'two',
        name: 'Scanner two',
        online: true,
        capabilities: flatbedOnly,
      },
    ]

    const availableStatus = getScannerAvailabilityStatus(checkingStatus, availableDevices)
    expect(availableStatus).toEqual({
      state: 'connected',
      detail: '2 scanners available.',
      driver: 'simulated',
    })
    expect(getScanAgentStatusMessage(availableStatus)).toBe(
      'Connected - 2 scanners available.',
    )
    expect(getScanAgentStatusMessage(getScannerAvailabilityStatus(
      checkingStatus,
      [availableDevices[0]],
    ))).toBe('Connected - 1 scanner available.')
    expect(getScannerAvailabilityStatus(checkingStatus, [
      { ...availableDevices[0], online: false },
    ])).toMatchObject({
      state: 'scanner-offline',
      detail: 'The agent is running, but no scanner is currently available.',
    })
    const listErrorStatus = getScannerListErrorStatus(
      checkingStatus,
      new Error('Pairing token is invalid.'),
    )
    expect(listErrorStatus).toMatchObject({
      state: 'connected',
      detail: 'Unable to load scanner list: Pairing token is invalid.',
    })
    expect(getScanAgentStatusMessage(listErrorStatus)).toBe(
      'Connected - Unable to load scanner list: Pairing token is invalid.',
    )
  })

  it('defaults to 300 DPI, grayscale, flatbed, and auto paper size when supported', () => {
    const capabilities: ScanCapabilities = {
      sources: ['flatbed', 'adf'],
      resolutions: [200, 300, 600],
      colorModes: ['color', 'gray', 'bw'],
      paperSizes: ['auto', 'a4', 'letter'],
      duplex: true,
    }

    expect(getDefaultScanOptions(capabilities)).toEqual({
      source: 'flatbed',
      dpi: 300,
      colorMode: 'gray',
      paperSize: 'auto',
      duplex: false,
    })
  })

  it('uses A4 when automatic paper sizing is unsupported', () => {
    expect(getDefaultScanOptions({
      sources: ['flatbed'],
      resolutions: [200, 600],
      colorModes: ['color', 'bw'],
      paperSizes: ['a4', 'letter'],
      duplex: false,
    })).toEqual({
      source: 'flatbed',
      dpi: 200,
      colorMode: 'color',
      paperSize: 'a4',
      duplex: false,
    })
  })
})
