import { useCallback, useEffect, useRef, useState } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import { PDFDocument } from 'pdf-lib'
import {
  ArrowDown,
  ArrowUp,
  FilePlus2,
  Loader2,
  RotateCw,
  ScanLine,
  Trash2,
} from 'lucide-react'

import {
  OCR_PDF_MAX_SIZE_BYTES,
  OCR_PDF_MAX_SIZE_MB,
  OCRLimitError,
  validateOCRFileSize,
  validatePDFPageCount,
} from '../../lib/ocrLimits'
import {
  getScannedDocumentSummary,
  getScannedPageLabel,
  moveScannedPage,
  removeScannedPage,
  rotateScannedPage,
} from '../../utils/scannedPageList'
import {
  createLocalScanAgentClient,
  getDefaultScanOptions,
  getScanEmptyStateMessage,
  getScanAgentStatusMessage,
  getScanSettingsModel,
  getScannerAvailabilityStatus,
  getScannerListErrorStatus,
  ScanAgentError,
  type ScanAgentStatus,
  type ScanDevice,
  type ScanOptions,
} from '../../services/scanSource'

pdfjsLib.GlobalWorkerOptions.workerSrc =
  `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`

const CAPTURE_MAX_IMAGE_DIMENSION = 2500
const CAPTURE_JPEG_QUALITY = 0.88

interface CapturedPage {
  id: string
  file: File
  pdfPageNumber?: number
  rotation: number
  previewUrl: string
}

interface DocumentPageCaptureProps {
  onFilesReady: (files: File[]) => void | Promise<void>
}

async function loadPDF(file: File) {
  return pdfjsLib.getDocument({
    data: await file.arrayBuffer(),
  }).promise
}

async function renderPDFPage(
  pdf: Awaited<ReturnType<typeof loadPDF>>,
  pageNumber: number,
  scale: number,
): Promise<HTMLCanvasElement> {
  const page = await pdf.getPage(pageNumber)
  const viewport = page.getViewport({ scale })
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')

  if (!context) {
    throw new Error('Unable to prepare a page preview.')
  }

  canvas.width = Math.ceil(viewport.width)
  canvas.height = Math.ceil(viewport.height)

  try {
    await page.render({
      canvasContext: context,
      viewport,
      canvas,
    }).promise
    return canvas
  } finally {
    page.cleanup()
  }
}

function rotateCanvas(
  source: HTMLCanvasElement,
  rotation: number,
): HTMLCanvasElement {
  const rotated = document.createElement('canvas')
  const context = rotated.getContext('2d')

  if (!context) {
    throw new Error('Unable to rotate a document page.')
  }

  const normalizedRotation = ((rotation % 360) + 360) % 360
  const sideways = normalizedRotation === 90 || normalizedRotation === 270
  const outputWidth = sideways ? source.height : source.width
  const outputHeight = sideways ? source.width : source.height
  const scale = Math.min(
    1,
    CAPTURE_MAX_IMAGE_DIMENSION / Math.max(outputWidth, outputHeight),
  )
  rotated.width = Math.ceil(outputWidth * scale)
  rotated.height = Math.ceil(outputHeight * scale)
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, rotated.width, rotated.height)
  context.scale(scale, scale)

  if (normalizedRotation === 90) {
    context.translate(outputWidth, 0)
  } else if (normalizedRotation === 180) {
    context.translate(outputWidth, outputHeight)
  } else if (normalizedRotation === 270) {
    context.translate(0, outputHeight)
  }

  context.rotate((normalizedRotation * Math.PI) / 180)
  context.drawImage(source, 0, 0)
  return rotated
}

function canvasToJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      blob => {
        if (blob) resolve(blob)
        else reject(new Error('Could not prepare the combined PDF page.'))
      },
      'image/jpeg',
      CAPTURE_JPEG_QUALITY,
    )
  })
}

function isImageFile(file: File): boolean {
  const name = file.name.toLowerCase()
  return (
    file.type === 'image/jpeg' ||
    file.type === 'image/png' ||
    name.endsWith('.jpg') ||
    name.endsWith('.jpeg') ||
    name.endsWith('.png')
  )
}

