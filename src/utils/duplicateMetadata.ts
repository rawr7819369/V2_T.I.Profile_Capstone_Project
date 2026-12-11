import { normalizeForCompare } from './fileNames.ts'

export interface DuplicateMetadataValues {
  title?: string
  referenceNumber?: string
  date?: string
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object'
    ? value as Record<string, unknown>
    : {}
}

function firstString(
  records: Record<string, unknown>[],
  keys: string[],
): string {
  for (const record of records) {
    for (const key of keys) {
      const value = record[key]
      if (typeof value === 'string' && value.trim()) return value.trim()
      if (Array.isArray(value)) {
        const first = value.find(
          item => typeof item === 'string' && item.trim(),
        )
        if (typeof first === 'string') return first.trim()
      }
    }
  }

  return ''
}

function normalizeDate(value: string): string {
  const isoDate = value.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/)
  if (isoDate) {
    return `${isoDate[1]}-${isoDate[2].padStart(2, '0')}-${isoDate[3].padStart(2, '0')}`
  }

  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return normalizeForCompare(value)

  return [
    parsed.getFullYear(),
    String(parsed.getMonth() + 1).padStart(2, '0'),
    String(parsed.getDate()).padStart(2, '0'),
  ].join('-')
}

export function getDuplicateMetadataValues(
  value: unknown,
): DuplicateMetadataValues {
  const metadata = asRecord(value)
  const extracted = asRecord(metadata.extractedFields)
  const records = [metadata, extracted]
  const title = firstString(records, ['title', 'subject'])
  const referenceNumber = firstString(records, [
    'referenceNumber',
    'memorandumNo',
    'communicationNo',
    'referenceNumbers',
  ])
  const date = firstString(records, [
    'dateIssued',
    'publicationDate',
    'date',
    'dates',
  ])

  return {
    title:
      title && title !== 'Untitled Document'
        ? normalizeForCompare(title)
        : undefined,
    referenceNumber: referenceNumber
      ? normalizeForCompare(referenceNumber)
      : undefined,
    date: date ? normalizeDate(date) : undefined,
  }
}

export function matchesDuplicateMetadata(
  first: unknown,
  second: unknown,
  sameNormalizedFileName = false,
): boolean {
  const left = getDuplicateMetadataValues(first)
  const right = getDuplicateMetadataValues(second)
  const sameTitle = Boolean(
    left.title && right.title && left.title === right.title,
  )
  const sameReference = Boolean(
    left.referenceNumber &&
      right.referenceNumber &&
      left.referenceNumber === right.referenceNumber,
  )
  const sameDate = Boolean(
    left.date && right.date && left.date === right.date,
  )

  if (
    left.referenceNumber &&
    right.referenceNumber &&
    left.referenceNumber !== right.referenceNumber
  ) return false

  if (left.date && right.date && left.date !== right.date) return false

  return (
    (sameReference && (sameDate || sameTitle)) ||
    (sameTitle && sameDate) ||
    (sameNormalizedFileName && sameTitle)
  )
}
