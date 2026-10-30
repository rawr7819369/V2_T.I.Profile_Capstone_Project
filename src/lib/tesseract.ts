
import Tesseract from 'tesseract.js'

import {
  processPDFWithOCR,
  pdfResultToOCRResult,
  extractAuthorFromText,
  extractPublicationDate,
  extractTitleFromText,
  generateDocumentSummary,
} from './pdfProcessor'

/**
 * Standard OCR result used throughout T.I.Pro-File.
 */
export interface OCRResult {
  text: string
  confidence: number
  words: Array<{
    text: string
    confidence: number
  }>
}

/**
 * Progress information for OCR processing.
 * Progress ranges from 0 to 1.
 */
export interface OCRProgress {
  status: string
  progress: number
}

type OCRWord = OCRResult['words'][number]

/**
 * Ensure OCR confidence remains between 0 and 100.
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
 * Ensure progress remains between 0 and 1.
 */
function normalizeProgress(value: unknown): number {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value)
  ) {
    return 0
  }

  return Math.max(0, Math.min(1, value))
}

/**
 * Notify the interface about OCR progress.
 */
function reportProgress(
  callback: ((progress: OCRProgress) => void) | undefined,
  status: string,
  progress: number,
): void {
  callback?.({
    status,
    progress: normalizeProgress(progress),
  })
}

/**
 * Convert extracted text into word records.
 *
 * Used when a text extraction method does not provide
 * individual OCR word information.
 */
function createWordsFromText(
  text: string,
  confidence: number,
): OCRWord[] {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map(word => ({
      text: word,
      confidence: normalizeConfidence(confidence),
    }))
}

/**
 * Read words from a Tesseract result.
 *
 * Supports word arrays and line-based word arrays.
 * If word-level information is unavailable, it uses
 * the recognized text to construct word records.
 */
function extractOCRWords(
  data: unknown,
  fallbackText: string,
  fallbackConfidence: number,
): OCRWord[] {
  if (
    !data ||
    typeof data !== 'object'
  ) {
    return createWordsFromText(
      fallbackText,
      fallbackConfidence,
    )
  }

  const record = data as Record<string, unknown>
  const words: OCRWord[] = []

  function appendWords(value: unknown): void {
    if (!Array.isArray(value)) {
      return
    }

    for (const item of value) {
      if (
        !item ||
        typeof item !== 'object'
      ) {
        continue
      }

      const word = item as Record<string, unknown>

      const text =
        typeof word.text === 'string'
          ? word.text.trim()
          : ''

      if (!text) {
        continue
      }

      words.push({
        text,
        confidence:
          typeof word.confidence === 'number'
            ? normalizeConfidence(word.confidence)
            : fallbackConfidence,
      })
    }
  }

  // Prefer direct word information when available.
  appendWords(record.words)

  // Some Tesseract versions provide words within lines.
  if (!words.length && Array.isArray(record.lines)) {
    for (const line of record.lines) {
      if (
        line &&
        typeof line === 'object'
      ) {
        const lineRecord =
          line as Record<string, unknown>

        appendWords(lineRecord.words)
      }
    }
  }

  // Some versions nest words inside blocks and paragraphs.
  if (!words.length && Array.isArray(record.blocks)) {
    for (const block of record.blocks) {
      if (
        !block ||
        typeof block !== 'object'
      ) {
        continue
      }

      const blockRecord =
        block as Record<string, unknown>

      if (!Array.isArray(blockRecord.paragraphs)) {
        continue
      }

      for (const paragraph of blockRecord.paragraphs) {
        if (
          !paragraph ||
          typeof paragraph !== 'object'
        ) {
          continue
        }

        const paragraphRecord =
          paragraph as Record<string, unknown>

        if (!Array.isArray(paragraphRecord.lines)) {
          continue
        }

        for (const line of paragraphRecord.lines) {
          if (
            line &&
            typeof line === 'object'
          ) {
            const lineRecord =
              line as Record<string, unknown>

            appendWords(lineRecord.words)
          }
        }
      }
    }
  }

  return words.length
    ? words
    : createWordsFromText(
        fallbackText,
        fallbackConfidence,
      )
}

/**
 * DOCX text extraction placeholder.
 *
 * The current project does not have a DOCX parsing
 * implementation. Do not pretend that document text
 * was extracted successfully.
 */
async function extractDocxText(
  _arrayBuffer: ArrayBuffer,
): Promise<string> {
  throw new Error(
    'DOCX text extraction is not yet supported. Please upload a PDF, JPG, JPEG, or PNG file.',
  )
}

/**
 * Process a DOCX file.
 */
