
import { motion } from 'framer-motion'
import {
  Check,
  ClipboardCopy,
  Download,
  FileText,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'

import type { OCRResult } from '../../lib/tesseract'
import { getConfidenceLabel } from '../../lib/tesseract'

interface OCRResultPanelProps {
  fileName: string
  result: OCRResult
  metadata?: unknown
  onDismiss?: () => void
}

type MetadataRecord = Record<string, unknown>

function asRecord(value: unknown): MetadataRecord {
  if (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value)
  ) {
    return value as MetadataRecord
  }

  return {}
}

function hasOwn(
  record: MetadataRecord,
  key: string,
): boolean {
  return Object.prototype.hasOwnProperty.call(record, key)
}

function toText(value: unknown): string {
  if (typeof value === 'string') {
    return value.trim()
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value)
  }

  if (Array.isArray(value)) {
    return value
      .map(toText)
      .filter(Boolean)
      .join(', ')
  }

  return ''
}

/**
 * Find the first saved property, even when its value is empty.
 *
 * This is important because Staff OCR Review allows users
 * to clear incorrect OCR information.
 */
function getSavedValue(
  sources: MetadataRecord[],
  keys: string[],
): string {
  for (const source of sources) {
    for (const key of keys) {
      if (hasOwn(source, key)) {
        return toText(source[key])
      }
    }
  }

  return ''
}

function normalizeAccessLevel(
  value: unknown,
): 'Department-Specific' | 'General Institution' {
  const normalized = toText(value)
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (
    normalized === 'public' ||
    normalized === 'general institution' ||
    normalized === 'general institution access' ||
    normalized === 'general department' ||
    normalized === 'general departments' ||
    normalized === 'institution wide' ||
    normalized === 'all departments'
  ) {
    return 'General Institution'
  }

  return 'Department-Specific'
}

function normalizeConfidence(value: unknown): number | null {
  if (value === null || value === undefined || value === '') {
    return null
  }

  const number =
    typeof value === 'number'
      ? value
      : Number(String(value).replace('%', '').trim())

  if (!Number.isFinite(number)) {
    return null
  }

  if (number < 0 || number > 100) {
    return null
  }

  // T.I.Pro-File stores OCR confidence as a percentage.
  // Do not multiply values between 0 and 1 by 100.
  return number
}

function InformationField({
  label,
  value,
  className = '',
}: {
  label: string
  value: string
  className?: string
}) {
  return (
    <div
      className={`min-w-0 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900 ${className}`}
    >
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
        {label}
      </p>

      <p className="mt-1 whitespace-pre-wrap break-words text-sm font-semibold text-slate-900 dark:text-slate-100">
        {value || '—'}
      </p>
    </div>
  )
}

