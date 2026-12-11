
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
  XCircle,
} from 'lucide-react'

import AdminLayout from '../../layouts/AdminLayout'
import AdminOCRMetadataReview from '../../components/admin/AdminOCRMetadataReview'
import type {
  InstitutionDocument,
  DocumentMetadata,
} from '../../supabase/documents'
import { supabase } from '../../supabase/config'
import { useAdminDocuments } from '../../hooks/useAdminDocuments'
import { useAuthContext } from '../../context/AuthContext'
import { getDisplayName } from '../../utils/fileNames'

const DOCUMENTS_PER_PAGE = 5

type MetadataRecord = Record<string, unknown>
type ReviewTab = 'documents' | 'requests'
type RequestStatus = 'pending' | 'approved' | 'rejected'
type RequestFilter = 'all' | RequestStatus

interface OCRCorrectionRequest {
  request_id: string
  document_id: string
  document_title: string
  document_department: string
  requested_by: string
  requester_name: string
  original_metadata: MetadataRecord
  proposed_metadata: MetadataRecord
  original_ocr_text: string
  proposed_ocr_text: string
  request_status: RequestStatus
  reviewed_by: string | null
  reviewed_at: string | null
  review_notes: string | null
  created_at: string
  updated_at: string
}

interface ComparisonField {
  key: string
  label: string
  original: string
  proposed: string
  changed: boolean
}

const COMPARISON_FIELDS = [
  ['date', 'Date'],
  ['referenceNumber', 'Reference Number'],
  ['to', 'To'],
  ['from', 'From'],
  ['subject', 'Subject'],
  ['author', 'Author (Prepared By)'],
  ['authorRole', 'Role / Position (Prepared By)'],
  ['notedBy', 'Noted By'],
  ['notedByRole', 'Role / Position (Noted By)'],
  ['category', 'Category'],
  ['suggestedAccessLevel', 'Suggested Access Level'],
  ['body', 'Text Body'],
] as const

function record(value: unknown): MetadataRecord {
  return value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value)
    ? (value as MetadataRecord)
    : {}
}

function stringValue(value: unknown): string {
  if (typeof value === 'string') return value.trim()

  if (
    typeof value === 'number' &&
    Number.isFinite(value)
  ) {
    return String(value)
  }

  if (Array.isArray(value)) {
    return value
      .map(stringValue)
      .filter(Boolean)
      .join(', ')
  }

  return ''
}

function firstValue(...values: unknown[]): string {
  for (const value of values) {
    const result = stringValue(value)
    if (result) return result
  }

  return ''
}

function savedMetadata(
  document: InstitutionDocument
): MetadataRecord {
  const root = record(document.metadata)

  return {
    ...record(root.savedMetadata),
    ...root,
  }
}

function extractedFields(
  metadata: MetadataRecord
): MetadataRecord {
  return {
    ...record(
      record(metadata.savedMetadata).extractedFields
    ),
    ...record(metadata.extractedFields),
  }
}

function buildSavedMetadata(
  document: InstitutionDocument
): DocumentMetadata {
  const metadata = savedMetadata(document)
  const fields = extractedFields(metadata)

  const date = firstValue(
    fields.date,
    fields.dateIssued,
    fields.publicationDate,
    fields.dates,
    metadata.date,
    metadata.dateIssued
  )

  const reference = firstValue(
    fields.referenceNumber,
    fields.memorandumNo,
    fields.communicationNo,
    fields.referenceNumbers,
    metadata.referenceNumber,
    metadata.memorandumNo
  )

  const to = firstValue(
    fields.to,
    fields.recipient,
    metadata.to,
    metadata.recipient
  )

  const from = firstValue(
    fields.from,
    metadata.from
  )

  const subject = firstValue(
    fields.subject,
    metadata.subject,
    fields.title,
    metadata.title
  )

  const body = firstValue(
    fields.body,
    metadata.body,
    document.extractedText
  )

  const author = firstValue(
    fields.author,
    fields.preparedBy,
    fields.prepared_by,
    metadata.author,
    metadata.preparedBy
  )

  const authorRole = firstValue(
    fields.authorRole,
    fields.preparedByRole,
    fields.rolePositionPreparedBy,
    fields.authorPosition,
    metadata.authorRole,
    metadata.preparedByRole
  )

  const notedBy = firstValue(
    fields.notedBy,
    fields.noted_by,
    metadata.notedBy
  )

  const notedByRole = firstValue(
    fields.notedByRole,
    fields.noted_by_role,
    fields.rolePositionNotedBy,
    fields.notedByPosition,
    metadata.notedByRole
  )

  const suggestedAccessLevel = firstValue(
    metadata.suggestedAccessLevel,
    metadata.suggested_access_level,
    metadata.accessLevel,
    metadata.access_level,
    fields.suggestedAccessLevel,
    fields.suggested_access_level,
    fields.accessLevel,
    fields.access_level
  )

  const documentType = firstValue(
    metadata.documentType,
    fields.documentType,
    'Memorandum'
  )

  const tags = Array.isArray(metadata.tags)
    ? metadata.tags.filter(
        (item): item is string =>
          typeof item === 'string'
      )
    : Array.isArray(fields.keywords)
      ? fields.keywords.filter(
          (item): item is string =>
            typeof item === 'string'
        )
      : []

  return {
    ...metadata,
    title: firstValue(
      metadata.title,
      subject,
      document.fileName
    ),
    description: stringValue(
      metadata.description
    ),
    category: firstValue(
      metadata.category,
      documentType
    ),
    tags,
    department: firstValue(
      metadata.department,
      document.departmentId
    ),
    sourceOffice: firstValue(
      metadata.sourceOffice,
      fields.sourceOffice
    ),
    documentType,
    referenceNumber: reference,
    dateIssued: date,
    author,
    recipient: to,
    subject,
    from,
    body,
    authorRole,
    notedBy,
    notedByRole,
    suggestedAccessLevel,
    extractedFields: {
      ...fields,
      date,
      dateIssued: date,
      publicationDate: date,
      referenceNumber: reference,
      memorandumNo: reference,
      to,
      recipient: to,
      from,
      subject,
      body,
      author,
      preparedBy: author,
      authorRole,
      preparedByRole: authorRole,
      notedBy,
      notedByRole,
      suggestedAccessLevel,
      suggested_access_level:
        suggestedAccessLevel,
      accessLevel:
        suggestedAccessLevel,
      access_level:
        suggestedAccessLevel,
    },
  } as DocumentMetadata
}

