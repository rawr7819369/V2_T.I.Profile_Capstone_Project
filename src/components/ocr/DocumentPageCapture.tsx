import { useEffect, useRef, useState } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import { PDFDocument } from 'pdf-lib'
import {
  ArrowDown,
  ArrowUp,
  Camera,
  FilePlus2,
  Loader2,
  RotateCw,
  Trash2,
} from 'lucide-react'

import {
  OCR_PDF_MAX_PAGES,
  OCR_PDF_MAX_SIZE_BYTES,
  OCR_PDF_MAX_SIZE_MB,
  OCRLimitError,
  validateOCRFileSize,
  validatePDFPageCount,
} from '../../lib/ocrLimits'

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
  const [pages, setPages] = useState<CapturedPage[]>([])
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const galleryInput = useRef<HTMLInputElement>(null)
  const cameraInput = useRef<HTMLInputElement>(null)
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
    }
  }

  const movePage = (index: number, offset: number) => {
    setPages(current => {
      const target = index + offset
      if (target < 0 || target >= current.length) return current
      const updated = [...current]
      ;[updated[index], updated[target]] = [updated[target], updated[index]]
      return updated
    })
  }

  const removePage = (page: CapturedPage) => {
    if (page.previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(page.previewUrl)
    }
    setPages(current => current.filter(item => item.id !== page.id))
  }

  const rotatePage = (pageId: string) => {
    setPages(current =>
      current.map(page =>
        page.id === pageId
          ? { ...page, rotation: (page.rotation + 90) % 360 }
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

  return (
    <section className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            Build a scanned document
          </h3>
          <p className="mt-1 max-w-3xl text-sm text-slate-500 dark:text-slate-400">
            Add page images or a PDF, arrange and rotate the pages, then create
            one PDF for the normal OCR and duplicate-check flow. Up to{' '}
            {OCR_PDF_MAX_PAGES} pages and {OCR_PDF_MAX_SIZE_MB} MiB per output.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => galleryInput.current?.click()}
            disabled={busy}
            className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <FilePlus2 className="h-4 w-4" />
            Add images or PDF
          </button>
          <button
            type="button"
            onClick={() => cameraInput.current?.click()}
            disabled={busy}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Camera className="h-4 w-4" />
            Camera
          </button>
          <input
            ref={galleryInput}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            multiple
            onChange={onInputChange}
            className="hidden"
          />
          <input
            ref={cameraInput}
            type="file"
            accept="image/jpeg,image/png"
            capture="environment"
            onChange={onInputChange}
            className="hidden"
          />
        </div>
      </div>

      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
        Accepted source files: JPG, PNG, and PDF. Browser camera capture is
        available on supported devices.
      </p>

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
                    alt={`Page ${index + 1}`}
                    className="max-h-full max-w-full object-contain transition-transform"
                    style={{ transform: `rotate(${page.rotation}deg)` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 p-2">
                  <span className="min-w-0 truncate text-xs font-medium text-slate-700 dark:text-slate-200">
                    Page {index + 1}
                    {page.pdfPageNumber
                      ? ` · ${page.file.name} (${page.pdfPageNumber})`
                      : ` · ${page.file.name}`}
                  </span>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      aria-label={`Move page ${index + 1} up`}
                      title="Move up"
                      disabled={busy || index === 0}
                      onClick={() => movePage(index, -1)}
                      className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-700"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move page ${index + 1} down`}
                      title="Move down"
                      disabled={busy || index === pages.length - 1}
                      onClick={() => movePage(index, 1)}
                      className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-700"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Rotate page ${index + 1}`}
                      title="Rotate 90 degrees"
                      disabled={busy}
                      onClick={() => rotatePage(page.id)}
                      className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-700"
                    >
                      <RotateCw className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete page ${index + 1}`}
                      title="Delete page"
                      disabled={busy}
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
              {pages.length} of {OCR_PDF_MAX_PAGES} pages
            </p>
            <button
              type="button"
              onClick={() => void createPDF()}
              disabled={busy || pages.length === 0}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Create PDF and run OCR
            </button>
          </div>
        </>
      ) : (
        <div className="mt-4 rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
          Add pages to start a document.
        </div>
      )}
    </section>
  )
}
