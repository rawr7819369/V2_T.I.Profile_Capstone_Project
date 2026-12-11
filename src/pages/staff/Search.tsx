import { motion } from 'framer-motion'
import {
  Search,
  Filter,
  FileText,
  Download,
  Eye,
  Calendar,
  Building,
  ChevronDown,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { useState, useEffect, useMemo } from 'react'
import StaffLayout from '../../layouts/StaffLayout'
import {
  subscribeToUserDocuments,
  searchDocuments,
  type InstitutionDocument,
} from '../../supabase/documents'
import { useAuthContext } from '../../context/AuthContext'
import {
  downloadStoredDocument,
  openStoredDocument,
} from '../../utils/openStoredDocument'
import { getDisplayName } from '../../utils/fileNames'
const DOCUMENTS_PER_PAGE = 10
// Only these three format groups are supported.
// JPG and JPEG are treated as one format.
type DocumentFormat = 'PDF' | 'JPG / JPEG' | 'PNG'
type FormatFilter = 'All' | DocumentFormat
function HighlightText({
  text,
  query,
}: {
  text: string
  query: string
}) {
  const search = query.trim()
  if (!search || !text) {
    return <>{text}</>
  }
  const escapedQuery = search.replace(
    /[.*+?^${}()|[\]\\]/g,
    '\\$&'
  )
  const parts = text.split(
    new RegExp(`(${escapedQuery})`, 'gi')
  )
  return (
    <>
      {parts.map((part, index) =>
        part.toLowerCase() === search.toLowerCase() ? (
          <mark
            key={`${index}-${part}`}
            className="rounded-sm bg-yellow-300 px-0.5 text-slate-950 dark:bg-blue-500 dark:text-white"
          >
            {part}
          </mark>
        ) : (
          <span key={`${index}-${part}`}>{part}</span>
        )
      )}
    </>
  )
}
function cleanString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}
function normalizeDepartment(value: unknown): string {
  return cleanString(value).replace(/\s+/g, ' ').trim()
}
/**
 * Supported document formats:
 *
 * PDF        -> .pdf
 * JPG / JPEG -> .jpg or .jpeg
 * PNG        -> .png
 *
 * Filename extension takes priority.
 * MIME type is used only if there is no extension.
 *
 * Unsupported formats return null.
 */