function isTrashedDocument(
  document: InstitutionDocument
): boolean {
  return (
    document.status === 'deleted' &&
    document.currentStage === 'in_trash'
  )
}

function displayDocumentStatus(
  document: InstitutionDocument
): string {
  return isTrashedDocument(document)
    ? 'In Trash'
    : document.status
}

function statusClasses(status: string): string {
  switch (status) {
    case 'Verified':
    case 'approved':
      return 'bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-300'

    case 'Pending Verification':
    case 'pending':
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300'

    case 'In Trash':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'

    case 'rejected':
      return 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300'

    default:
      return 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
  }
}

function formatDate(value: string | null): string {
  if (!value) return 'Not available'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Not available'
  }

  return new Intl.DateTimeFormat('en-PH', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date)
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message

  const value = record(error)

  return firstValue(
    value.message,
    value.details,
    value.hint,
    'An unexpected error occurred.'
  )
}

function normalizeAccessLevel(value: unknown): string {
  const normalized = stringValue(value)
    .toLowerCase()
    .replace(/[_-]/g, ' ')
    .trim()

  if (
    normalized === 'public' ||
    normalized === 'general institution'
  ) {
    return 'General Institution'
  }

  if (
    normalized === 'department' ||
    normalized === 'department specific'
  ) {
    return 'Department-Specific'
  }

  return stringValue(value)
}

function getComparisonValue(
  metadata: MetadataRecord,
  key: string
): string {
  const fields = extractedFields(metadata)

  switch (key) {
    case 'date':
      return firstValue(
        fields.date,
        fields.dateIssued,
        metadata.date,
        metadata.dateIssued
      )

    case 'referenceNumber':
      return firstValue(
        fields.referenceNumber,
        fields.memorandumNo,
        metadata.referenceNumber,
        metadata.memorandumNo
      )

    case 'to':
      return firstValue(
        fields.to,
        fields.recipient,
        metadata.to,
        metadata.recipient
      )

    case 'from':
      return firstValue(
        fields.from,
        metadata.from
      )

    case 'subject':
      return firstValue(
        fields.subject,
        metadata.subject,
        fields.title,
        metadata.title
      )

    case 'author':
      return firstValue(
        fields.author,
        fields.preparedBy,
        metadata.author,
        metadata.preparedBy
      )

    case 'authorRole':
      return firstValue(
        fields.authorRole,
        fields.preparedByRole,
        metadata.authorRole,
        metadata.preparedByRole
      )

    case 'notedBy':
      return firstValue(
        fields.notedBy,
        metadata.notedBy
      )

    case 'notedByRole':
      return firstValue(
        fields.notedByRole,
        metadata.notedByRole
      )

    case 'suggestedAccessLevel':
      return normalizeAccessLevel(
        firstValue(
          metadata.suggestedAccessLevel,
          metadata.suggested_access_level,
          metadata.accessLevel,
          fields.suggestedAccessLevel,
          fields.suggested_access_level
        )
      )

    case 'category':
      return firstValue(
        metadata.category,
        fields.category
      )

    case 'body':
      return firstValue(
        fields.body,
        metadata.body
      )

    default:
      return firstValue(
        fields[key],
        metadata[key]
      )
  }
}

function buildComparison(
  request: OCRCorrectionRequest
): ComparisonField[] {
  return COMPARISON_FIELDS.map(([key, label]) => {
    const original = getComparisonValue(
      record(request.original_metadata),
      key
    )

    const proposed = getComparisonValue(
      record(request.proposed_metadata),
      key
    )

    return {
      key,
      label,
      original,
      proposed,
      changed: original !== proposed,
    }
  })
}

