const DEFAULT_PDF_MAX_SIZE_MB = 50
const DEFAULT_PDF_MAX_PAGES = 300

function readPositiveInteger(
  name: string,
  value: string | undefined,
  defaultValue: number,
): number {
  if (value === undefined || value.trim() === '') {
    return defaultValue
  }

  const parsed = Number(value)
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw new Error(
      `${name} must be a positive whole number.`,
    )
  }

  return parsed
}

export const OCR_PDF_MAX_SIZE_MB = readPositiveInteger(
  'VITE_OCR_MAX_PDF_SIZE_MB',
  import.meta.env.VITE_OCR_MAX_PDF_SIZE_MB,
  DEFAULT_PDF_MAX_SIZE_MB,
)

export const OCR_PDF_MAX_SIZE_BYTES =
  OCR_PDF_MAX_SIZE_MB * 1024 * 1024

export const OCR_PDF_MAX_PAGES = readPositiveInteger(
  'VITE_OCR_MAX_PDF_PAGES',
  import.meta.env.VITE_OCR_MAX_PDF_PAGES,
  DEFAULT_PDF_MAX_PAGES,
)

export class OCRLimitError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'OCRLimitError'
  }
}

export function isOCRLimitError(
  error: unknown,
): error is OCRLimitError {
  return (
    error instanceof Error &&
    error.name === 'OCRLimitError'
  )
}

export function validateOCRFileSize(file: File): void {
  const isPDF =
    file.type === 'application/pdf' ||
    file.name.toLowerCase().endsWith('.pdf')

  if (!isPDF || file.size <= OCR_PDF_MAX_SIZE_BYTES) {
    return
  }

  const actualSizeMb = (
    file.size /
    (1024 * 1024)
  ).toFixed(1)

  throw new OCRLimitError(
    `This PDF is ${actualSizeMb} MiB, above the ${OCR_PDF_MAX_SIZE_MB} MiB limit. Compress it or split it into smaller PDFs and try again.`,
  )
}

export function validatePDFPageCount(pageCount: number): void {
  if (pageCount <= OCR_PDF_MAX_PAGES) {
    return
  }

  throw new OCRLimitError(
    `This PDF has ${pageCount} pages, above the ${OCR_PDF_MAX_PAGES}-page limit. Split it into smaller PDFs and try again.`,
  )
}
