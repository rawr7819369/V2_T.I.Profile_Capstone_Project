
import { motion } from 'framer-motion'
import {
  FolderOpen,
  ShieldCheck,
  Download,
  Eye,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'

import StaffLayout from '../../layouts/StaffLayout'
import { useAuthContext } from '../../context/AuthContext'
import { supabase } from '../../supabase/config'

const DOCUMENTS_PER_PAGE = 10

type DocumentScope =
  | 'Department-Specific'
  | 'General Institution'

type CategoryFilter = 'All' | DocumentScope
type MetadataRecord = Record<string, unknown>

interface DocumentRow {
  id: string
  file_name: string | null
  file_type: string | null
  file_size: number | null
  storage_path: string | null
  department_id: string | null
  status: string | null
  is_public: boolean | null
  uploaded_at: string | null
  updated_at: string | null
  extracted_text: string | null
  metadata: unknown
  classification_suggestions: unknown
}

interface FilteredDoc {
  id: string
  title: string
  scope: DocumentScope
  department: string
  fileType: string
  fileSize: string
  lastUpdated: string
  summaryText: string
}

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

function firstText(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) {
      return value.trim()
    }
  }

  return ''
}

function normalizeAccessLevel(
  value: unknown
): 'department' | 'public' | null {
  if (typeof value !== 'string') return null

  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[_\s]+/g, '-')

  if (
    [
      'department',
      'department-specific',
      'department-only',
    ].includes(normalized)
  ) {
    return 'department'
  }

  if (
    [
      'public',
      'general-institution',
      'general-institutional',
    ].includes(normalized)
  ) {
    return 'public'
  }

  return null
}

function getDocumentScope(
  doc: DocumentRow
): DocumentScope | null {
  const metadata = asRecord(doc.metadata)
  const extractedFields = asRecord(
    metadata.extractedFields
  )
  const suggestions = asRecord(
    doc.classification_suggestions
  )
  const suggestionFields = asRecord(
    suggestions.extractedFields
  )

  const values: unknown[] = [
    metadata.suggestedAccessLevel,
    metadata.accessLevel,
    metadata.access_level,
    metadata.suggested_access_level,
    extractedFields.suggestedAccessLevel,
    extractedFields.accessLevel,
    extractedFields.access_level,
    extractedFields.suggested_access_level,
    suggestions.suggestedAccessLevel,
    suggestions.accessLevel,
    suggestions.access_level,
    suggestions.suggested_access_level,
    suggestionFields.suggestedAccessLevel,
    suggestionFields.accessLevel,
  ]

  for (const value of values) {
    const accessLevel = normalizeAccessLevel(value)

    if (accessLevel === 'department') {
      return 'Department-Specific'
    }

    if (accessLevel === 'public') {
      return 'General Institution'
    }
  }

  // The verified database access flag is the fallback
  // when legacy documents have no recognizable metadata.
  if (doc.is_public === true) {
    return 'General Institution'
  }

  if (doc.is_public === false) {
    return 'Department-Specific'
  }

  return null
}

function getDepartmentAbbreviation(
  value: string | null | undefined
): string {
  const department = (value || '')
    .split('(')[0]
    .trim()
    .toUpperCase()

  return department || 'Not specified'
}

function formatFileSize(
  bytes: number | null | undefined
): string {
  if (
    typeof bytes !== 'number' ||
    !Number.isFinite(bytes) ||
    bytes <= 0
  ) {
    return '0 Bytes'
  }

  const units = ['Bytes', 'KB', 'MB', 'GB']
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  )

  const value = bytes / Math.pow(1024, index)

  return `${Math.round(value * 100) / 100} ${units[index]}`
}