export default function DocumentPageCapture({
  onFilesReady,
}: DocumentPageCaptureProps) {
  const [captureSource, setCaptureSource] = useState<'file' | 'agent'>('file')
  const [pages, setPages] = useState<CapturedPage[]>([])
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [scannerBusy, setScannerBusy] = useState(false)
  const [scannerProgress, setScannerProgress] = useState('')
  const [scannerStatus, setScannerStatus] = useState<ScanAgentStatus>({
    state: 'not-installed',
    detail: 'Check whether the local Scan Agent is running.',
  })
  const [scannerDevices, setScannerDevices] = useState<ScanDevice[]>([])
  const [pairingToken, setPairingToken] = useState(() => {
    try {
      return window.sessionStorage.getItem('ti-profile.scan-agent.pairing-token') || ''
    } catch {
      return ''
    }
  })
  const [paired, setPaired] = useState(() => Boolean(pairingToken))
  const [selectedDeviceId, setSelectedDeviceId] = useState('')
  const [scanOptions, setScanOptions] = useState<Omit<ScanOptions, 'deviceId'>>({
    dpi: 300,
    colorMode: 'gray',
    source: 'flatbed',
    duplex: false,
    paperSize: 'auto',
  })
  const galleryInput = useRef<HTMLInputElement>(null)
  const [scannerClient] = useState(() => {
    const client = createLocalScanAgentClient()
    client.setPairingToken(pairingToken)
    return client
  })
  const pdfDocuments = useRef(
    new Map<File, Promise<Awaited<ReturnType<typeof loadPDF>>>>(),
  )
  const pagesRef = useRef(pages)

  useEffect(() => {
    const pdfDocumentCache = pdfDocuments.current
    return () => {
      pagesRef.current.forEach(page => {
        if (page.previewUrl.startsWith('blob:')) {
          URL.revokeObjectURL(page.previewUrl)
        }
      })
      pdfDocumentCache.forEach(documentPromise => {
        void documentPromise
          .then(document => document.cleanup())
          .catch(() => undefined)
      })
    }
  }, [])

  useEffect(() => {
    pagesRef.current = pages
  }, [pages])

  useEffect(() => {
    let active = true
    void scannerClient.status().then(status => {
      if (active) setScannerStatus(status)
    })
    return () => {
      active = false
    }
  }, [scannerClient])

  const getPDF = (file: File) => {
    let documentPromise = pdfDocuments.current.get(file)
    if (!documentPromise) {
      documentPromise = loadPDF(file).catch(error => {
        pdfDocuments.current.delete(file)
        throw error
      })
      pdfDocuments.current.set(file, documentPromise)
    }
    return documentPromise
  }

  const checkScanner = useCallback(async () => {
    const client = scannerClient
    const nextStatus = await client.status()
    setScannerStatus(nextStatus)
    if (nextStatus.state !== 'connected' || !paired) {
      setScannerDevices([])
      setSelectedDeviceId('')
      return
    }

    try {
      const devices = await client.listDevices()
      setScannerDevices(devices)
      const firstOnlineDevice = devices.find(device => device.online)
      const currentDevice = devices.find(
        device => device.id === selectedDeviceId && device.online,
      )
      const nextDevice = currentDevice || firstOnlineDevice
      setSelectedDeviceId(nextDevice?.id || '')
      if (nextDevice) {
        setScanOptions(current =>
          getDefaultScanOptions(nextDevice.capabilities, current),
        )
      }
      setScannerStatus(getScannerAvailabilityStatus(nextStatus, devices))
    } catch (caught) {
      setScannerDevices([])
      setSelectedDeviceId('')
      setScannerStatus(getScannerListErrorStatus(nextStatus, caught))
    }
  }, [paired, scannerClient, selectedDeviceId])

  const pairScannerAgent = async () => {
    const token = pairingToken.trim()
    if (!token) {
      setError('Enter the pairing token printed by the local Scan Agent.')
      return
    }
    setError('')
    scannerClient.setPairingToken(token)
    try {
      const devices = await scannerClient.listDevices()
      try {
        window.sessionStorage.setItem('ti-profile.scan-agent.pairing-token', token)
      } catch {
        setError('Paired for this page, but browser session storage is unavailable; the token must be entered again after leaving this page.')
      }
      setPaired(true)
      setScannerDevices(devices)
      const firstOnlineDevice = devices.find(device => device.online)
      setSelectedDeviceId(firstOnlineDevice?.id || '')
      if (firstOnlineDevice) {
        setScanOptions(getDefaultScanOptions(firstOnlineDevice.capabilities))
      }
      setScannerStatus(getScannerAvailabilityStatus(
        { state: 'connected', detail: 'Agent is running.' },
        devices,
      ))
    } catch (caught) {
      setPaired(false)
      setScannerDevices([])
      setSelectedDeviceId('')
      setScannerStatus(current => getScannerListErrorStatus(current, caught))
      setError(
        caught instanceof Error
          ? `Unable to load scanner list: ${caught.message}`
          : 'Unable to load scanner list.',
      )
    }
  }

  const startScannerScan = async () => {
    if (!selectedDeviceId || scannerBusy) return
    setError('')
    setScannerBusy(true)
    setScannerProgress('Starting scan on the local scanner…')
    try {
      const files = await scannerClient.scan({
        ...scanOptions,
        deviceId: selectedDeviceId,
      })
      setScannerProgress(`Received ${files.length} scan file${files.length === 1 ? '' : 's'}; adding pages…`)
      const added = await addFiles(files)
      setScannerProgress('')
      if (added) {
        setStatus('Scanned pages added. Arrange or rotate them, then create the PDF for OCR.')
      }
    } catch (caught) {
      const scanError = caught instanceof ScanAgentError ? caught : null
      if (scanError?.code === 'SCAN_CANCELLED') {
        setScannerProgress('Scan cancelled.')
      } else {
        setError(
          caught instanceof Error
            ? caught.message
            : 'The scanner could not complete the scan.',
        )
        setScannerProgress('')
      }
      void checkScanner()
    } finally {
      setScannerBusy(false)
    }
  }

  const cancelScannerScan = async () => {
    try {
      await scannerClient.cancel()
      setScannerProgress('Cancelling scan…')
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Unable to cancel the scan.',
      )
    }
  }

  const resetScannerPairing = () => {
    scannerClient.setPairingToken('')
    setPairingToken('')
    setPaired(false)
    setScannerDevices([])
    setSelectedDeviceId('')
    try {
      window.sessionStorage.removeItem('ti-profile.scan-agent.pairing-token')
    } catch {
      setError('Could not clear the saved pairing token from this browser tab.')
    }
  }

  const addFiles = async (files: File[]) => {
    setError('')
    setStatus('')
    const newPages: CapturedPage[] = []

    try {
      for (const file of files) {
        const isPDF =
          file.type === 'application/pdf' ||
          file.name.toLowerCase().endsWith('.pdf')

        if (isPDF) {
          validateOCRFileSize(file)
          const pdf = await getPDF(file)
          validatePDFPageCount(pages.length + newPages.length + pdf.numPages)

          for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
            const canvas = await renderPDFPage(pdf, pageNumber, 0.35)
            newPages.push({
              id: `${file.name}-${pageNumber}-${crypto.randomUUID()}`,
              file,
              pdfPageNumber: pageNumber,
              rotation: 0,
              previewUrl: canvas.toDataURL('image/jpeg', 0.72),
            })
            canvas.width = 0
            canvas.height = 0
          }
        } else if (isImageFile(file)) {
          if (file.size > OCR_PDF_MAX_SIZE_BYTES) {
            throw new OCRLimitError(
              `This image is larger than ${OCR_PDF_MAX_SIZE_MB} MiB. Resize it before adding it.`,
            )
          }
          newPages.push({
            id: `${file.name}-${crypto.randomUUID()}`,
            file,
            rotation: 0,
            previewUrl: URL.createObjectURL(file),
          })
          validatePDFPageCount(pages.length + newPages.length)
        } else {
          throw new Error('Choose PDF, JPG, or PNG files to add pages.')
        }
      }

      setPages(current => [...current, ...newPages])
      setStatus(`${newPages.length} page${newPages.length === 1 ? '' : 's'} added.`)
      return true
    } catch (caught) {
      newPages.forEach(page => {
        if (page.previewUrl.startsWith('blob:')) {
          URL.revokeObjectURL(page.previewUrl)
        }
      })
      setError(
        caught instanceof Error
          ? caught.message
          : 'Unable to add these pages.',
      )
      return false
    }
  }

  const movePage = (index: number, offset: number) => {
    setPages(current => moveScannedPage(current, index, offset))
  }

  const removePage = (page: CapturedPage) => {
    if (page.previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(page.previewUrl)
    }
    setPages(current => removeScannedPage(current, page.id))
  }

  const rotatePage = (pageId: string) => {
    setPages(current =>
      current.map(page =>
        page.id === pageId
          ? { ...page, rotation: rotateScannedPage(page.rotation) }
          : page,
      ),
    )
  }

  const createPDF = async () => {
    if (!pages.length || busy) return

    setBusy(true)
    setError('')
    setStatus('Preparing combined PDF…')

    try {
      validatePDFPageCount(pages.length)
      const output = await PDFDocument.create()

      for (const [index, page] of pages.entries()) {
        setStatus(`Preparing page ${index + 1} of ${pages.length}…`)
        let sourceCanvas: HTMLCanvasElement

        if (page.pdfPageNumber) {
          sourceCanvas = await renderPDFPage(
            await getPDF(page.file),
            page.pdfPageNumber,
            1.8,
          )
        } else {
          const image = await createImageBitmap(page.file)
          sourceCanvas = document.createElement('canvas')
          sourceCanvas.width = image.width
          sourceCanvas.height = image.height
          const context = sourceCanvas.getContext('2d')
          if (!context) {
            image.close()
            throw new Error('Unable to prepare an image page.')
          }
          context.fillStyle = '#ffffff'
          context.fillRect(0, 0, sourceCanvas.width, sourceCanvas.height)
          context.drawImage(image, 0, 0)
          image.close()
        }

        const rotated = rotateCanvas(sourceCanvas, page.rotation)
        const jpeg = await canvasToJpeg(rotated)
        const image = await output.embedJpg(
          await jpeg.arrayBuffer(),
        )
        const scale = Math.min(
          612 / image.width,
          792 / image.height,
        )
        const width = image.width * scale
        const height = image.height * scale
        const outputPage = output.addPage([width, height])
        outputPage.drawImage(image, {
          x: 0,
          y: 0,
          width,
          height,
        })
        sourceCanvas.width = 0
        sourceCanvas.height = 0
        rotated.width = 0
        rotated.height = 0
      }

      const bytes = await output.save()
      if (bytes.byteLength > OCR_PDF_MAX_SIZE_BYTES) {
        throw new OCRLimitError(
          `The combined PDF is larger than ${OCR_PDF_MAX_SIZE_MB} MiB. Remove pages or use smaller images, then try again.`,
        )
      }

      const fileBytes = new ArrayBuffer(bytes.byteLength)
      new Uint8Array(fileBytes).set(bytes)
      const file = new File(
        [fileBytes],
        `scanned-document-${new Date().toISOString().replace(/[:.]/g, '-')}.pdf`,
        { type: 'application/pdf' },
      )
      validateOCRFileSize(file)
      setStatus('Sending combined PDF to OCR…')
      await onFilesReady([file])
      setStatus('Combined PDF sent to OCR processing.')
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Unable to create the combined PDF.',
      )
      setStatus('')
    } finally {
      setBusy(false)
    }
  }

  const onInputChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = Array.from(event.currentTarget.files ?? [])
    event.currentTarget.value = ''
    void addFiles(files)
  }

  const selectedScanner = scannerDevices.find(
    device => device.id === selectedDeviceId,
  )
  const scanSettingsModel = selectedScanner
    ? getScanSettingsModel(selectedScanner.capabilities, scanOptions)
    : null

  const selectScanner = (deviceId: string) => {
    setSelectedDeviceId(deviceId)
    const device = scannerDevices.find(candidate => candidate.id === deviceId)
    if (device) {
      setScanOptions(getDefaultScanOptions(device.capabilities))
    }
  }

  const renderAddFileButton = (className: string) => (
    <button
      type="button"
      onClick={() => galleryInput.current?.click()}
      disabled={busy || scannerBusy}
      className={className}
    >
      <FilePlus2 className="h-4 w-4" />
      Add file
    </button>
  )

  return (
    <section>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            Document composer
          </h3>
          <p className="mt-1 max-w-3xl text-sm text-slate-500 dark:text-slate-400">
            Scan pages or add JPG, PNG, or PDF files to prepare one document.
          </p>
        </div>
        <label className="flex flex-col gap-1 text-xs font-medium text-slate-600 dark:text-slate-300">
          Input method
          <select
            value={captureSource}
            onChange={event => {
              const nextSource = event.currentTarget.value as 'file' | 'agent'
              setCaptureSource(nextSource)
              setError('')
              if (nextSource === 'agent') void checkScanner()
            }}
            disabled={busy || scannerBusy}
            className="min-w-52 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="agent">Scanner (local agent)</option>
            <option value="file">Add file</option>
          </select>
        </label>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {captureSource === 'file' && (
          renderAddFileButton(
            'flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800',
          )
        )}
        {captureSource === 'agent' && (
          <div className="w-full rounded-xl border border-slate-200 p-4 dark:border-slate-700">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-white">
                  Local Scan Agent
                </p>
                <p
                  role="status"
                  className={`mt-1 text-sm ${
                    scannerStatus.state === 'connected'
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : scannerStatus.state === 'scanner-offline'
                        ? 'text-amber-700 dark:text-amber-300'
                        : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {getScanAgentStatusMessage(scannerStatus)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void checkScanner()}
                disabled={scannerBusy}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Check connection
              </button>
            </div>

            {scannerStatus.state === 'not-installed' && (
              <div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <p>On this workstation, start the agent from the project&apos;s <code>scan-agent</code> folder with <code>npm start</code>. Configure the app origin as an allowed origin; use the simulated driver for development. See <code>scan-agent/README.md</code>.</p>
                <p className="mt-2">Your browser may ask to allow this site to connect to devices on your local network. Allow it for scanning. If the prompt was denied, enable local-network access in the site settings and retry. HTTPS pages may require the agent&apos;s optional HTTPS mode and a locally trusted certificate; browser security cannot be bypassed here.</p>
              </div>
            )}

            {paired ? (
              <button
                type="button"
                onClick={resetScannerPairing}
                disabled={scannerBusy}
                className="mt-3 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Change pairing token
              </button>
            ) : (
              <div className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
                <label className="flex flex-col gap-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                  Pairing token
                  <input
                    type="password"
                    autoComplete="off"
                    value={pairingToken}
                    onChange={event => setPairingToken(event.currentTarget.value)}
                    placeholder="Token printed when the agent starts"
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => void pairScannerAgent()}
                  disabled={scannerBusy}
                  className="self-end rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Pair / check scanners
                </button>
              </div>
            )}

            {paired && (
              <div className="mt-4">
                <label className="flex flex-col gap-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                  Scanner
                  <select
                    value={selectedDeviceId}
                    onChange={event => selectScanner(event.currentTarget.value)}
                    disabled={scannerBusy}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="">Select a scanner</option>
                    {scannerDevices.map(device => (
                      <option key={device.id} value={device.id} disabled={!device.online}>
                        {device.name}{device.online ? '' : ' (offline)'}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            {paired && selectedScanner && scanSettingsModel && (
              <details className="mt-4 rounded-xl border border-slate-200 dark:border-slate-700">
                <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Scan settings
                </summary>
                <div className="border-t border-slate-200 p-4 dark:border-slate-700">
                  <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
                    Higher resolution and color preserve more detail but create
                    larger files and take longer. Grayscale at 300 DPI is a
                    practical default for most text documents.
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {scanSettingsModel.showScanFrom && (
                      <label className="flex flex-col gap-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                        Scan from
                        <select
                          value={scanOptions.source}
                          onChange={event => setScanOptions(current => ({
                            ...current,
                            source: event.currentTarget.value as ScanOptions['source'],
                            duplex: event.currentTarget.value === 'adf' && selectedScanner.capabilities.duplex
                              ? current.duplex
                              : false,
                          }))}
                          disabled={scannerBusy || scanSettingsModel.disableScanFrom}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        >
                          {scanSettingsModel.sources.map(source => (
                            <option key={source} value={source}>
                              {source === 'adf' ? 'Document feeder' : 'Flatbed'}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    <label className="flex flex-col gap-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                      Resolution
                      <select
                        value={scanOptions.dpi}
                        onChange={event => setScanOptions(current => ({
                          ...current,
                          dpi: Number(event.currentTarget.value),
                        }))}
                        disabled={scannerBusy || scanSettingsModel.disableResolution}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      >
                        {scanSettingsModel.resolutions.map(dpi => (
                          <option key={dpi} value={dpi}>{dpi} DPI</option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                      Color
                      <select
                        value={scanOptions.colorMode}
                        onChange={event => setScanOptions(current => ({
                          ...current,
                          colorMode: event.currentTarget.value as ScanOptions['colorMode'],
                        }))}
                        disabled={scannerBusy || scanSettingsModel.disableColorMode}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      >
                        {scanSettingsModel.colorModes.map(mode => (
                          <option key={mode} value={mode}>
                            {mode === 'gray' ? 'Grayscale' : mode === 'bw' ? 'Black and white' : 'Color'}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                      Paper size
                      <select
                        value={scanOptions.paperSize}
                        onChange={event => setScanOptions(current => ({
                          ...current,
                          paperSize: event.currentTarget.value as ScanOptions['paperSize'],
                        }))}
                        disabled={scannerBusy || scanSettingsModel.disablePaperSize}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      >
                        {scanSettingsModel.paperSizes.map(size => (
                          <option key={size} value={size}>
                            {size === 'auto' ? 'Auto' : size.toUpperCase()}
                          </option>
                        ))}
                      </select>
                    </label>
                    {scanSettingsModel.showDuplex && (
                      <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-700 dark:text-slate-200">
                        <input
                          type="checkbox"
                          checked={scanOptions.duplex}
                          onChange={event => setScanOptions(current => ({
                            ...current,
                            duplex: event.currentTarget.checked,
                          }))}
                          disabled={scannerBusy}
                        />
                        Duplex (both sides)
                      </label>
                    )}
                  </div>
                </div>
              </details>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void startScannerScan()}
                disabled={
                  scannerBusy ||
                  busy ||
                  !paired ||
                  !selectedDeviceId ||
                  scannerStatus.state !== 'connected'
                }
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {scannerBusy
                  ? <Loader2 className="h-4 w-4 animate-spin" />
                  : <ScanLine className="h-4 w-4" />}
                Scan pages
              </button>
              {renderAddFileButton(
                'flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800',
              )}
              {scannerBusy && (
                <button
                  type="button"
                  onClick={() => void cancelScannerScan()}
                  className="rounded-xl border border-red-200 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/30"
                >
                  Cancel scan
                </button>
              )}
            </div>
            {scannerProgress && (
              <p role="status" className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                {scannerProgress}
              </p>
            )}
          </div>
        )}

        <input
          ref={galleryInput}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          multiple
          onChange={onInputChange}
          className="hidden"
        />
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </p>
      )}
      {status && (
        <p role="status" className="mt-3 text-sm text-slate-600 dark:text-slate-300">
          {status}
        </p>
      )}

      {pages.length > 0 ? (
        <>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pages.map((page, index) => (
              <article
                key={page.id}
                className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700"
              >
                <div className="flex h-48 items-center justify-center bg-slate-100 p-2 dark:bg-slate-800">
                  <img
                    src={page.previewUrl}
                    alt={getScannedPageLabel(index, pages.length)}
                    className="max-h-full max-w-full object-contain transition-transform"
                    style={{ transform: `rotate(${page.rotation}deg)` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 p-2">
                  <span className="min-w-0 truncate text-xs font-medium text-slate-700 dark:text-slate-200">
                    {getScannedPageLabel(index, pages.length)}
                    {page.pdfPageNumber
                      ? ` · ${page.file.name} (${page.pdfPageNumber})`
                      : ` · ${page.file.name}`}
                  </span>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      aria-label={`Move page ${index + 1} up`}
                      title="Move up"
                      disabled={busy || scannerBusy || index === 0}
                      onClick={() => movePage(index, -1)}
                      className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-700"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move page ${index + 1} down`}
                      title="Move down"
                      disabled={busy || scannerBusy || index === pages.length - 1}
                      onClick={() => movePage(index, 1)}
                      className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-700"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Rotate page ${index + 1}`}
                      title="Rotate 90 degrees"
                      disabled={busy || scannerBusy}
                      onClick={() => rotatePage(page.id)}
                      className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-700"
                    >
                      <RotateCw className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete page ${index + 1}`}
                      title="Delete page"
                      disabled={busy || scannerBusy}
                      onClick={() => removePage(page)}
                      className="rounded p-1.5 text-red-500 hover:bg-red-50 disabled:opacity-30 dark:hover:bg-red-950/30"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {getScannedDocumentSummary(pages.length)}
            </p>
            <button
              type="button"
              onClick={() => void createPDF()}
              disabled={busy || scannerBusy || pages.length === 0}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Create PDF and run OCR
            </button>
          </div>
        </>
      ) : (
        <div className="mt-4 rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
          <p>{getScanEmptyStateMessage(scannerStatus.state !== 'not-installed')}</p>
          <p className="mt-2 text-xs">
            For clear text, use 300 DPI, grayscale or black-and-white, keep the
            page flat, and scan to PDF.
          </p>
        </div>
      )}
    </section>
  )
}
