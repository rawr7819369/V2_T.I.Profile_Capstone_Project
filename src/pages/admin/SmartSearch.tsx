
import { useState, useMemo, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search,
  ChevronRight,
  ChevronLeft,
  LayoutGrid,
  List,
  SlidersHorizontal,
  FileText,
  Calendar,
  Tag,
  Eye,
  CheckCircle,
  Clock,
  XCircle,
  Archive,
  ScanSearch,
  Loader2,
  Zap,
  X,
} from 'lucide-react'

import AdminLayout from '../../layouts/AdminLayout'
import { useAdminDocuments } from '../../hooks/useAdminDocuments'
import type { InstitutionDocument } from '../../supabase/documents'
import { openStoredDocument } from '../../utils/openStoredDocument'
import {
  getDisplayName,
  getSecondaryTitle,
  normalizeForCompare,
} from '../../utils/fileNames'

type ViewMode = 'list' | 'grid'

type StatusFilter =
  | 'all'
  | 'Pending Verification'
  | 'Verified'
  | 'Returned for Correction'
  | 'Archived'
  | 'draft'

const DOCUMENTS_PER_PAGE = 10

function safeMillis(ts: unknown): number {
  if (!ts) return 0

  try {
    if (
      typeof ts === 'object' &&
      ts !== null &&
      'toMillis' in ts &&
      typeof ts.toMillis === 'function'
    ) {
      return ts.toMillis()
    }

    if (ts instanceof Date) {
      return ts.getTime()
    }

    if (typeof ts === 'number') {
      return ts
    }

    if (typeof ts === 'string') {
      const parsed = new Date(ts).getTime()
      return Number.isNaN(parsed) ? 0 : parsed
    }
  } catch {
    return 0
  }

  return 0
}

