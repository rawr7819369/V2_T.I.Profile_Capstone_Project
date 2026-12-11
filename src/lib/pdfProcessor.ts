
import * as pdfjsLib from 'pdfjs-dist'
import type {
  OCRProgress,
  OCRRecognitionOptions,
  OCRResult,
} from './tesseract'
import { validatePDFPageCount } from './ocrLimits'
import { recognizeImage } from './tesseract'

// PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc =
  `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`

export interface PDFPageResult {
  pageNumber: number
  text: string
  confidence: number
  error?: string
  words: Array<{
    text: string
    confidence: number
  }>
}

export interface PDFProcessingResult {
  fullText: string
  pages: PDFPageResult[]
  totalPages: number
  pagesProcessed: number
  failedPages: number[]
  cancelled: boolean
  overallConfidence: number
  metadata: {
    author?: string
    title?: string
    subject?: string
    keywords?: string
    creator?: string
    producer?: string
    creationDate?: string
    modificationDate?: string
  }
}

/**
 * Normalize OCR confidence to a valid percentage.
 */
function normalizeConfidence(value: unknown): number {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value)
  ) {
    return 0
  }

  return Math.max(0, Math.min(100, value))
}

/**
 * Report progress between 0 and 1.
 */
function notifyProgress(
  callback: ((progress: OCRProgress) => void) | undefined,
  status: string,
  progress: number,
): void {
  callback?.({
    status,
    progress: Math.max(0, Math.min(1, progress)),
  })
}

/**
 * Render a PDF page into an image.
 *
 * This is required so Tesseract analyzes the
 * actual visible page rather than relying on
 * embedded/selectable PDF text.
 */
async function convertPageToImage(
  page: pdfjsLib.PDFPageProxy,
  scale = 2.5,
): Promise<HTMLCanvasElement> {
  const viewport = page.getViewport({
    scale,
  })

  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')

  if (!context) {
    throw new Error(
      'Unable to initialize PDF canvas.',
    )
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
  } catch (error) {
    canvas.width = 0
    canvas.height = 0
    throw error
  }
}

/**
 * Convert a rendered page into a PNG file
 * that Tesseract.js can process.
 */
async function canvasToImageFile(
  canvas: HTMLCanvasElement,
  pageNumber: number,
): Promise<File> {
  const blob = await new Promise<Blob>(
    (resolve, reject) => {
      canvas.toBlob(
        value => {
          if (value) {
            resolve(value)
          } else {
            reject(
              new Error(
                `Failed to create image for PDF page ${pageNumber}.`,
              ),
            )
          }
        },
        'image/png',
      )
    },
  )

  return new File(
    [blob],
    `pdf-page-${pageNumber}.png`,
    {
      type: 'image/png',
    },
  )
}

/**
 * Extract available PDF document metadata.
 */
async function extractPDFMetadata(
  pdf: pdfjsLib.PDFDocumentProxy,
): Promise<PDFProcessingResult['metadata']> {
  try {
    const result = await pdf.getMetadata()

    const info = result.info as Record<
      string,
      unknown
    >

    const getString = (
      value: unknown,
    ): string | undefined => {
      return typeof value === 'string'
        ? value
        : undefined
    }

    return {
      author: getString(info?.Author),
      title: getString(info?.Title),
      subject: getString(info?.Subject),
      keywords: getString(info?.Keywords),
      creator: getString(info?.Creator),
      producer: getString(info?.Producer),
      creationDate: getString(info?.CreationDate),
      modificationDate: getString(info?.ModDate),
    }
  } catch (error) {
    console.warn(
      'PDF metadata extraction failed:',
      error,
    )

    return {}
  }
}

/**
 * Process one PDF page with actual Tesseract OCR.
 *
 * IMPORTANT:
 * - No embedded-text shortcut.
 * - No artificial 100% confidence.
 * - Every page is rendered and scanned.
 */
async function processPDFPage(
  pdf: pdfjsLib.PDFDocumentProxy,
  pageNumber: number,
  onProgress?: (progress: OCRProgress) => void,
  signal?: AbortSignal,
): Promise<PDFPageResult> {
  throwIfAborted(signal)

  const page = await pdf.getPage(pageNumber)
  let canvas: HTMLCanvasElement | null = null

  try {
    notifyProgress(
      onProgress,
      'Rendering page...',
      0.02,
    )

    canvas = await convertPageToImage(page, 2.5)

    notifyProgress(
      onProgress,
      'Preparing page image...',
      0.05,
    )

    const imageFile = await canvasToImageFile(
      canvas,
      pageNumber,
    )

    const result = await recognizeImage(
      imageFile,
      progress => {
        notifyProgress(
          onProgress,
          progress.status,
          progress.progress,
        )
      },
      { signal },
    )

    return {
      pageNumber,
      text: result.text,
      confidence: normalizeConfidence(
        result.confidence,
      ),
      words: result.words,
    }
  } finally {
    if (canvas) {
      canvas.width = 0
      canvas.height = 0
    }

    page.cleanup()
  }
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Unknown page processing error.'
}