async function extractTextFromDocx(
  file: File,
  onProgress?: (progress: OCRProgress) => void,
): Promise<OCRResult> {
  reportProgress(
    onProgress,
    'Reading DOCX document...',
    0.3,
  )

  const arrayBuffer = await file.arrayBuffer()

  reportProgress(
    onProgress,
    'Extracting DOCX text...',
    0.6,
  )

  const text = await extractDocxText(arrayBuffer)

  reportProgress(
    onProgress,
    'Complete',
    1,
  )

  return {
    text,
    confidence: 100,
    words: createWordsFromText(text, 100),
  }
}

/**
 * Recognize text from a supported document.
 *
 * PDF:
 *   Uses pdfProcessor.ts.
 *   The PDF processor first attempts embedded text
 *   extraction, then uses image OCR when necessary.
 *
 * Images:
 *   Uses Tesseract.js.
 *
 * DOCX:
 *   Reports unsupported extraction until a DOCX
 *   parser is implemented.
 */
export async function recognizeImage(
  file: File,
  onProgress?: (progress: OCRProgress) => void,
): Promise<OCRResult> {
  console.log(
    'Starting document text extraction:',
    {
      name: file.name,
      type: file.type,
      size: file.size,
    },
  )

  const fileName = file.name.toLowerCase()

  const isPDF =
    file.type === 'application/pdf' ||
    fileName.endsWith('.pdf')

  const isDOCX =
    file.type ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    fileName.endsWith('.docx')

  /**
   * PDF processing
   */
  if (isPDF) {
    reportProgress(
      onProgress,
      'Preparing PDF extraction...',
      0.02,
    )

    const pdfResult = await processPDFWithOCR(
      file,
      onProgress,
    )

    const result = pdfResultToOCRResult(pdfResult)

    // DEBUG: Display the complete text extracted from the PDF.
    console.log('========== COMPLETE PDF OCR TEXT ==========')
    console.log(result.text)
    console.log('========== END PDF OCR TEXT ==========')

    console.log(
      'PDF extraction completed:',
      {
        pages: pdfResult.totalPages,
        confidence: result.confidence,
        textLength: result.text.length,
      },
    )

    return {
      text: result.text,
      confidence: normalizeConfidence(
        result.confidence,
      ),
      words: result.words,
    }
  }

  /**
   * DOCX processing
   */
  if (isDOCX) {
    return extractTextFromDocx(
      file,
      onProgress,
    )
  }

  /**
   * Image OCR
   */
  const supportedImageTypes = [
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/bmp',
    'image/tiff',
    'image/webp',
  ]

  const supportedImageExtensions =
    /\.(png|jpe?g|bmp|tiff?|webp)$/i

  const isSupportedImage =
    supportedImageTypes.includes(
      file.type.toLowerCase(),
    ) ||
    supportedImageExtensions.test(file.name)

  if (!isSupportedImage) {
    throw new Error(
      'Unsupported file format. Please upload a PDF, JPG, JPEG, or PNG image.',
    )
  }

  try {
    reportProgress(
      onProgress,
      'Initializing image OCR...',
      0.02,
    )

    const result = await Tesseract.recognize(
      file,
      'eng',
      {
        logger: info => {
          if (!info.status) {
            return
          }

          reportProgress(
            onProgress,
            info.status,
            typeof info.progress === 'number'
              ? info.progress
              : 0,
          )
        },
      },
    )

    const data = result.data

    const text =
      typeof data.text === 'string'
        ? data.text
        : ''

    const confidence = normalizeConfidence(
      data.confidence,
    )

    const words = extractOCRWords(
      data,
      text,
      confidence,
    )

    console.log(
      'Image OCR completed:',
      {
        confidence,
        textLength: text.length,
        wordCount: words.length,
      },
    )

    reportProgress(
      onProgress,
      'Complete',
      1,
    )

    return {
      text,
      confidence,
      words,
    }
  } catch (error) {
    console.error(
      'Image OCR failed:',
      error,
    )

    throw error
  }
}

/**
 * Convert confidence percentage into a label.
 */
export function getConfidenceLabel(
  confidence: number,
): 'high' | 'medium' | 'low' {
  const normalized = normalizeConfidence(
    confidence,
  )

  if (normalized >= 85) {
    return 'high'
  }

  if (normalized >= 65) {
    return 'medium'
  }

  return 'low'
}

/**
 * Preserve existing public exports used by
 * documentClassifier.ts and other modules.
 */
export {
  extractAuthorFromText,
  extractPublicationDate,
  extractTitleFromText,
  generateDocumentSummary,
}