function getFileType(doc: DocumentRow): string {
  const fileName = firstText(doc.file_name)
    .toLowerCase()
    .split(/[?#]/)[0]

  if (fileName.endsWith('.pdf')) return 'PDF'

  if (
    fileName.endsWith('.jpg') ||
    fileName.endsWith('.jpeg')
  ) {
    return 'JPG / JPEG'
  }

  if (fileName.endsWith('.png')) return 'PNG'

  const mimeType = firstText(
    doc.file_type
  ).toLowerCase()

  if (mimeType.includes('pdf')) return 'PDF'

  if (
    mimeType.includes('jpeg') ||
    mimeType.includes('jpg')
  ) {
    return 'JPG / JPEG'
  }

  if (mimeType.includes('png')) return 'PNG'

  return 'FILE'
}

function getSummaryText(doc: DocumentRow): string {
  const metadata = asRecord(doc.metadata)

  const text = firstText(
    metadata.documentSummary,
    doc.extracted_text
  )

  if (!text) return 'No text extracted'

  return text.length > 150
    ? `${text.substring(0, 150)}...`
    : text
}

function formatDateTime(
  value: string | null | undefined
): string {
  if (!value) return 'Unknown date'

  const date = new Date(value)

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

function convertToFilteredDoc(
  doc: DocumentRow,
  scope: DocumentScope
): FilteredDoc {
  return {
    id: doc.id,
    title: firstText(doc.file_name) || 'Untitled Document',
    scope,
    department:
      scope === 'Department-Specific'
        ? getDepartmentAbbreviation(doc.department_id)
        : 'All Authorized Staff',
    fileType: getFileType(doc),
    fileSize: formatFileSize(doc.file_size),
    lastUpdated: formatDateTime(
      doc.updated_at || doc.uploaded_at
    ),
    summaryText: getSummaryText(doc),
  }
}

async function getDocumentBlob(
  documentId: string
): Promise<Blob> {
  // Re-check document visibility before accessing the file.
  const { data: record, error: recordError } =
    await supabase
      .from('documents')
      .select('storage_path, status')
      .eq('id', documentId)
      .eq('status', 'Verified')
      .single()

  if (recordError) {
    throw new Error(
      `Unable to retrieve document information: ${recordError.message}`
    )
  }

  const storagePath = record?.storage_path

  if (
    typeof storagePath !== 'string' ||
    !storagePath.trim()
  ) {
    throw new Error(
      'The document storage path was not found.'
    )
  }

  const { data: fileBlob, error: downloadError } =
    await supabase.storage
      .from('documents')
      .download(storagePath)

  if (downloadError) {
    throw new Error(
      `Unable to retrieve document file: ${downloadError.message}`
    )
  }

  if (!fileBlob) {
    throw new Error(
      'The document file could not be loaded.'
    )
  }

  return fileBlob
}

export default function StaffFilteredDocuments() {
  const { userProfile } = useAuthContext()

  const [filterCategory, setFilterCategory] =
    useState<CategoryFilter>('All')

  const [documents, setDocuments] =
    useState<DocumentRow[]>([])

  const [loading, setLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const [fileError, setFileError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [busyDocumentId, setBusyDocumentId] =
    useState<string | null>(null)

  const loadDocuments = useCallback(async () => {
    if (!userProfile?.uid) {
      setDocuments([])
      setLoading(false)
      return
    }

    setLoading(true)
    setLoadError('')

    try {
      // Supabase RLS determines which Verified
      // documents the signed-in Staff may read.
      // No uploader restriction is applied here.
      const { data, error } = await supabase
        .from('documents')
        .select(`
          id,
          file_name,
          file_type,
          file_size,
          storage_path,
          department_id,
          status,
          is_public,
          uploaded_at,
          updated_at,
          extracted_text,
          metadata,
          classification_suggestions
        `)
        .eq('status', 'Verified')
        .order('uploaded_at', {
          ascending: false,
        })

      if (error) throw error

      setDocuments((data || []) as DocumentRow[])
    } catch (error) {
      console.error(
        '[StaffFilteredDocuments] Load error:',
        error
      )

      setDocuments([])

      setLoadError(
        error instanceof Error
          ? error.message
          : 'Unable to load verified documents.'
      )
    } finally {
      setLoading(false)
    }
  }, [userProfile?.uid])

  useEffect(() => {
    void loadDocuments()

    if (!userProfile?.uid) return

    // Refresh when documents are verified, updated,
    // or their access levels change.
    const channel = supabase
      .channel(
        `staff-filtered-documents-${userProfile.uid}`
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'documents',
        },
        () => {
          void loadDocuments()
        }
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [userProfile?.uid, loadDocuments])

  const categorizedDocs = useMemo(() => {
    return documents.flatMap(doc => {
      if (doc.status !== 'Verified') return []

      const scope = getDocumentScope(doc)

      if (!scope) return []

      return [convertToFilteredDoc(doc, scope)]
    })
  }, [documents])

  const displayedDocs = useMemo(() => {
    if (filterCategory === 'All') {
      return categorizedDocs
    }

    return categorizedDocs.filter(
      doc => doc.scope === filterCategory
    )
  }, [categorizedDocs, filterCategory])

  const totalPages = Math.ceil(
    displayedDocs.length / DOCUMENTS_PER_PAGE
  )

  const safeCurrentPage = Math.min(
    currentPage,
    Math.max(1, totalPages)
  )

  const startIndex =
    (safeCurrentPage - 1) * DOCUMENTS_PER_PAGE

  const endIndex =
    startIndex + DOCUMENTS_PER_PAGE

  const paginatedDocs = displayedDocs.slice(
    startIndex,
    endIndex
  )

  const handleCategoryChange = (
    category: CategoryFilter
  ) => {
    setFilterCategory(category)
    setCurrentPage(1)
    setFileError('')
  }

  const goToPage = (page: number) => {
    if (page < 1 || page > totalPages) return

    setCurrentPage(page)

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  const getPageNumbers = (): number[] => {
    if (totalPages <= 5) {
      return Array.from(
        { length: totalPages },
        (_, index) => index + 1
      )
    }

    if (safeCurrentPage <= 3) {
      return [1, 2, 3, 4, 5]
    }

    if (safeCurrentPage >= totalPages - 2) {
      return [
        totalPages - 4,
        totalPages - 3,
        totalPages - 2,
        totalPages - 1,
        totalPages,
      ]
    }

    return [
      safeCurrentPage - 2,
      safeCurrentPage - 1,
      safeCurrentPage,
      safeCurrentPage + 1,
      safeCurrentPage + 2,
    ]
  }

  const viewDocument = async (doc: FilteredDoc) => {
    if (busyDocumentId) return

    const previewTab = window.open(
      'about:blank',
      '_blank'
    )

    if (!previewTab) {
      setFileError(
        'Please allow pop-ups to view this document.'
      )
      return
    }

    setFileError('')
    setBusyDocumentId(doc.id)

    try {
      const fileBlob = await getDocumentBlob(doc.id)
      const objectUrl = URL.createObjectURL(fileBlob)

      if (previewTab.closed) {
        URL.revokeObjectURL(objectUrl)
        return
      }

      previewTab.location.replace(objectUrl)

      window.setTimeout(() => {
        URL.revokeObjectURL(objectUrl)
      }, 300000)
    } catch (error) {
      previewTab.close()

      console.error(
        '[StaffFilteredDocuments] View error:',
        error
      )

      setFileError(
        error instanceof Error
          ? error.message
          : 'Unable to view this document.'
      )
    } finally {
      setBusyDocumentId(null)
    }
  }

  const downloadDocument = async (
    doc: FilteredDoc
  ) => {
    if (busyDocumentId) return

    setFileError('')
    setBusyDocumentId(doc.id)

    try {
      const fileBlob = await getDocumentBlob(doc.id)
      const objectUrl = URL.createObjectURL(fileBlob)

      const link = document.createElement('a')

      link.href = objectUrl
      link.download = doc.title
      link.style.display = 'none'

      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      window.setTimeout(() => {
        URL.revokeObjectURL(objectUrl)
      }, 60000)
    } catch (error) {
      console.error(
        '[StaffFilteredDocuments] Download error:',
        error
      )

      setFileError(
        error instanceof Error
          ? error.message
          : 'Unable to download this document.'
      )
    } finally {
      setBusyDocumentId(null)
    }
  }

  const categoryOptions: CategoryFilter[] = [
    'All',
    'Department-Specific',
    'General Institution',
  ]

  return (
    <StaffLayout>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            Filtered Documents
          </h1>

          <p className="mt-2 text-slate-600 dark:text-slate-300">
            Browse verified documents accessible to your
            department and General Institution documents.
            Documents from other departments are view-only.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 rounded-[24px] border border-slate-200/80 bg-white/70 p-2 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
          {categoryOptions.map(category => (
            <button
              key={category}
              type="button"
              onClick={() =>
                handleCategoryChange(category)
              }
              className={`rounded-2xl px-4 py-2.5 text-sm font-semibold transition ${
                filterCategory === category
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {(fileError || loadError) && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
          >
            {fileError || loadError}
          </div>
        )}

        {!loading && displayedDocs.length > 0 && (
          <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
            <span>
              Found{' '}
              <strong className="text-slate-900 dark:text-white">
                {displayedDocs.length}
              </strong>{' '}
              verified documents
            </span>

            <span className="text-xs">
              Page {safeCurrentPage} of {totalPages}
            </span>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-slate-500">
              Loading verified documents...
            </div>
          </div>
        ) : displayedDocs.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white/80 px-6 py-12 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
            <FolderOpen className="h-12 w-12 text-slate-300" />

            <p className="mt-4 font-medium text-slate-600 dark:text-slate-300">
              No verified documents found
            </p>

            <p className="mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
              No verified documents are currently
              accessible under this category.
              Department-Specific documents are
              restricted by department access, while
              General Institution documents are
              accessible institution-wide.
            </p>
          </div>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              {paginatedDocs.map(doc => (
                <motion.div
                  key={doc.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col justify-between rounded-[28px] border border-slate-200/80 bg-white/70 p-5 shadow-sm transition hover:shadow-md dark:border-slate-700 dark:bg-slate-900/70"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="rounded-2xl bg-yellow-400/15 p-3 text-yellow-600 dark:text-yellow-300">
                        <FolderOpen className="h-6 w-6" />
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          doc.scope === 'Department-Specific'
                            ? 'bg-purple-100 text-purple-800 dark:bg-purple-400/15 dark:text-purple-300'
                            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300'
                        }`}
                      >
                        {doc.scope}
                      </span>
                    </div>

                    <h3 className="mt-4 break-words font-semibold text-slate-900 dark:text-white">
                      {doc.title}
                    </h3>

                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Target: {doc.department}
                      {' • '}
                      Format: {doc.fileType}
                      {' • '}
                      {doc.fileSize}
                    </p>

                    <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                      Updated: {doc.lastUpdated}
                    </p>

                    <div className="mt-3 rounded-2xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        Abstract:{' '}
                      </span>
                      {doc.summaryText}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-200/80 pt-3 dark:border-slate-700">
                    <span className="flex items-center gap-1 text-xs text-slate-500">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                      Verified Document
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyDocumentId !== null}
                        onClick={() =>
                          void viewDocument(doc)
                        }
                        className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        {busyDocumentId === doc.id
                          ? 'Loading...'
                          : 'View'}
                      </button>

                      <button
                        type="button"
                        disabled={busyDocumentId !== null}
                        onClick={() =>
                          void downloadDocument(doc)
                        }
                        className="flex items-center gap-1 rounded-xl bg-yellow-400 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-yellow-300 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex flex-col items-center justify-between gap-4 pt-2 sm:flex-row">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Showing{' '}
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {startIndex + 1}
                  </span>{' '}
                  to{' '}
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {Math.min(
                      endIndex,
                      displayedDocs.length
                    )}
                  </span>{' '}
                  of{' '}
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {displayedDocs.length}
                  </span>{' '}
                  verified documents
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      goToPage(safeCurrentPage - 1)
                    }
                    disabled={safeCurrentPage === 1}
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
                        aria-current={
                          safeCurrentPage === page
                            ? 'page'
                            : undefined
                        }
                        className={`h-10 min-w-10 rounded-xl px-3 text-sm font-semibold transition ${
                          safeCurrentPage === page
                            ? 'bg-yellow-400 text-slate-950 shadow-sm hover:bg-yellow-300'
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
                      goToPage(safeCurrentPage + 1)
                    }
                    disabled={
                      safeCurrentPage === totalPages
                    }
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
      </motion.div>
    </StaffLayout>
  )
}