function isCancellation(error: unknown): boolean {
  return (
    error instanceof Error &&
    error.name === 'AbortError'
  )
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    const error = new Error('OCR processing was cancelled.')
    error.name = 'AbortError'
    throw error
  }
}

function yieldToBrowser(): Promise<void> {
  return new Promise(resolve => {
    setTimeout(resolve, 0)
  })
}

/**
 * Process the entire PDF using Tesseract OCR.
 */
export async function processPDFWithOCR(
  file: File,
  onProgress?: (progress: OCRProgress) => void,
  options: OCRRecognitionOptions = {},
): Promise<PDFProcessingResult> {
  const { signal } = options
  throwIfAborted(signal)

  console.log(
    'Starting full PDF OCR processing:',
    file.name,
  )

  notifyProgress(
    onProgress,
    'Loading PDF...',
    0.02,
  )

  const arrayBuffer = await file.arrayBuffer()
  throwIfAborted(signal)

  const loadingTask = pdfjsLib.getDocument({
    data: arrayBuffer,
  })

  const pdf = await loadingTask.promise

  try {
    const totalPages = pdf.numPages

    if (totalPages === 0) {
      throw new Error(
        'The PDF does not contain any pages.',
      )
    }

    validatePDFPageCount(totalPages)

    notifyProgress(
      onProgress,
      'Reading PDF metadata...',
      0.05,
    )

    const metadata = await extractPDFMetadata(pdf)

    const pageResults: Array<PDFPageResult | undefined> =
      Array.from({ length: totalPages })
    const pageProgress = Array.from(
      { length: totalPages },
      () => 0,
    )
    const pageBatchSize = 2
    let lastReportedProgress = 0.05

    const reportPageProgress = (
      pageNumber: number,
      progress: OCRProgress,
    ) => {
      const pageIndex = pageNumber - 1
      pageProgress[pageIndex] = Math.max(
        pageProgress[pageIndex] ?? 0,
        progress.progress,
      )

      const overallProgress =
        0.05 +
        (pageProgress.reduce(
          (total, pageValue) => total + pageValue,
          0,
        ) /
          totalPages) *
          0.9

      lastReportedProgress = Math.max(
        lastReportedProgress,
        overallProgress,
      )

      notifyProgress(
        onProgress,
        `Page ${pageNumber} of ${totalPages}: ${progress.status}`,
        lastReportedProgress,
      )
    }

    for (
      let firstPage = 1;
      firstPage <= totalPages;
      firstPage += pageBatchSize
    ) {
      if (signal?.aborted) {
        break
      }

      const batch = Array.from(
        {
          length: Math.min(
            pageBatchSize,
            totalPages - firstPage + 1,
          ),
        },
        (_, index) => firstPage + index,
      )

      await Promise.all(
        batch.map(async pageNumber => {
          for (let attempt = 1; attempt <= 2; attempt += 1) {
            try {
              const pageResult = await processPDFPage(
                pdf,
                pageNumber,
                progress => {
                  reportPageProgress(pageNumber, progress)
                },
                signal,
              )

              pageResults[pageNumber - 1] = pageResult
              pageProgress[pageNumber - 1] = 1
              break
            } catch (error) {
              if (signal?.aborted || isCancellation(error)) {
                return
              }

              console.error(
                `[PDF OCR] Page ${pageNumber} attempt ${attempt} failed:`,
                error,
              )

              if (attempt === 2) {
                pageResults[pageNumber - 1] = {
                  pageNumber,
                  text: '',
                  confidence: 0,
                  words: [],
                  error: getErrorMessage(error),
                }
                pageProgress[pageNumber - 1] = 1
                break
              }

              notifyProgress(
                onProgress,
                `Retrying page ${pageNumber} of ${totalPages}...`,
                lastReportedProgress,
              )
              await yieldToBrowser()
            }
          }
        }),
      )

      if (signal?.aborted) {
        break
      }

      await yieldToBrowser()
    }

    const pages = pageResults.filter(
      (page): page is PDFPageResult => page !== undefined,
    )
    const failedPages = pages
      .filter(page => page.error)
      .map(page => page.pageNumber)
    const fullText = pages
      .map(page => page.text.trim())
      .filter(Boolean)
      .join('\n\n')

    const successfulPages = pages.filter(
      page => !page.error,
    )
    const overallConfidence = successfulPages.length
      ? successfulPages.reduce(
          (total, page) => total + page.confidence,
          0,
        ) / successfulPages.length
      : 0

    const normalizedOverallConfidence =
      normalizeConfidence(overallConfidence)

    const cancelled = Boolean(signal?.aborted)
    notifyProgress(
      onProgress,
      cancelled
        ? `Cancelled after ${pages.length} of ${totalPages} pages`
        : failedPages.length
          ? `Complete with ${failedPages.length} page(s) failed`
          : 'Complete',
      cancelled ? lastReportedProgress : 1,
    )

    console.log(
      'Full PDF OCR completed:',
      {
        pages: totalPages,
        pagesProcessed: pages.length,
        failedPages,
        cancelled,
        overallConfidence:
          normalizedOverallConfidence,
        textLength: fullText.length,
      },
    )

    return {
      fullText,
      pages,
      totalPages,
      pagesProcessed: pages.length,
      failedPages,
      cancelled,
      overallConfidence:
        normalizedOverallConfidence,
      metadata,
    }
  } finally {
    await loadingTask.destroy()
  }
}