function formatDate(ts: unknown): string {
  const ms = safeMillis(ts)

  if (!ms) return '—'

  return new Date(ms).toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes < 0) return '0 B'

  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    sizes.length - 1,
  )

  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`
}

function statusColor(status: string): string {
  switch (status) {
    case 'Pending Verification':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'

    case 'Verified':
      return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'

    case 'Returned for Correction':
      return 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'

    case 'Archived':
      return 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300'

    default:
      return 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
  }
}

function statusIcon(status: string) {
  switch (status) {
    case 'Verified':
      return <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />

    case 'Pending Verification':
      return <Clock className="h-3.5 w-3.5 text-blue-500" />

    case 'Returned for Correction':
      return <XCircle className="h-3.5 w-3.5 text-rose-500" />

    case 'Archived':
      return <Archive className="h-3.5 w-3.5 text-violet-500" />

    default:
      return <FileText className="h-3.5 w-3.5 text-slate-400" />
  }
}

function getSearchTerms(query: string): string[] {
  return Array.from(
    new Set(
      query
        .toLocaleLowerCase()
        .trim()
        .split(/\s+/)
        .filter(Boolean),
    ),
  )
}

function getSearchableText(doc: InstitutionDocument): string {
  return [
    getDisplayName(doc),
    doc.metadata?.title ?? '',
    doc.metadata?.category ?? '',
    ...(doc.metadata?.tags ?? []),
    doc.extractedText ?? '',
  ]
    .join(' ')
    .toLocaleLowerCase()
}



function matchesSearch(
  doc: InstitutionDocument,
  query: string,
): boolean {
  const normalizedQuery = query
    .toLocaleLowerCase()
    .trim()
    .replace(/\s+/g, ' ')

  if (!normalizedQuery) return true

  const searchableText = getSearchableText(doc)
    .toLocaleLowerCase()
    .replace(/\s+/g, ' ')

  // Require the entire search phrase to appear consecutively.
  return (
    normalizeForCompare(getDisplayName(doc)).includes(
      normalizeForCompare(normalizedQuery),
    ) || searchableText.includes(normalizedQuery)
  )
}

function scoreDoc(
  doc: InstitutionDocument,
  query: string,
): number {
  if (!query.trim()) {
    return safeMillis(doc.uploadedAt)
  }

  const terms = getSearchTerms(query)
  const title = (doc.metadata?.title ?? '').toLowerCase()
  const fileName = normalizeForCompare(getDisplayName(doc))
  const category = (doc.metadata?.category ?? '').toLowerCase()
  const tags = (doc.metadata?.tags ?? [])
    .join(' ')
    .toLowerCase()
  const extractedText = (doc.extractedText ?? '').toLowerCase()

  let score = 0

  for (const term of terms) {
    if (title.includes(term)) score += 100
    if (fileName.includes(normalizeForCompare(term))) score += 80
    if (tags.includes(term)) score += 60
    if (category.includes(term)) score += 40
    if (extractedText.includes(term)) score += 20
  }

  return score
}

function Highlight({
  text,
  query,
}: {
  text: string
  query: string
}) {
  const terms = getSearchTerms(query)

  if (!terms.length || !text) {
    return <span>{text}</span>
  }

  const escapedTerms = terms.map(term =>
    term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
  )

  const expression = new RegExp(
    `(${escapedTerms.join('|')})`,
    'gi',
  )

  const parts = text.split(expression)

  return (
    <span>
      {parts.map((part, index) =>
        terms.includes(part.toLowerCase()) ? (
          <mark
            key={index}
            className="rounded bg-blue-200 px-0.5 text-blue-950 dark:bg-blue-700 dark:text-white"
          >
            {part}
          </mark>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </span>
  )
}

export default function SmartSearch() {
  const { docs, loading, connected } = useAdminDocuments()

  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [viewMode, setViewMode] = useState<ViewMode>('list')
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>('all')
  const [ocrOnly, setOcrOnly] = useState(false)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [preview, setPreview] =
    useState<InstitutionDocument | null>(null)
  const [viewError, setViewError] = useState('')
  const [openingDocument, setOpeningDocument] = useState(false)
  const [cmdOpen, setCmdOpen] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)

  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const timer = setTimeout(
      () => setDebouncedQuery(query),
      250,
    )

    return () => clearTimeout(timer)
  }, [query])

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === 'k'
      ) {
        event.preventDefault()
        setCmdOpen(true)
      }

      if (event.key === 'Escape') {
        setCmdOpen(false)
        setPreview(null)
        setViewError('')
      }
    }

    window.addEventListener('keydown', handler)

    return () => window.removeEventListener('keydown', handler)
  }, [])

  useEffect(() => {
    if (cmdOpen) {
      inputRef.current?.focus()
    }
  }, [cmdOpen])

  // Reset pagination whenever search or filters change.
  useEffect(() => {
    setCurrentPage(1)
  }, [
    debouncedQuery,
    statusFilter,
    ocrOnly,
    dateFrom,
    dateTo,
  ])

  const results = useMemo(() => {
    let list = [...docs]

    if (statusFilter !== 'all') {
      list = list.filter(doc => doc.status === statusFilter)
    }

    if (ocrOnly) {
      list = list.filter(doc => doc.ocrProcessed)
    }

    if (debouncedQuery.trim()) {
      list = list.filter(doc =>
        matchesSearch(doc, debouncedQuery),
      )
    }

    if (dateFrom || dateTo) {
      list = list.filter(doc => {
        const uploadedMillis = safeMillis(doc.uploadedAt)

        if (!uploadedMillis) return false

        const docDate = new Date(uploadedMillis)

        if (dateFrom) {
          const fromDate = new Date(`${dateFrom}T00:00:00`)

          if (docDate < fromDate) return false
        }

        if (dateTo) {
          const toDate = new Date(`${dateTo}T23:59:59.999`)

          if (docDate > toDate) return false
        }

        return true
      })
    }

    list.sort((a, b) => {
      const relevanceDifference =
        scoreDoc(b, debouncedQuery) -
        scoreDoc(a, debouncedQuery)

      if (relevanceDifference !== 0) {
        return relevanceDifference
      }

      return safeMillis(b.uploadedAt) - safeMillis(a.uploadedAt)
    })

    return list
  }, [
    docs,
    debouncedQuery,
    statusFilter,
    ocrOnly,
    dateFrom,
    dateTo,
  ])

  const totalPages = Math.max(
    1,
    Math.ceil(results.length / DOCUMENTS_PER_PAGE),
  )

  const paginatedResults = useMemo(() => {
    const startIndex = (currentPage - 1) * DOCUMENTS_PER_PAGE

    return results.slice(
      startIndex,
      startIndex + DOCUMENTS_PER_PAGE,
    )
  }, [results, currentPage])

  // Keep the current page valid when documents are removed or updated.
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages)
    }
  }, [currentPage, totalPages])

  const suggestions = useMemo(() => {
    const tags = new Set<string>()

    docs.forEach(doc => {
      doc.metadata?.tags?.forEach(tag => {
        if (tag.trim()) tags.add(tag)
      })
    })

    return Array.from(tags).slice(0, 5)
  }, [docs])

  const openDocument = async (doc: InstitutionDocument) => {
    setViewError('')
    setOpeningDocument(true)

    try {
      await openStoredDocument(doc.id)
    } catch (error) {
      console.error('[SmartSearch] Document view failed:', error)
      setViewError(
        error instanceof Error
          ? error.message
          : 'Unable to open this document. Please try again.',
      )
    } finally {
      setOpeningDocument(false)
    }
  }

  const firstResult =
    results.length === 0
      ? 0
      : (currentPage - 1) * DOCUMENTS_PER_PAGE + 1

  const lastResult = Math.min(
    currentPage * DOCUMENTS_PER_PAGE,
    results.length,
  )

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Document preview */}
        <AnimatePresence>
          {preview && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
              onClick={() => {
                setPreview(null)
                setViewError('')
              }}
            >
              <motion.div
                initial={{ scale: 0.96, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.96, opacity: 0 }}
                className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900"
                onClick={event => event.stopPropagation()}
              >
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="break-words font-semibold text-slate-900 dark:text-white">
                      {getDisplayName(preview)}
                    </h3>
                    {getSecondaryTitle(preview) && (
                      <p className="mt-1 break-words text-xs text-slate-500">
                        OCR title: {getSecondaryTitle(preview)}
                      </p>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span>{formatDate(preview.uploadedAt)}</span>
                      <span>{formatBytes(preview.fileSize)}</span>

                      <span
                        className={`rounded-full px-2 py-0.5 font-medium ${statusColor(preview.status)}`}
                      >
                        {preview.status}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setPreview(null)
                      setViewError('')
                    }}
                    aria-label="Close preview"
                    className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <X className="h-5 w-5 text-slate-500" />
                  </button>
                </div>

                {preview.metadata?.tags &&
                  preview.metadata.tags.length > 0 && (
                    <div className="mb-4 flex flex-wrap gap-1.5">
                      {preview.metadata.tags.map(tag => (
                        <span
                          key={tag}
                          className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                <button
                  type="button"
                  onClick={() => void openDocument(preview)}
                  disabled={openingDocument}
                  className="mb-4 flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  <Eye className="h-4 w-4" />
                  {openingDocument ? 'Opening…' : 'View Document'}
                </button>

                {viewError && (
                  <div
                    role="alert"
                    className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
                  >
                    <span>{viewError}</span>
                    <button
                      type="button"
                      onClick={() => void openDocument(preview)}
                      disabled={openingDocument}
                      className="rounded-lg border border-red-300 px-3 py-1.5 font-semibold hover:bg-red-100 disabled:opacity-50 dark:border-red-800 dark:hover:bg-red-900/40"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {preview.extractedText ? (
                  <div className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-2xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    <Highlight
                      text={preview.extractedText.substring(0, 5000)}
                      query={debouncedQuery}
                    />
                  </div>
                ) : (
                  <p className="rounded-2xl bg-slate-50 py-6 text-center text-sm text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    No extracted OCR text is available for this document.
                  </p>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Search command palette */}
        <AnimatePresence>
          {cmdOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/40 px-4 pt-20 backdrop-blur-sm"
              onClick={() => setCmdOpen(false)}
            >
              <motion.div
                initial={{ y: -12, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -12, opacity: 0 }}
                className="w-full max-w-2xl rounded-[28px] border border-slate-200 bg-white p-4 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
                onClick={event => event.stopPropagation()}
              >
                <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 dark:border-slate-700 dark:bg-slate-800">
                  <Search className="h-5 w-5 text-slate-500" />

                  <input
                    ref={inputRef}
                    value={query}
                    onChange={event => setQuery(event.target.value)}
                    placeholder="Search document names or OCR words..."
                    className="w-full border-none bg-transparent text-sm outline-none dark:text-white"
                    onKeyDown={event => {
                      if (event.key === 'Enter') {
                        setCmdOpen(false)
                      }
                    }}
                  />

                  <kbd className="rounded-xl border border-slate-200 bg-white px-2 py-1 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-700 dark:text-slate-400">
                    Esc
                  </kbd>
                </div>

                {suggestions.length > 0 && (
                  <div className="mt-3">
                    <p className="mb-2 px-1 text-xs text-slate-400">
                      Suggested tags
                    </p>

                    <div className="flex flex-wrap gap-2">
                      {suggestions.map(tag => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => {
                            setQuery(tag)
                            setCmdOpen(false)
                          }}
                          className="rounded-xl bg-blue-50 px-3 py-1.5 text-sm text-blue-700 hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-300"
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Header */}
        <div className="flex flex-col gap-2 border-b border-slate-200/70 pb-4 dark:border-slate-700">
          <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <span>Dashboard</span>
            <ChevronRight className="h-4 w-4" />
            <span>Smart Search</span>
          </div>

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
                Smart Search
              </h1>

              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Search document contents using OCR text, filenames, tags,
                and metadata.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                  connected
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    connected ? 'animate-pulse bg-emerald-500' : 'bg-slate-400'
                  }`}
                />
                {connected ? 'Live' : 'Connecting…'}
              </span>

              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                <Zap className="h-3.5 w-3.5" />
                Ctrl K
              </button>
            </div>
          </div>
        </div>

        {/* Main search */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />

          <input
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Type any word found in a document..."
            aria-label="Search documents and OCR text"
            className="w-full rounded-2xl border border-slate-200 bg-white/90 py-3.5 pl-12 pr-12 text-sm shadow-sm outline-none focus:border-blue-400 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-100"
          />

          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-4 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Suggested tags */}
        {suggestions.length > 0 && !query && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500">Quick tags:</span>

            {suggestions.map(tag => (
              <button
                key={tag}
                type="button"
                onClick={() => setQuery(tag)}
                className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-300"
              >
                {tag}
              </button>
            ))}
          </div>
        )}

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/80 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
          <div>
            {loading ? (
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading documents...
              </div>
            ) : (
              <>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {results.length} result{results.length !== 1 ? 's' : ''}
                  {debouncedQuery && (
                    <span className="ml-1 font-normal text-slate-500">
                      for "{debouncedQuery}"
                    </span>
                  )}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {results.length > 0
                    ? `Showing ${firstResult}–${lastResult} of ${results.length} · 10 documents per page`
                    : 'Search across available OCR text and metadata'}
                </p>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFilters(previous => !previous)}
              className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-sm transition ${
                showFilters
                  ? 'border-blue-400 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                  : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
            </button>

            <div className="flex items-center rounded-2xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="List view"
                className={`rounded-xl p-2 ${
                  viewMode === 'list'
                    ? 'bg-slate-900 text-white dark:bg-blue-600'
                    : 'text-slate-500'
                }`}
              >
                <List className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                className={`rounded-xl p-2 ${
                  viewMode === 'grid'
                    ? 'bg-slate-900 text-white dark:bg-blue-600'
                    : 'text-slate-500'
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Filters */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/80"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Status:
                </span>

                {(
                  [
                    'all',
                    'Pending Verification',
                    'Verified',
                    'Returned for Correction',
                    'Archived',
                  ] as StatusFilter[]
                ).map(status => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                      statusFilter === status
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {status === 'all' ? 'All' : status}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Date:
                </span>

                <input
                  type="date"
                  aria-label="Start date"
                  value={dateFrom}
                  onChange={event => setDateFrom(event.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />

                <span className="text-xs text-slate-400">to</span>

                <input
                  type="date"
                  aria-label="End date"
                  value={dateTo}
                  onChange={event => setDateTo(event.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={ocrOnly}
                  onChange={event => setOcrOnly(event.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />

                <span className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300">
                  <ScanSearch className="h-3.5 w-3.5" />
                  OCR processed only
                </span>
              </label>

              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all')
                  setOcrOnly(false)
                  setDateFrom('')
                  setDateTo('')
                  setQuery('')
                }}
                className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                Clear filters
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results */}
        {loading ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white/80 py-20 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
            <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
            <p className="mt-3 text-sm text-slate-500">
              Loading documents...
            </p>
          </div>
        ) : results.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white/80 px-4 py-20 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
            <Search className="h-12 w-12 text-slate-300" />

            <p className="mt-3 font-medium text-slate-700 dark:text-slate-200">
              No matching documents found
            </p>

            <p className="mt-1 max-w-md text-sm text-slate-500">
              Try another word, or check that the document has saved OCR text.
            </p>

            {(query || statusFilter !== 'all' || ocrOnly || dateFrom || dateTo) && (
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setStatusFilter('all')
                  setOcrOnly(false)
                  setDateFrom('')
                  setDateTo('')
                }}
                className="mt-3 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                Clear search and filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div
              className={
                viewMode === 'grid'
                  ? 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3'
                  : 'space-y-3'
              }
            >
              <AnimatePresence initial={false}>
                {paginatedResults.map(doc => (
                  <motion.div
                    key={doc.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    layout
                    className="rounded-2xl border border-slate-200 bg-white/90 p-4 shadow-sm transition hover:border-blue-300 hover:shadow-md dark:border-slate-700 dark:bg-slate-900/80 dark:hover:border-blue-800"
                  >
                    <div className="flex items-start gap-3">
                      <div className="shrink-0 rounded-xl bg-blue-50 p-2 dark:bg-blue-950/40">
                        <FileText className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <h3 className="break-words text-sm font-semibold text-slate-900 dark:text-slate-100">
                            <Highlight
                              text={getDisplayName(doc)}
                              query={debouncedQuery}
                            />
                          </h3>

                          <div className="flex shrink-0 items-center gap-1.5">
                            {statusIcon(doc.status)}

                            <span
                              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${statusColor(doc.status)}`}
                            >
                              {doc.status}
                            </span>
                          </div>
                        </div>

                        {getSecondaryTitle(doc) && (
                          <p className="mt-1 break-words text-xs text-slate-500">
                            OCR title: {getSecondaryTitle(doc)}
                          </p>
                        )}

                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {formatDate(doc.uploadedAt)}
                          </span>

                          <span>{formatBytes(doc.fileSize)}</span>

                          <span>
                            {doc.metadata?.category || 'Uncategorized'}
                          </span>

                          {doc.ocrProcessed && (
                            <span className="flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
                              <ScanSearch className="h-3 w-3" />
                              OCR processed
                            </span>
                          )}
                        </div>

                        {doc.extractedText && debouncedQuery && (
                          <div className="mt-2 rounded-xl bg-slate-50 p-2.5 text-xs leading-relaxed text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            <p className="mb-1 font-medium text-slate-500 dark:text-slate-400">
                              Matching OCR content
                            </p>

                            <Highlight
                              text={(() => {
                                const text = doc.extractedText ?? ''
                                const terms = getSearchTerms(debouncedQuery)
                                const lowerText = text.toLowerCase()
                                const firstMatch = terms
                                  .map(term => lowerText.indexOf(term))
                                  .filter(index => index >= 0)
                                  .sort((a, b) => a - b)[0]

                                if (firstMatch === undefined) {
                                  return text.substring(0, 200)
                                }

                                const start = Math.max(0, firstMatch - 70)
                                const end = Math.min(text.length, firstMatch + 160)

                                return `${start > 0 ? '…' : ''}${text.substring(start, end)}${end < text.length ? '…' : ''}`
                              })()}
                              query={debouncedQuery}
                            />
                          </div>
                        )}

                        {doc.metadata?.tags && doc.metadata.tags.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {doc.metadata.tags.slice(0, 4).map(tag => (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => setQuery(tag)}
                                className="flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-500 hover:bg-blue-100 hover:text-blue-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-blue-950/40 dark:hover:text-blue-300"
                              >
                                <Tag className="h-3 w-3" />
                                <Highlight text={tag} query={debouncedQuery} />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* The only document action is View Document */}
                    <div className="mt-3 flex justify-end border-t border-slate-100 pt-3 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          setViewError('')
                          setPreview(doc)
                        }}
                        className="flex items-center gap-2 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
                      >
                        <Eye className="h-4 w-4" />
                        View Document
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/80 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Showing{' '}
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {firstResult}–{lastResult}
                </span>{' '}
                of{' '}
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {results.length}
                </span>{' '}
                documents
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() =>
                    setCurrentPage(page => Math.max(1, page - 1))
                  }
                  className="flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>

                {Array.from(
                  { length: totalPages },
                  (_, index) => index + 1,
                )
                  .filter(page =>
                    page === 1 ||
                    page === totalPages ||
                    Math.abs(page - currentPage) <= 1,
                  )
                  .map((page, index, visiblePages) => (
                    <span key={page} className="contents">
                      {index > 0 &&
                        page - visiblePages[index - 1] > 1 && (
                          <span className="px-1 text-slate-400">…</span>
                        )}

                      <button
                        type="button"
                        onClick={() => setCurrentPage(page)}
                        aria-current={currentPage === page ? 'page' : undefined}
                        className={`min-w-10 rounded-xl px-3 py-2 text-sm font-medium transition ${
                          currentPage === page
                            ? 'bg-blue-600 text-white'
                            : 'border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                        }`}
                      >
                        {page}
                      </button>
                    </span>
                  ))}

                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() =>
                    setCurrentPage(page =>
                      Math.min(totalPages, page + 1),
                    )
                  }
                  className="flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  )
}