export default function OCRResultPanel({
  fileName,
  result,
  metadata,
  onDismiss,
}: OCRResultPanelProps) {
  const [copied, setCopied] = useState(false)

  const values = useMemo(() => {
    /**
     * The Admin Document Management module can pass either:
     *
     * 1. The entire InstitutionDocument
     * 2. The document.metadata object
     *
     * Support both representations.
     */
    const root = asRecord(metadata)
    const documentMetadata = asRecord(root.metadata)

    const mainMetadata =
      Object.keys(documentMetadata).length > 0
        ? documentMetadata
        : root

    const savedMetadata = asRecord(
      mainMetadata.savedMetadata,
    )

    const rootSavedMetadata = asRecord(
      root.savedMetadata,
    )

    /**
     * Staff OCR Review writes corrected values into
     * metadata.extractedFields.
     *
     * These values must take precedence over the
     * original classification and OCR extraction.
     */
    const sources: MetadataRecord[] = [
      asRecord(mainMetadata.extractedFields),
      asRecord(savedMetadata.extractedFields),
      asRecord(rootSavedMetadata.extractedFields),
      asRecord(root.extractedFields),
      savedMetadata,
      mainMetadata,
      rootSavedMetadata,
      root,
    ]

    const read = (...keys: string[]) =>
      getSavedValue(sources, keys)

    const accessSources: MetadataRecord[] = [
      ...sources,
      asRecord(root.classificationSuggestions),
      asRecord(root.classification_suggestions),
      asRecord(mainMetadata.classificationSuggestions),
      asRecord(mainMetadata.classification_suggestions),
    ]

    const accessLevel = getSavedValue(
      accessSources,
      [
        'suggestedAccessLevel',
        'accessLevel',
        'access_level',
        'suggested_access_level',
      ],
    )

    const savedConfidence = [
      root.ocrConfidence,
      root.ocr_confidence,
      mainMetadata.ocrConfidence,
      mainMetadata.ocr_confidence,
      mainMetadata.confidence,
    ]
      .map(normalizeConfidence)
      .find(value => value !== null)

    const resultConfidence = normalizeConfidence(
      result.confidence,
    )

    return {
      category: read('category', 'documentType'),

      suggestedAccessLevel:
        normalizeAccessLevel(accessLevel),

      memorandumNo: read(
        'referenceNumber',
        'memorandumNo',
        'communicationNo',
        'referenceNumbers',
        'memorandum_no',
        'communication_no',
      ),

      author: read(
        'author',
        'preparedBy',
        'prepared_by',
        'authorName',
        'author_name',
      ),

      date: read(
        'date',
        'dateIssued',
        'publicationDate',
        'dates',
      ),

      authorRole: read(
        'authorRole',
        'preparedByRole',
        'rolePositionPreparedBy',
        'author_role',
        'prepared_by_role',
      ),

      from: read('from'),

      notedBy: read(
        'notedBy',
        'noted_by',
      ),

      to: read(
        'to',
        'recipient',
      ),

      notedByRole: read(
        'notedByRole',
        'noted_by_role',
        'rolePositionNotedBy',
      ),

      subject: read(
        'subject',
        'title',
      ),

      body: read('body') || result.text || '',

      rawOCR: result.text || '',

      confidence:
        savedConfidence ??
        resultConfidence,
    }
  }, [metadata, result])

  const confidenceLabel =
    values.confidence === null
      ? 'Unavailable'
      : getConfidenceLabel(values.confidence)

  const confidenceDisplay =
    values.confidence === null
      ? 'Unavailable'
      : `${values.confidence.toFixed(1)}%`

  const copyText = [
    `File: ${fileName}`,
    '',
    'DOCUMENT CLASSIFICATION',
    `Category: ${values.category}`,
    `Suggested Access Level: ${values.suggestedAccessLevel}`,
    `OCR Confidence: ${confidenceDisplay}`,
    '',
    'DOCUMENT INFORMATION',
    `Memorandum No. / Communication No.: ${values.memorandumNo}`,
    `Author (Prepared By): ${values.author}`,
    `Date: ${values.date}`,
    `Role / Position (Prepared By): ${values.authorRole}`,
    `From: ${values.from}`,
    `Noted By: ${values.notedBy}`,
    `To: ${values.to}`,
    `Role / Position (Noted By): ${values.notedByRole}`,
    `Subject: ${values.subject}`,
    '',
    'TEXT BODY',
    values.body,
    '',
    'COMPLETE OCR EXTRACTED TEXT',
    values.rawOCR,
  ].join('\n')

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(copyText)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.error(
        '[OCRResultPanel] Copy failed:',
        error,
      )
    }
  }

  const handleDownload = () => {
    const blob = new Blob([copyText], {
      type: 'text/plain;charset=utf-8',
    })

    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')

    anchor.href = url
    anchor.download =
      `${fileName.replace(/\.[^.]+$/, '')}_ocr.txt`

    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()

    window.setTimeout(
      () => URL.revokeObjectURL(url),
      1000,
    )
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      className="max-h-[92vh] w-full overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50 shadow-2xl dark:border-slate-700 dark:bg-slate-950"
    >
      <header className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-200 bg-white/95 p-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 sm:p-5">
        <div className="flex min-w-0 items-start gap-3">
          <span className="rounded-xl bg-blue-50 p-2.5 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
            <FileText size={22} />
          </span>

          <div className="min-w-0">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              OCR Document Result
            </h2>

            <p className="mt-1 break-all text-sm text-slate-500 dark:text-slate-400">
              {fileName}
            </p>
          </div>
        </div>

        {onDismiss && (
          <button
            type="button"
            aria-label="Close OCR result"
            onClick={onDismiss}
            className="shrink-0 rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X size={20} />
          </button>
        )}
      </header>

      <div className="space-y-5 p-4 sm:p-6">
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-slate-900 dark:text-white">
              1. Document Classification
            </h3>

            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
              {confidenceLabel}
              {' · '}
              {confidenceDisplay} confidence
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <InformationField
              label="Category"
              value={values.category}
            />

            <InformationField
              label="Suggested Access Level"
              value={values.suggestedAccessLevel}
            />
          </div>
        </section>

        <section>
          <h3 className="mb-3 font-bold text-slate-900 dark:text-white">
            2. Document Information
          </h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <InformationField
              label="Memorandum No. / Communication No."
              value={values.memorandumNo}
            />

            <InformationField
              label="Author (Prepared By)"
              value={values.author}
            />

            <InformationField
              label="Date"
              value={values.date}
            />

            <InformationField
              label="Role / Position (Prepared By)"
              value={values.authorRole}
            />

            <InformationField
              label="From"
              value={values.from}
            />

            <InformationField
              label="Noted By"
              value={values.notedBy}
            />

            <InformationField
              label="To"
              value={values.to}
            />

            <InformationField
              label="Role / Position (Noted By)"
              value={values.notedByRole}
            />

            <InformationField
              label="Subject"
              value={values.subject}
              className="sm:col-span-2"
            />
          </div>
        </section>

        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-slate-900 dark:text-white">
              3. Text Body
            </h3>

            <span className="text-xs text-slate-500 dark:text-slate-400">
              Saved document content
            </span>
          </div>

          <div className="min-h-40 whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-white p-4 text-sm leading-7 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            {values.body ||
              'No document text has been saved.'}
          </div>
        </section>

        <section>
          <div className="mb-3">
            <h3 className="font-bold text-slate-900 dark:text-white">
              Complete OCR Extracted Text
            </h3>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Original recognized text from the submitted document.
            </p>
          </div>

          <div className="max-h-72 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-white p-4 text-sm leading-6 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            {values.rawOCR ||
              'No extracted OCR text is available.'}
          </div>
        </section>

        {Array.isArray(result.words) &&
          result.words.length > 0 && (
            <details className="rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
              <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
                Word confidence details ({result.words.length} words)
              </summary>

              <div className="max-h-64 space-y-2 overflow-y-auto border-t border-slate-200 p-4 dark:border-slate-700">
                {result.words.map((word, index) => (
                  <div
                    key={`${index}-${word.text}`}
                    className="flex items-start justify-between gap-3 text-sm"
                  >
                    <span className="break-words text-slate-700 dark:text-slate-200">
                      {word.text}
                    </span>

                    <span className="shrink-0 text-xs text-slate-500 dark:text-slate-400">
                      {Number.isFinite(word.confidence)
                        ? `${word.confidence.toFixed(1)}%`
                        : '—'}
                    </span>
                  </div>
                ))}
              </div>
            </details>
          )}

        <footer className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 dark:border-slate-800 sm:flex-row sm:justify-end">
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <X size={16} />
              Close
            </button>
          )}

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download size={16} />
            Download OCR result
          </button>

          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            {copied ? (
              <Check size={16} />
            ) : (
              <ClipboardCopy size={16} />
            )}

            {copied ? 'Copied' : 'Copy result'}
          </button>
        </footer>
      </div>
    </motion.section>
  )
}