/**
 * Convert PDF OCR results into the standard
 * OCRResult used by the rest of the system.
 */
export function pdfResultToOCRResult(
  pdfResult: PDFProcessingResult,
): OCRResult {
  return {
    text: pdfResult.fullText,
    confidence: normalizeConfidence(
      pdfResult.overallConfidence,
    ),
    words: pdfResult.pages.flatMap(
      page => page.words,
    ),
    totalPages: pdfResult.totalPages,
    pagesProcessed: pdfResult.pagesProcessed,
    failedPages: pdfResult.failedPages,
    cancelled: pdfResult.cancelled,
  }
}

/**
 * Extract author information from text.
 *
 * PDF metadata is used when available.
 */
export function extractAuthorFromText(
  text: string,
  pdfMetadata?: PDFProcessingResult['metadata'],
): string | null {
  if (pdfMetadata?.author?.trim()) {
    return pdfMetadata.author.trim()
  }

  const lines = text
    .replace(/\r/g, '')
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)

  for (const line of lines) {
    const match = line.match(
      /^FROM\s*[:\-]\s*(.+)$/i,
    )

    if (match?.[1]) {
      return match[1].trim()
    }
  }

  return null
}

/**
 * Extract a publication date from text.
 *
 * Prefer dates actually appearing in the
 * document over PDF creation metadata.
 */
export function extractPublicationDate(
  text: string,
  pdfMetadata?: PDFProcessingResult['metadata'],
): string | null {
  const datePatterns = [
    /\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}\b/i,
    /\b(?:Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.?\s+\d{1,2},?\s+\d{4}\b/i,
    /\b\d{1,2}[-/.]\d{1,2}[-/.]\d{4}\b/,
    /\b\d{4}[-/.]\d{1,2}[-/.]\d{1,2}\b/,
  ]

  for (const pattern of datePatterns) {
    const match = text.match(pattern)

    if (match?.[0]) {
      return match[0].trim()
    }
  }

  return pdfMetadata?.creationDate || null
}

/**
 * Extract document title.
 */
export function extractTitleFromText(
  text: string,
  pdfMetadata?: PDFProcessingResult['metadata'],
): string | null {
  const lines = text
    .replace(/\r/g, '')
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)

  const subjectIndex = lines.findIndex(
    line => /^SUBJECT\s*[:\-]/i.test(line),
  )

  if (subjectIndex >= 0) {
    const subjectParts: string[] = []

    const firstLine = lines[subjectIndex]
      .replace(/^SUBJECT\s*[:\-]\s*/i, '')
      .trim()

    if (firstLine) {
      subjectParts.push(firstLine)
    }

    // Include uppercase subject continuation lines.
    for (
      let i = subjectIndex + 1;
      i < Math.min(lines.length, subjectIndex + 6);
      i++
    ) {
      const line = lines[i]

      if (
        /^(?:TO|FROM|DATE|SUBJECT)\s*[:\-]/i.test(line) ||
        /^(?:Dear|Please|We|This|The)\b/i.test(line) ||
        /^(?:Prepared|Noted|Approved)\s+by\b/i.test(line)
      ) {
        break
      }

      if (line !== line.toUpperCase()) {
        break
      }

      subjectParts.push(line)
    }

    if (subjectParts.length) {
      return subjectParts.join(' ')
    }
  }

  if (pdfMetadata?.title?.trim()) {
    return pdfMetadata.title.trim()
  }

  return (
    lines.find(line => line.length > 10) ||
    null
  )
}

/**
 * Generate a brief summary from recognized text.
 */
export function generateDocumentSummary(
  text: string,
): string {
  const sentences = text
    .split(/[.!?]+/)
    .map(sentence => sentence.trim())
    .filter(sentence => sentence.length > 20)

  if (!sentences.length) {
    return 'No content available for summary.'
  }

  const summaryLength = Math.min(
    3,
    sentences.length,
  )

  const summary = sentences
    .slice(0, summaryLength)
    .join('. ')

  return (
    summary +
    (sentences.length > summaryLength ? '...' : '')
  )
}