function getDocumentFormat(
  doc: InstitutionDocument
): DocumentFormat | null {
  const fileName = cleanString(getDisplayName(doc))
    .split(/[?#]/)[0]
    .toLowerCase()
  const extensionMatch = fileName.match(
    /\.([a-z0-9]+)$/
  )
  if (extensionMatch) {
    const extension = extensionMatch[1]
    switch (extension) {
      case 'pdf':
        return 'PDF'
      case 'jpg':
      case 'jpeg':
        return 'JPG / JPEG'
      case 'png':
        return 'PNG'
      default:
        return null
    }
  }
  const mimeType = cleanString(doc.fileType)
    .toLowerCase()
    .split(';')[0]
    .trim()
  switch (mimeType) {
    case 'application/pdf':
    case 'pdf':
      return 'PDF'
    case 'image/jpeg':
    case 'image/jpg':
    case 'jpeg':
    case 'jpg':
      return 'JPG / JPEG'
    case 'image/png':
    case 'png':
      return 'PNG'
    default:
      return null
  }
}
function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) {
    return '0 Bytes'
  }
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(k)),
    sizes.length - 1
  )
  return `${
    Math.round(
      (bytes / Math.pow(k, index)) * 100
    ) / 100
  } ${sizes[index]}`
}
function getRelativeTime(
  timestamp: Date | string | number | null | undefined
): string {
  if (!timestamp) {
    return 'Unknown date'
  }
  const date =
    timestamp instanceof Date
      ? timestamp
      : new Date(timestamp)
  if (Number.isNaN(date.getTime())) {
    return 'Unknown date'
  }
  return date.toLocaleString('en-PH', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}
export default function StaffSearch() {
  const { userProfile } = useAuthContext()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedDept, setSelectedDept] = useState('All')
  const [selectedDocType, setSelectedDocType] =
    useState<FormatFilter>('All')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [documents, setDocuments] = useState<
    InstitutionDocument[]
  >([])
  const [fileError, setFileError] = useState('')
  const [failedViewDocument, setFailedViewDocument] =
    useState<InstitutionDocument | null>(null)
  const [loading, setLoading] = useState(false)
  const [searchLoading, setSearchLoading] = useState(false)
  const [searchError, setSearchError] = useState('')
  const [debouncedSearchQuery, setDebouncedSearchQuery] =
    useState('')
  const [searchResults, setSearchResults] = useState<
    InstitutionDocument[]
  >([])
  const [totalResults, setTotalResults] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  useEffect(() => {
    if (!userProfile?.uid) return
    const unsubscribe = subscribeToUserDocuments(
      userProfile.uid,
      docs => {
        setDocuments(docs)
        setLoading(false)
      },
      userProfile.department?.toLowerCase(),
      false
    )
    return () => unsubscribe()
  }, [userProfile?.uid, userProfile?.department])
  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedSearchQuery(searchQuery),
      250,
    )

    return () => window.clearTimeout(timer)
  }, [searchQuery])
  useEffect(() => {
    if (!userProfile?.uid) return

    let active = true
    void Promise.resolve().then(async () => {
      if (!active) return
      setSearchLoading(true)
      setSearchError('')

      try {
        const result = await searchDocuments(debouncedSearchQuery, {
          page: currentPage,
          pageSize: DOCUMENTS_PER_PAGE,
          matchAllTerms: true,
          departmentId:
            selectedDept === 'All' ? undefined : selectedDept,
          format:
            selectedDocType === 'All' ? undefined : selectedDocType,
          dateFrom,
          dateTo,
          staffUserId: userProfile.uid,
          staffDepartmentId: userProfile.department?.toLowerCase(),
        })
        if (!active) return
        const pages = Math.max(
          1,
          Math.ceil(result.total / DOCUMENTS_PER_PAGE),
        )
        if (currentPage > pages) {
          setCurrentPage(pages)
          return
        }
        setSearchResults(result.documents)
        setTotalResults(result.total)
      } catch (error) {
        if (!active) return
        console.error('[StaffSearch] Search failed:', error)
        setSearchResults([])
        setTotalResults(0)
        setSearchError(
          error instanceof Error
            ? error.message
            : 'Unable to search documents. Please try again.',
        )
      } finally {
        if (active) setSearchLoading(false)
      }
    })

    return () => {
      active = false
    }
  }, [
    debouncedSearchQuery,
    currentPage,
    selectedDept,
    selectedDocType,
    dateFrom,
    dateTo,
    userProfile?.uid,
    userProfile?.department,
  ])
  /**
   * Only PDF, JPG/JPEG, and PNG files are shown.
   * Excel, Word, TXT, and other formats are excluded.
   */
  const supportedDocuments = useMemo(() => {
    return documents.filter(
      doc => getDocumentFormat(doc) !== null
    )
  }, [documents])
  const departments = useMemo(() => {
    const uniqueDepartments = new Map<string, string>()
    supportedDocuments.forEach(doc => {
      const department = normalizeDepartment(
        doc.departmentId
      )
      if (!department) {
        return
      }
      const key = department.toLowerCase()
      if (!uniqueDepartments.has(key)) {
        uniqueDepartments.set(key, department)
      }
    })
    return Array.from(
      uniqueDepartments.values()
    ).sort((a, b) => a.localeCompare(b))
  }, [supportedDocuments])
  const filteredDocs = searchResults
  const totalPages = Math.max(
    1,
    Math.ceil(totalResults / DOCUMENTS_PER_PAGE),
  )
  const startIndex =
    (currentPage - 1) * DOCUMENTS_PER_PAGE
  const endIndex = Math.min(
    startIndex + DOCUMENTS_PER_PAGE,
    totalResults,
  )
  const paginatedDocs = filteredDocs
  const viewDocument = async (doc: InstitutionDocument) => {
    try {
      setFileError('')
      setFailedViewDocument(null)
      await openStoredDocument(doc.id)
    } catch (error) {
      console.error('[StaffSearch] View failed:', error)
      setFileError(error instanceof Error ? error.message : 'Unable to view document.')
      setFailedViewDocument(doc)
    }
  }
  const downloadDocument = async (doc: InstitutionDocument) => {
    try {
      setFileError('')
      setFailedViewDocument(null)
      await downloadStoredDocument(doc.id, getDisplayName(doc))
    } catch (error) {
      console.error('[StaffSearch] Download failed:', error)
      setFileError(error instanceof Error ? error.message : 'Unable to download document.')
    }
  }
  const goToPage = (page: number) => {
    if (page < 1 || page > totalPages) {
      return
    }
    setCurrentPage(page)
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }
  const clearDateFilters = () => {
    setCurrentPage(1)
    setDateFrom('')
    setDateTo('')
  }
  const hasDateFilter =
    dateFrom !== '' || dateTo !== ''
  const getPageNumbers = (): number[] => {
    if (totalPages <= 5) {
      return Array.from(
        { length: totalPages },
        (_, index) => index + 1
      )
    }
    if (currentPage <= 3) {
      return [1, 2, 3, 4, 5]
    }
    if (currentPage >= totalPages - 2) {
      return [
        totalPages - 4,
        totalPages - 3,
        totalPages - 2,
        totalPages - 1,
        totalPages,
      ]
    }
    return [
      currentPage - 2,
      currentPage - 1,
      currentPage,
      currentPage + 1,
      currentPage + 2,
    ]
  }
  return (
    <StaffLayout>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            Search &amp; Filter Documents
          </h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            Search across OCR-extracted text, titles,
            departments, references, and tags for
            staff-accessible documents.
          </p>
        </div>
        <div className="rounded-[28px] border border-slate-200/80 bg-white/70 p-6 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by keyword, OCR text, reference, title, category, or tags..."
                  value={searchQuery}
                  onChange={event => {
                    setCurrentPage(1)
                    setSearchQuery(event.target.value)
                  }}
                  className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-12 pr-4 text-sm text-slate-900 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:ring-blue-400/20"
                />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <Filter className="h-4 w-4 text-slate-500" />
                  <select
                    value={selectedDept}
                    onChange={event => {
                      setCurrentPage(1)
                      setSelectedDept(event.target.value)
                    }}
                    className="rounded-2xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    aria-label="Filter by department"
                  >
                    <option value="All">
                      All Departments
                    </option>
                    {departments.map(department => (
                      <option
                        key={department}
                        value={department}
                      >
                        {department}
                      </option>
                    ))}
                  </select>
                </div>
                {/* PDF, JPG/JPEG, and PNG only. */}
                <select
                  value={selectedDocType}
                  onChange={event => {
                    setCurrentPage(1)
                    setSelectedDocType(
                      event.target.value as FormatFilter
                    )
                  }}
                  className="rounded-2xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  aria-label="Filter by document format"
                >
                  <option value="All">
                    All Formats
                  </option>
                  <option value="PDF">
                    PDF
                  </option>
                  <option value="JPG / JPEG">
                    JPG / JPEG
                  </option>
                  <option value="PNG">
                    PNG
                  </option>
                </select>
                <button
                  type="button"
                  onClick={() =>
                    setShowFilters(current => !current)
                  }
                  className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold transition ${
                    showFilters || hasDateFilter
                      ? 'border-blue-500 bg-blue-600 text-white hover:bg-blue-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <Calendar className="h-4 w-4" />
                  {showFilters
                    ? 'Hide Filters'
                    : 'Date Filters'}
                  <ChevronDown
                    className={`h-4 w-4 transition-transform duration-200 ${
                      showFilters ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </div>
            </div>
            <motion.div
              initial={false}
              animate={{
                height: showFilters ? 'auto' : 0,
                opacity: showFilters ? 1 : 0,
              }}
              transition={{
                duration: 0.25,
                ease: [0.4, 0, 0.2, 1],
              }}
              className="overflow-hidden"
            >
              <div className="border-t border-slate-200 pt-5 dark:border-slate-700">
                <div className="flex flex-col gap-4 md:flex-row md:items-end">
                  <div className="flex-1">
                    <label
                      htmlFor="staff-search-date-from"
                      className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
                    >
                      Date From
                    </label>
                    <div className="relative">
                      <Calendar className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="staff-search-date-from"
                        type="date"
                        value={dateFrom}
                        max={dateTo || undefined}
                        onChange={event => {
                          setCurrentPage(1)
                          setDateFrom(event.target.value)
                        }}
                        className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:focus:ring-blue-400/20"
                      />
                    </div>
                  </div>
                  <div className="flex-1">
                    <label
                      htmlFor="staff-search-date-to"
                      className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
                    >
                      Date To
                    </label>
                    <div className="relative">
                      <Calendar className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="staff-search-date-to"
                        type="date"
                        min={dateFrom || undefined}
                        value={dateTo}
                        onChange={event => {
                          setCurrentPage(1)
                          setDateTo(event.target.value)
                        }}
                        className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:focus:ring-blue-400/20"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={clearDateFilters}
                    disabled={!hasDateFilter}
                    className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold transition ${
                      hasDateFilter
                        ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                        : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-600'
                    }`}
                  >
                    <X className="h-4 w-4" />
                    Clear Dates
                  </button>
                </div>
                {hasDateFilter && (
                  <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>
                      Showing documents
                      {dateFrom
                        ? ` from ${new Date(
                            `${dateFrom}T00:00:00`
                          ).toLocaleDateString()}`
                        : ''}
                      {dateTo
                        ? ` to ${new Date(
                            `${dateTo}T00:00:00`
                          ).toLocaleDateString()}`
                        : ''}
                    </span>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </div>
        {fileError && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            Unable to access document: {fileError}
            {failedViewDocument && (
              <button
                type="button"
                onClick={() => void viewDocument(failedViewDocument)}
                className="ml-3 font-semibold underline"
              >
                Retry
              </button>
            )}
          </div>
        )}
        <div className="space-y-4">
          <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
            <span>
              Found{' '}
              <strong className="text-slate-900 dark:text-white">
                {totalResults}
              </strong>{' '}
              matching documents
            </span>
            <span className="text-xs">
              {totalResults > 0
                ? `Page ${currentPage} of ${totalPages}`
                : 'Showing accessible staff files'}
            </span>
          </div>
          {searchError && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              Search failed: {searchError}
            </div>
          )}
          {searchLoading || (loading && documents.length === 0) ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-slate-500 dark:text-slate-400">
                Loading documents...
              </div>
            </div>
          ) : totalResults === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white/80 py-12 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
              <FileText className="h-12 w-12 text-slate-300" />
              <p className="mt-4 text-slate-500 dark:text-slate-400">
                No documents found
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {paginatedDocs.map(doc => {
                  const documentFormat =
                    getDocumentFormat(doc)
                  return (
                    <motion.div
                      key={doc.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="rounded-[24px] border border-slate-200/80 bg-white/70 p-5 shadow-sm transition hover:shadow-md dark:border-slate-700 dark:bg-slate-900/70"
                    >
                      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                        <div className="flex min-w-0 items-start gap-4">
                          <div className="rounded-2xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-950/50 dark:text-blue-300">
                            <FileText className="h-6 w-6" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="break-words font-semibold text-slate-900 dark:text-white">
                                <HighlightText
                                  text={getDisplayName(doc)}
                                  query={searchQuery}
                                />
                              </h3>
                              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                {documentFormat}
                              </span>
                              {doc.metadata?.documentType && (
                                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium capitalize text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300">
                                  {doc.metadata.documentType}
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                              <Building className="mr-1 inline h-3.5 w-3.5" />
                              {doc.departmentId ||
                                'Unknown Department'}
                              {' • '}
                              <Calendar className="mr-1 inline h-3.5 w-3.5" />
                              {getRelativeTime(doc.uploadedAt)}
                              {' • '}
                              Size:{' '}
                              {formatFileSize(doc.fileSize)}
                            </p>
                            <div className="mt-3 flex items-start gap-2 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/60">
                              <p className="line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                                {doc.ocrProcessed
                                  ? 'Search includes this document’s OCR text; full extracted text is not loaded in the results list.'
                                  : 'OCR text is not available for this document.'}
                              </p>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 self-end md:self-center">
                          <button
                            type="button"
                            onClick={() => void viewDocument(doc)}
                            disabled={!doc.id}
                            className="flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            <Eye className="h-4 w-4" />
                            View Details
                          </button>
                          <button
                            type="button"
                            onClick={() => void downloadDocument(doc)}
                            disabled={!doc.id}
                            className="flex items-center gap-1.5 rounded-2xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Download className="h-4 w-4" />
                            Download
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )
                })}
              </div>
              {totalPages > 1 && (
                <div className="flex flex-col items-center justify-between gap-4 pt-4 sm:flex-row">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Showing{' '}
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {startIndex + 1}
                    </span>{' '}
                    to{' '}
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {Math.min(
                        endIndex,
                        totalResults
                      )}
                    </span>{' '}
                    of{' '}
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {totalResults}
                    </span>{' '}
                    documents
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        goToPage(currentPage - 1)
                      }
                      disabled={currentPage === 1}
                      className="flex h-10 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      <span className="hidden sm:inline">
                        Previous
                      </span>
                    </button>
                    <div className="flex items-center gap-1">
                      {getPageNumbers().map(page => (
                        <button
                          key={page}
                          type="button"
                          onClick={() => goToPage(page)}
                          className={`h-10 min-w-10 rounded-xl px-3 text-sm font-semibold transition ${
                            currentPage === page
                              ? 'bg-blue-600 text-white shadow-sm hover:bg-blue-700'
                              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                          }`}
                        >
                          {page}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        goToPage(currentPage + 1)
                      }
                      disabled={currentPage === totalPages}
                      className="flex h-10 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <span className="hidden sm:inline">
                        Next
                      </span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </motion.div>
    </StaffLayout>
  )
}