function ComparisonValue({
  value,
  changed = false,
}: {
  value: string
  changed?: boolean
}) {
  return (
    <div
      className={`min-h-12 whitespace-pre-wrap break-words rounded-xl border p-3 text-sm leading-6 ${
        changed
          ? 'border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-800 dark:bg-blue-950/30 dark:text-blue-200'
          : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200'
      }`}
    >
      {value || (
        <span className="italic text-slate-400">
          Empty
        </span>
      )}
    </div>
  )
}

export default function OCRCenter() {
  const {
    docs: adminDocuments,
    loading,
    error: loadError,
    refresh,
  } = useAdminDocuments()

  const { userProfile } = useAuthContext()
  const [searchParams, setSearchParams] =
    useSearchParams()

  const userId = userProfile?.uid ?? ''
  const userName = userProfile?.fullName ?? ''

  const requestedDocumentId =
  searchParams.get('documentId')?.trim() ?? ''

  const requestedTab =
    searchParams.get('tab')?.trim().toLowerCase() ?? ''

  const isCorrectionRequestNavigation =
    requestedTab === 'correction-requests'

  const [activeTab, setActiveTab] =
    useState<ReviewTab>('documents')

  const [selectedDocumentId, setSelectedDocumentId] =
    useState<string | null>(null)

  const [refreshing, setRefreshing] =
    useState(false)

  const [localError, setLocalError] =
    useState<string | null>(null)

  const [searchTerm, setSearchTerm] =
    useState('')

  const [currentPage, setCurrentPage] =
    useState(1)

  const [requests, setRequests] =
    useState<OCRCorrectionRequest[]>([])

  const [requestsLoading, setRequestsLoading] =
    useState(false)

  const [requestsError, setRequestsError] =
    useState<string | null>(null)

  const [requestFilter, setRequestFilter] =
    useState<RequestFilter>('pending')

  const [requestSearch, setRequestSearch] =
    useState('')

  const [selectedRequestId, setSelectedRequestId] =
    useState<string | null>(null)

  const [reviewNotes, setReviewNotes] =
    useState('')

  const [reviewing, setReviewing] =
    useState(false)
  
  const [confirmDecision, setConfirmDecision] =
  useState<'approved' | 'rejected' | null>(null)

  const [showRejectWarning, setShowRejectWarning] = useState(false)

  const [reviewSuccess, setReviewSuccess] =
    useState<string | null>(null)

  const [reviewError, setReviewError] =
    useState<string | null>(null)

  const pendingCorrectionDocumentIds = useMemo(
  () =>
    new Set(
      requests
        .filter(
          request => request.request_status === 'pending'
        )
        .map(request => request.document_id)
    ),
  [requests]
)

const documents = useMemo(
  () =>
    adminDocuments.filter(document => {
      // A document with a pending OCR correction request
      // belongs exclusively in the Correction Requests tab.
      if (pendingCorrectionDocumentIds.has(document.id)) {
        return false
      }

      // Keep the existing Documents tab limited to
      // Verified documents and documents in Trash.
      return (
        document.status === 'Verified' ||
        isTrashedDocument(document)
      )
    }),
  [adminDocuments, pendingCorrectionDocumentIds]
)

  const selectedDocument = useMemo(
    () =>
      documents.find(
        document =>
          document.id === selectedDocumentId
      ) ?? null,
    [documents, selectedDocumentId]
  )

  const selectedIsTrashed =
    selectedDocument !== null &&
    isTrashedDocument(selectedDocument)

  const filteredDocuments = useMemo(() => {
    const search = searchTerm.trim().toLowerCase()

    if (!search) return documents

    return documents.filter(document =>
      document.fileName
        .toLowerCase()
        .includes(search)
    )
  }, [documents, searchTerm])

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredDocuments.length /
        DOCUMENTS_PER_PAGE
    )
  )

  const safeCurrentPage = Math.max(
    1,
    Math.min(currentPage, totalPages)
  )

  const paginatedDocuments = useMemo(() => {
    const start =
      (safeCurrentPage - 1) *
      DOCUMENTS_PER_PAGE

    return filteredDocuments.slice(
      start,
      start + DOCUMENTS_PER_PAGE
    )
  }, [filteredDocuments, safeCurrentPage])

  const pageNumbers = useMemo(() => {
    const start = Math.max(
      1,
      safeCurrentPage - 2
    )

    const end = Math.min(
      totalPages,
      safeCurrentPage + 2
    )

    return Array.from(
      { length: end - start + 1 },
      (_, index) => start + index
    )
  }, [safeCurrentPage, totalPages])

  const loadRequests = useCallback(async () => {
    if (!userId) {
      setRequests([])
      return
    }

    setRequestsLoading(true)
    setRequestsError(null)

    try {
      const { data, error } = await supabase.rpc(
        'get_admin_ocr_correction_requests'
      )

      if (error) throw error

      const results = (
        Array.isArray(data) ? data : []
      ) as OCRCorrectionRequest[]

      setRequests(results)

      setSelectedRequestId(currentId => {
        if (
          currentId &&
          results.some(
            request =>
              request.request_id === currentId
          )
        ) {
          return currentId
        }

        return (
          results.find(
            request =>
              request.request_status === 'pending'
          )?.request_id ??
          results[0]?.request_id ??
          null
        )
      })
    } catch (error) {
      console.error(
        '[OCRCenter] Failed to load correction requests:',
        error
      )

      setRequestsError(getErrorMessage(error))
    } finally {
      setRequestsLoading(false)
    }
  }, [userId])

  useEffect(() => {
    void loadRequests()
  }, [loadRequests])

  useEffect(() => {
    if (isCorrectionRequestNavigation) {
      setActiveTab('requests')
      setLocalError(null)
      return
    }

    if (!requestedDocumentId || loading) return

    const index = documents.findIndex(
      document => document.id === requestedDocumentId
    )

    if (index === -1) {
      setLocalError(
        'The requested document could not be found in your OCR Review documents.'
      )
      return
    }

    setLocalError(null)
    setSearchTerm('')
    setActiveTab('documents')
    setSelectedDocumentId(requestedDocumentId)
    setCurrentPage(Math.floor(index / DOCUMENTS_PER_PAGE) + 1)
  }, [requestedDocumentId, isCorrectionRequestNavigation, documents, loading])

  useEffect(() => {
    if (!isCorrectionRequestNavigation) return

    setActiveTab('requests')
    if (!requestedDocumentId || requestsLoading) return

    const matchingRequests = requests
      .filter(request => request.document_id === requestedDocumentId)
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() -
          new Date(a.created_at).getTime()
      )

    if (matchingRequests.length === 0) {
      setRequestsError(
        'No OCR correction request was found for this notification.'
      )
      return
    }

    const matchingRequest =
      matchingRequests.find(request => request.request_status === 'pending') ??
      matchingRequests[0]

    setRequestFilter(matchingRequest.request_status)
    setRequestSearch('')
    setSelectedRequestId(matchingRequest.request_id)
    setRequestsError(null)
    setReviewNotes('')
    setReviewError(null)
    setReviewSuccess(null)
  }, [isCorrectionRequestNavigation, requestedDocumentId, requests, requestsLoading])

  useEffect(() => {
    setSelectedDocumentId(currentId =>
      currentId &&
      documents.some(
        document =>
          document.id === currentId
      )
        ? currentId
        : documents[0]?.id ?? null
    )
  }, [documents])

  const handleRefresh = async () => {
    setRefreshing(true)
    setLocalError(null)
    setReviewError(null)

    try {
      await Promise.all([
        refresh(),
        loadRequests(),
      ])
    } catch (error) {
      console.error(
        '[OCRCenter] Refresh failed:',
        error
      )

      setLocalError(getErrorMessage(error))
    } finally {
      setRefreshing(false)
    }
  }

  const handleSelectDocument = (
    documentId: string
  ) => {
    setSelectedDocumentId(documentId)
    setLocalError(null)

    const nextParams = new URLSearchParams(
      searchParams
    )

    nextParams.delete('tab')

    nextParams.set(
      'documentId',
      documentId
    )

    setSearchParams(nextParams)
  }

  const handleSearchChange = (
    value: string
  ) => {
    setSearchTerm(value)
    setCurrentPage(1)
  }

  const verifiedCount = documents.filter(
    document =>
      document.status === 'Verified'
  ).length

  const trashCount = documents.filter(
    isTrashedDocument
  ).length

  const pendingCount = requests.filter(
    request =>
      request.request_status === 'pending'
  ).length

  const approvedCount = requests.filter(
    request =>
      request.request_status === 'approved'
  ).length

  const rejectedCount = requests.filter(
    request =>
      request.request_status === 'rejected'
  ).length

  const filteredRequests = useMemo(() => {
    const search = requestSearch
      .trim()
      .toLowerCase()

    return requests.filter(request => {
      if (
        requestFilter !== 'all' &&
        request.request_status !== requestFilter
      ) {
        return false
      }

      if (!search) return true

      return [
        request.document_title,
        request.requester_name,
        request.document_department,
      ].some(value =>
        (value ?? '')
          .toLowerCase()
          .includes(search)
      )
    })
  }, [
    requests,
    requestFilter,
    requestSearch,
  ])

  const selectedRequest = useMemo(
    () =>
      filteredRequests.find(
        request =>
          request.request_id === selectedRequestId
      ) ??
      filteredRequests[0] ??
      null,
    [filteredRequests, selectedRequestId]
  )

  const comparison = useMemo(
    () =>
      selectedRequest
        ? buildComparison(selectedRequest)
        : [],
    [selectedRequest]
  )

  const changedFields = comparison.filter(
    field => field.changed
  )

  const rawTextChanged =
    selectedRequest !== null &&
    selectedRequest.original_ocr_text !==
      selectedRequest.proposed_ocr_text

  const handleReviewRequest = async (
    decision: 'approved' | 'rejected'
  ) => {
    if (
      !selectedRequest ||
      selectedRequest.request_status !==
        'pending' ||
      reviewing
    ) {
      return
    }

    if (
      decision === 'rejected' &&
      !reviewNotes.trim()
    ) {
      setReviewError(null)
      setConfirmDecision(null)
      setShowRejectWarning(true)
      return
    }

    setReviewing(true)
    setReviewError(null)
    setReviewSuccess(null)

    try {
      const { error } = await supabase.rpc(
        'review_ocr_correction',
        {
          p_request_id:
            selectedRequest.request_id,
          p_decision: decision,
          p_review_notes:
            reviewNotes.trim() || null,
        }
      )

      if (error) throw error

      setReviewSuccess(
        decision === 'approved'
          ? 'OCR correction request approved. The approved corrections have been applied to the document.'
          : 'OCR correction request rejected. The original document was not changed.'
      )

      setReviewNotes('')
      setConfirmDecision(null)

      await Promise.all([
        loadRequests(),
        refresh(),
      ])
    } catch (error) {
      console.error(
        '[OCRCenter] Review failed:',
        error
      )

      setReviewError(getErrorMessage(error))
    } finally {
      setReviewing(false)
    }
  }

  return (
    <AdminLayout>
      <div className="space-y-6 p-4 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              OCR Document Review
            </h1>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Review Verified documents, view Trash,
              and manage Staff OCR correction requests.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              void handleRefresh()
            }
            disabled={
              loading ||
              refreshing ||
              reviewing
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            {refreshing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}

            {refreshing
              ? 'Refreshing...'
              : 'Refresh'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: 'OCR Review Documents',
              value: documents.length,
              icon: FileText,
              color: 'text-blue-600',
            },
            {
              label: 'Verified',
              value: verifiedCount,
              icon: CheckCircle2,
              color: 'text-green-600',
            },
            {
              label: 'In Trash',
              value: trashCount,
              icon: ShieldAlert,
              color: 'text-amber-600',
            },
            {
              label: 'Pending OCR Corrections',
              value: pendingCount,
              icon: Clock,
              color: 'text-orange-600',
            },
          ].map(item => {
            const Icon = item.icon

            return (
              <div
                key={item.label}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <div className="flex items-center gap-3">
                  <div className={`rounded-xl bg-slate-100 p-3 dark:bg-slate-800 ${item.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>

                  <div>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {item.label}
                    </p>

                    <p className="text-2xl font-bold text-slate-900 dark:text-white">
                      {item.value}
                    </p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-700">
          <button
            type="button"
            onClick={() => {
              setActiveTab('documents')
              if (isCorrectionRequestNavigation) {
                const nextParams = new URLSearchParams(searchParams)
                nextParams.delete('tab')
                nextParams.delete('documentId')
                setSearchParams(nextParams)
              }
            }}
            className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              activeTab === 'documents'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            Documents
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('requests')
              if (requestedDocumentId || requestedTab) {
                const nextParams = new URLSearchParams(searchParams)
                nextParams.delete('tab')
                nextParams.delete('documentId')
                setSearchParams(nextParams)
              }
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              activeTab === 'requests'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            Correction Requests

            {pendingCount > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  activeTab === 'requests'
                    ? 'bg-white/20 text-white'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {pendingCount}
              </span>
            )}
          </button>
        </div>

        {activeTab === 'documents' && (
          <>
            {loading && (
              <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-10 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                Loading OCR documents...
              </div>
            )}

            {(localError || loadError) && (
              <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <p>
                  {localError || loadError}
                </p>
              </div>
            )}

            {!loading && (
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
                <section className="min-w-0 self-start overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
                  <div className="border-b border-slate-200 p-5 dark:border-slate-700">
                    <h2 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                      <FileText className="h-5 w-5 text-blue-600" />
                      Documents
                    </h2>

                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Verified documents and documents in Trash
                    </p>

                    <div className="relative mt-4">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                      <input
                        type="search"
                        value={searchTerm}
                        onChange={event =>
                          handleSearchChange(
                            event.target.value
                          )
                        }
                        placeholder="Search documents..."
                        className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                  </div>

                  {filteredDocuments.length === 0 ? (
                    <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
                      <FileText className="h-10 w-10 text-slate-300" />

                      <h3 className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
                        No documents found
                      </h3>

                      <p className="mt-1 text-xs text-slate-500">
                        {searchTerm
                          ? 'Try a different document name.'
                          : 'There are no Verified or Trash documents available.'}
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="max-h-[650px] space-y-2 overflow-y-auto p-3">
                        {paginatedDocuments.map(document => {
                          const selected =
                            selectedDocumentId === document.id

                          const status =
                            displayDocumentStatus(document)

                          const inTrash =
                            isTrashedDocument(document)

                          return (
                            <button
                              key={document.id}
                              type="button"
                              onClick={() =>
                                handleSelectDocument(
                                  document.id
                                )
                              }
                              className={`w-full rounded-xl border p-4 text-left transition ${
                                selected
                                  ? 'border-blue-300 bg-blue-50 shadow-sm dark:border-blue-700 dark:bg-blue-950/30'
                                  : 'border-slate-200 bg-white hover:border-blue-200 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800'
                              }`}
                            >
                              <div className="flex items-start gap-3">
                                <div className={`shrink-0 rounded-lg p-2 ${
                                  inTrash
                                    ? 'bg-amber-100 text-amber-600'
                                    : 'bg-blue-100 text-blue-600'
                                }`}>
                                  {inTrash ? (
                                    <ShieldAlert className="h-5 w-5" />
                                  ) : (
                                    <FileText className="h-5 w-5" />
                                  )}
                                </div>

                                <div className="min-w-0 flex-1">
                                  <p className="break-words text-sm font-semibold text-slate-900 dark:text-white">
                                    {getDisplayName(document)}
                                  </p>

                                  <div className="mt-2 flex flex-wrap items-center gap-2">
                                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClasses(status)}`}>
                                      {status}
                                    </span>

                                    {inTrash && (
                                      <span className="text-xs text-amber-700 dark:text-amber-300">
                                        Read-only
                                      </span>
                                    )}
                                  </div>

                                  <p className="mt-2 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                                    <Clock className="h-3.5 w-3.5 shrink-0" />
                                    {formatDate(
                                      document.uploadedAt
                                    )}
                                  </p>
                                </div>
                              </div>
                            </button>
                          )
                        })}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 dark:border-slate-700">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Page {safeCurrentPage} of {totalPages}
                        </p>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setCurrentPage(page =>
                                Math.max(1, page - 1)
                              )
                            }
                            disabled={safeCurrentPage === 1}
                            aria-label="Previous page"
                            className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40 dark:border-slate-700"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </button>

                          {pageNumbers.map(page => (
                            <button
                              key={page}
                              type="button"
                              onClick={() =>
                                setCurrentPage(page)
                              }
                              className={`min-w-8 rounded-lg px-2 py-1.5 text-xs font-semibold ${
                                safeCurrentPage === page
                                  ? 'bg-blue-600 text-white'
                                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                              }`}
                            >
                              {page}
                            </button>
                          ))}

                          <button
                            type="button"
                            onClick={() =>
                              setCurrentPage(page =>
                                Math.min(
                                  totalPages,
                                  page + 1
                                )
                              )
                            }
                            disabled={
                              safeCurrentPage === totalPages
                            }
                            aria-label="Next page"
                            className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40 dark:border-slate-700"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </section>

                <section className="min-w-0">
                  {!selectedDocument ? (
                    <div className="flex min-h-[400px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900">
                      <FileText className="h-12 w-12 text-slate-300" />

                      <h2 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
                        No Document Selected
                      </h2>

                      <p className="mt-2 text-sm text-slate-500">
                        Select a document to review its OCR information.
                      </p>
                    </div>
                  ) : (
                    <AdminOCRMetadataReview
                      key={selectedDocument.id}
                      documentId={selectedDocument.id}
                      fileName={getDisplayName(selectedDocument)}
                      metadata={buildSavedMetadata(
                        selectedDocument
                      )}
                      ocrText={
                        selectedDocument.extractedText ?? ''
                      }
                      ocrConfidence={
                        selectedDocument.ocrConfidence
                      }
                      userId={userId}
                      userName={userName}
                      readOnly={selectedIsTrashed}
                      onSaved={() =>
                        void handleRefresh()
                      }
                    />
                  )}
                </section>
              </div>
            )}
          </>
        )}

        {activeTab === 'requests' && (
          <div className="space-y-5">
            {requestsError && (
              <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                <AlertCircle className="h-5 w-5 shrink-0" />

                <div>
                  <p className="font-semibold">
                    Unable to load correction requests
                  </p>

                  <p className="mt-1">
                    {requestsError}
                  </p>
                </div>
              </div>
            )}

            {reviewError && (
              <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <p>{reviewError}</p>
              </div>
            )}

            {reviewSuccess && (
              <div className="flex items-start gap-3 rounded-2xl border border-yellow-300 bg-yellow-50 p-4 text-sm text-yellow-800 dark:border-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-300">
                <AlertCircle className="h-5 w-5 shrink-0 text-yellow-600 dark:text-yellow-400" />
                <p>{reviewSuccess}</p>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                {
                  label: 'Pending Requests',
                  value: pendingCount,
                },
                {
                  label: 'Approved Requests',
                  value: approvedCount,
                },
                {
                  label: 'Rejected Requests',
                  value: rejectedCount,
                },
              ].map(item => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {item.label}
                  </p>

                  <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
              <section className="min-w-0 self-start overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
                <div className="space-y-4 border-b border-slate-200 p-5 dark:border-slate-700">
                  <div>
                    <h2 className="font-semibold text-slate-900 dark:text-white">
                      Staff Correction Requests
                    </h2>

                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Requests for your department's documents
                    </p>
                  </div>

                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                    <input
                      type="search"
                      value={requestSearch}
                      onChange={event =>
                        setRequestSearch(
                          event.target.value
                        )
                      }
                      placeholder="Search requests..."
                      className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                    />
                  </div>

                  <select
                    value={requestFilter}
                    onChange={event =>
                      setRequestFilter(
                        event.target.value as RequestFilter
                      )
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="pending">
                      Pending
                    </option>
                    <option value="approved">
                      Approved
                    </option>
                    <option value="rejected">
                      Rejected
                    </option>
                    <option value="all">
                      All Requests
                    </option>
                  </select>
                </div>

                {requestsLoading ? (
                  <div className="flex items-center justify-center gap-2 p-10 text-sm text-slate-500">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Loading requests...
                  </div>
                ) : filteredRequests.length === 0 ? (
                  <div className="p-10 text-center">
                    <FileText className="mx-auto h-10 w-10 text-slate-300" />

                    <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
                      No correction requests found
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Requests will appear here when Staff submit OCR corrections.
                    </p>
                  </div>
                ) : (
                  <div className="max-h-[700px] space-y-2 overflow-y-auto p-3">
                    {filteredRequests.map(request => {
                      const selected =
                        selectedRequest?.request_id ===
                        request.request_id

                      return (
                        <button
                          key={request.request_id}
                          type="button"
                          onClick={() => {
                            setSelectedRequestId(
                              request.request_id
                            )
                            setReviewNotes('')
                            setReviewError(null)
                            setReviewSuccess(null)
                          }}
                          className={`w-full rounded-xl border p-4 text-left transition ${
                            selected
                              ? 'border-blue-300 bg-blue-50 dark:border-blue-700 dark:bg-blue-950/30'
                              : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800'
                          }`}
                        >
                          <p className="break-words text-sm font-semibold text-slate-900 dark:text-white">
                            {request.document_title}
                          </p>

                          <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                            Requested by: {request.requester_name}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {formatDate(request.created_at)}
                          </p>

                          <span className={`mt-3 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusClasses(request.request_status)}`}>
                            {request.request_status}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </section>

              <section className="min-w-0">
                {!selectedRequest ? (
                  <div className="flex min-h-[400px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
                    <FileText className="h-12 w-12 text-slate-300" />

                    <h2 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
                      No Request Selected
                    </h2>

                    <p className="mt-2 text-sm text-slate-500">
                      Select a correction request to compare its original and proposed information.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h2 className="break-words text-lg font-semibold text-slate-900 dark:text-white">
                            {selectedRequest.document_title}
                          </h2>

                          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            Staff OCR Correction Request
                          </p>
                        </div>

                        <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusClasses(selectedRequest.request_status)}`}>
                          {selectedRequest.request_status}
                        </span>
                      </div>

                      <div className="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                        <div>
                          <p className="text-xs text-slate-500">
                            Requested By
                          </p>

                          <p className="mt-1 font-medium text-slate-900 dark:text-white">
                            {selectedRequest.requester_name}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-slate-500">
                            Department
                          </p>

                          <p className="mt-1 font-medium text-slate-900 dark:text-white">
                            {selectedRequest.document_department}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-slate-500">
                            Submitted
                          </p>

                          <p className="mt-1 text-slate-700 dark:text-slate-200">
                            {formatDate(selectedRequest.created_at)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-slate-500">
                            Reviewed
                          </p>

                          <p className="mt-1 text-slate-700 dark:text-slate-200">
                            {formatDate(selectedRequest.reviewed_at)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h3 className="font-semibold text-slate-900 dark:text-white">
                          OCR Metadata Comparison
                        </h3>

                        <span className="text-xs text-slate-500">
                          {changedFields.length} changed fields
                        </span>
                      </div>

                      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                        Blue highlighting indicates a proposed value that differs from the original request snapshot.
                      </p>

                      <div className="mt-5 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        <span>Original</span>

                        <span className="flex items-center gap-1">
                          <ArrowRight className="h-3.5 w-3.5" />
                          Proposed Correction
                        </span>
                      </div>

                      <div className="mt-4 space-y-5">
                        {comparison.map(field => (
                          <div key={field.key}>
                            <div className="mb-2 flex flex-wrap items-center gap-2">
                              <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                                {field.label}
                              </h4>

                              {field.changed && (
                                <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                                  Changed
                                </span>
                              )}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <ComparisonValue
                                value={field.original}
                              />

                              <ComparisonValue
                                value={field.proposed}
                                changed={field.changed}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h3 className="font-semibold text-slate-900 dark:text-white">
                          Raw OCR Text Comparison
                        </h3>

                        {rawTextChanged && (
                          <span className="rounded-full bg-blue-100 px-2 py-1 text-xs font-semibold text-blue-700">
                            Text Changed
                          </span>
                        )}
                      </div>

                      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
                        <div className="min-w-0">
                          <h4 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                            Original OCR Text
                          </h4>

                          <div className="max-h-[400px] min-h-40 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
                            {selectedRequest.original_ocr_text ||
                              'No OCR text'}
                          </div>
                        </div>

                        <div className="min-w-0">
                          <h4 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                            Proposed OCR Text
                          </h4>

                          <div className={`max-h-[400px] min-h-40 overflow-auto whitespace-pre-wrap break-words rounded-xl border p-4 text-sm leading-6 ${
                            rawTextChanged
                              ? 'border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-800 dark:bg-blue-950/30 dark:text-blue-200'
                              : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200'
                          }`}>
                            {selectedRequest.proposed_ocr_text ||
                              'No OCR text'}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
                      <h3 className="font-semibold text-slate-900 dark:text-white">
                        Admin Decision
                      </h3>

                      {selectedRequest.request_status === 'pending' ? (
                        <>
                          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                            Approving applies the proposed OCR corrections. Rejecting keeps the original document unchanged.
                          </p>

                          <label
                            htmlFor="ocr-review-notes"
                            className="mt-5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                          >
                            Review Notes
                          </label>

                          <textarea
                            id="ocr-review-notes"
                            value={reviewNotes}
                            onChange={event =>
                              setReviewNotes(
                                event.target.value
                              )
                            }
                            disabled={reviewing}
                            rows={4}
                            placeholder="Enter review notes. A reason is required when rejecting a request."
                            className="mt-2 w-full resize-y rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                          />

                          <div className="mt-4 flex flex-wrap justify-end gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                setReviewError(null)
                                if (!reviewNotes.trim()) {
                                  setShowRejectWarning(true)
                                  return
                                }
                                setConfirmDecision('rejected')
                              }}
                              disabled={reviewing}
                              className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
                            >
                              {reviewing ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <XCircle className="h-4 w-4" />
                              )}
                              Reject
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setReviewError(null)
                                setConfirmDecision('approved')
                              }}
                              disabled={reviewing}
                              className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                            >
                              {reviewing ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <CheckCircle2 className="h-4 w-4" />
                              )}
                              Approve Corrections
                            </button>
                          </div>
                        </>
                      ) : (
                        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-700 dark:bg-slate-800/60">
                          <p className="font-semibold capitalize text-slate-900 dark:text-white">
                            Request {selectedRequest.request_status}
                          </p>

                          <p className="mt-2 text-slate-600 dark:text-slate-300">
                            {selectedRequest.review_notes ||
                              'No review notes provided.'}
                          </p>

                          <p className="mt-3 text-xs text-slate-500">
                            Reviewed: {formatDate(selectedRequest.reviewed_at)}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </div>

      {confirmDecision && selectedRequest && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onMouseDown={event => {
            if (event.target === event.currentTarget && !reviewing) {
              setConfirmDecision(null)
            }
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="ocr-confirm-title"
            aria-describedby="ocr-confirm-description"
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="p-6">
              <div
                className={`mb-5 flex h-14 w-14 items-center justify-center rounded-2xl ${
                  confirmDecision === 'approved'
                    ? 'bg-green-100 text-green-600 dark:bg-green-950/50 dark:text-green-400'
                    : 'bg-red-100 text-red-600 dark:bg-red-950/50 dark:text-red-400'
                }`}
              >
                {confirmDecision === 'approved' ? (
                  <CheckCircle2 className="h-7 w-7" />
                ) : (
                  <XCircle className="h-7 w-7" />
                )}
              </div>

              <h2
                id="ocr-confirm-title"
                className="text-xl font-bold text-slate-900 dark:text-white"
              >
                {confirmDecision === 'approved'
                  ? 'Approve OCR Corrections?'
                  : 'Reject OCR Corrections?'}
              </h2>

              <p
                id="ocr-confirm-description"
                className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300"
              >
                {confirmDecision === 'approved'
                  ? 'Are you sure you want to approve the proposed OCR corrections? Approved changes will be applied to the Verified document.'
                  : 'Are you sure you want to reject these OCR corrections? The original document will remain unchanged.'}
              </p>

              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Document
                </p>
                <p className="mt-2 break-words text-sm font-semibold text-slate-900 dark:text-white">
                  {selectedRequest.document_title}
                </p>
                <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                  Requested by: {selectedRequest.requester_name}
                </p>
              </div>

              {confirmDecision === 'rejected' && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/20">
                  <p className="text-xs font-semibold text-red-700 dark:text-red-300">
                    Rejection Reason
                  </p>
                  <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-700 dark:text-slate-200">
                    {reviewNotes.trim()}
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-700 dark:bg-slate-800/40">
              <button
                type="button"
                onClick={() => setConfirmDecision(null)}
                disabled={reviewing}
                className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => void handleReviewRequest(confirmDecision)}
                disabled={reviewing}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  confirmDecision === 'approved'
                    ? 'bg-green-600 hover:bg-green-700'
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                {reviewing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : confirmDecision === 'approved' ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )}
                {reviewing
                  ? 'Processing...'
                  : confirmDecision === 'approved'
                    ? 'Confirm Approval'
                    : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showRejectWarning && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="presentation"
          onMouseDown={event => {
            if (event.target === event.currentTarget) {
              setShowRejectWarning(false)
            }
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="reject-warning-title"
            aria-describedby="reject-warning-description"
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400">
              <AlertCircle className="h-7 w-7" />
            </div>

            <h2
              id="reject-warning-title"
              className="text-xl font-bold text-slate-900 dark:text-white"
            >
              Rejection Reason Required
            </h2>

            <p
              id="reject-warning-description"
              className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300"
            >
              Please provide a reason in the Review Notes field before
              rejecting this OCR correction request.
            </p>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setShowRejectWarning(false)}
                className="rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                OK, Understood
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}
