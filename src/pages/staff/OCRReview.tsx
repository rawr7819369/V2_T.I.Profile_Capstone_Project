
import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  Loader2,
  RefreshCw,
  Search,
  X,
} from 'lucide-react'

import StaffLayout from '../../layouts/StaffLayout'
import StaffOCRMetadataReview from '../../components/staff/StaffOCRMetadataReview'
import {
  getUserDocuments,
  subscribeToUserDocuments,
  type InstitutionDocument,
  type DocumentMetadata,
} from '../../supabase/documents'
import { useAuthContext } from '../../context/AuthContext'

const DOCUMENTS_PER_PAGE = 10

type MetadataRecord = Record<string, unknown>

interface CorrectionInfo {
  reason: string
  adminName: string
  rejectedAt: string
}

function record(value: unknown): MetadataRecord {
  return value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value)
    ? (value as MetadataRecord)
    : {}
}

function stringValue(value: unknown): string {
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number') return String(value)

  if (Array.isArray(value)) {
    return value.map(stringValue).filter(Boolean).join(', ')
  }

  return ''
}

function firstValue(...values: unknown[]): unknown {
  return values.find(value => {
    if (value === null || value === undefined) return false

    if (typeof value === 'string') {
      return value.trim().length > 0
    }

    if (Array.isArray(value)) {
      return value.length > 0
    }

    return true
  })
}

function normalizeDepartment(
  value: string | null | undefined
): string {
  return (value ?? '')
    .split('(')[0]
    .trim()
    .toLowerCase()
}

function savedMetadata(
  document: InstitutionDocument
): MetadataRecord {
  const root = record(document.metadata)
  const nested = record(root.savedMetadata)

  return Object.keys(nested).length ? nested : root
}

function extractedFields(
  metadata: MetadataRecord
): MetadataRecord {
  const direct = record(metadata.extractedFields)

  if (Object.keys(direct).length) return direct

  return record(record(metadata.savedMetadata).extractedFields)
}

function hasSavedMetadata(
  document: InstitutionDocument
): boolean {
  const metadata = savedMetadata(document)
  const fields = extractedFields(metadata)

  return Boolean(
    Object.keys(fields).length ||
      metadata.title ||
      metadata.subject ||
      metadata.sender ||
      metadata.author ||
      metadata.sourceOffice ||
      metadata.referenceNumber ||
      metadata.memorandumNo ||
      metadata.dateIssued ||
      metadata.date ||
      metadata.recipient ||
      metadata.to ||
      metadata.from ||
      metadata.body ||
      metadata.documentType ||
      metadata.suggestedAccessLevel ||
      metadata.accessLevel ||
      (Array.isArray(metadata.tags) && metadata.tags.length)
  )
}

function isOCRDocument(
  document: InstitutionDocument
): boolean {
  return Boolean(
    document.status === 'Returned for Correction' ||
      document.ocrProcessed ||
      hasSavedMetadata(document) ||
      document.extractedText
  )
}

function isDocumentInTrash(
  document: InstitutionDocument
): boolean {
  const documentRecord =
    document as unknown as MetadataRecord

  return (
    document.status === 'deleted' ||
    documentRecord.inTrash === true ||
    documentRecord.in_trash === true
  )
}

function displayDocumentStatus(
  document: InstitutionDocument
): string {
  return isDocumentInTrash(document)
    ? 'In Trash'
    : document.status
}

function buildSavedMetadata(
  document: InstitutionDocument
): DocumentMetadata {
  const metadata = savedMetadata(document)
  const fields = extractedFields(metadata)

  const date = stringValue(
    firstValue(
      fields.date,
      fields.dateIssued,
      fields.publicationDate,
      fields.dates,
      metadata.date,
      metadata.dateIssued
    )
  )

  const memorandumNo = stringValue(
    firstValue(
      fields.memorandumNo,
      fields.referenceNumber,
      fields.referenceNumbers,
      metadata.memorandumNo,
      metadata.referenceNumber
    )
  )

  const to = stringValue(
    firstValue(
      fields.to,
      fields.recipient,
      metadata.to,
      metadata.recipient
    )
  )

  const from = stringValue(
    firstValue(fields.from, metadata.from)
  )

  const subject = stringValue(
    firstValue(
      fields.subject,
      metadata.subject,
      fields.title,
      metadata.title
    )
  )

  const body = stringValue(
    firstValue(
      fields.body,
      metadata.body,
      document.extractedText
    )
  )

  const author = stringValue(
    firstValue(fields.author, metadata.author)
  )

  const authorRole = stringValue(
    firstValue(
      fields.authorRole,
      fields.preparedByRole,
      fields.authorPosition,
      metadata.authorRole,
      metadata.preparedByRole
    )
  )

  const notedBy = stringValue(
    firstValue(
      fields.notedBy,
      fields.noted_by,
      metadata.notedBy
    )
  )

  const notedByRole = stringValue(
    firstValue(
      fields.notedByRole,
      fields.noted_by_role,
      fields.notedByPosition,
      metadata.notedByRole
    )
  )

  const suggestedAccessLevel = stringValue(
    firstValue(
      metadata.suggestedAccessLevel,
      metadata.suggested_access_level,
      metadata.accessLevel,
      metadata.access_level,
      fields.suggestedAccessLevel,
      fields.suggested_access_level,
      fields.accessLevel,
      fields.access_level
    )
  )

  const sourceOffice = stringValue(
    firstValue(
      metadata.sourceOffice,
      fields.sourceOffice
    )
  )

  const documentType = stringValue(
    firstValue(
      metadata.documentType,
      fields.documentType,
      'Memorandum'
    )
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

  const normalizedFields: MetadataRecord = {
    ...fields,
    date,
    dateIssued: date,
    publicationDate: date,
    memorandumNo,
    referenceNumber: memorandumNo,
    to,
    recipient: to,
    from,
    subject,
    body,
    author,
    authorRole,
    preparedByRole: authorRole,
    notedBy,
    notedByRole,
    suggestedAccessLevel,
    suggested_access_level: suggestedAccessLevel,
    accessLevel: suggestedAccessLevel,
    access_level: suggestedAccessLevel,
  }

  return {
    ...metadata,
    title: stringValue(
      firstValue(
        metadata.title,
        subject,
        document.fileName
      )
    ),
    description: stringValue(metadata.description),
    category: stringValue(
      firstValue(metadata.category, documentType)
    ),
    tags,
    department: stringValue(
      firstValue(
        metadata.department,
        document.departmentId
      )
    ),
    sourceOffice,
    documentType,
    referenceNumber: memorandumNo,
    dateIssued: date,
    author,
    recipient: to,
    extractedFields: normalizedFields,
  } as DocumentMetadata
}

function statusClasses(status: string): string {
  switch (status) {
    case 'Verified':
      return 'bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-300'

    case 'Returned for Correction':
      return 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300'

    case 'Pending Verification':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'

    case 'Archived':
      return 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'

    case 'In Trash':
      return 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'

    default:
      return 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
  }
}

function getCorrectionInfo(
  document: InstitutionDocument
): CorrectionInfo {
  const metadata = record(document.metadata)

  const correctionActions = new Set([
    'status_changed_to_rejected',
    'rejected',
    'status_changed_to_returned_for_correction',
    'returned_for_correction',
    'document_rejected',
    'document_returned_for_correction',
  ])

  const history: Array<{
    action: string
    performedBy: string
    performedAt: string
    details: unknown
  }> = []

  const documentRecord =
    document as unknown as MetadataRecord

  const trackingHistory =
    document.tracking_history ??
    documentRecord.trackingHistory

  const trackingEntries = Array.isArray(trackingHistory)
    ? trackingHistory
    : Array.isArray(record(trackingHistory).history)
      ? record(trackingHistory).history as unknown[]
      : []

  for (const rawTracking of trackingEntries) {
    const tracking = record(rawTracking)

    const entries = Array.isArray(tracking.history)
      ? tracking.history
      : [rawTracking]

    for (const rawEntry of entries) {
      const entry = record(rawEntry)

      const action = stringValue(
        firstValue(
          entry.action,
          entry.type,
          entry.event
        )
      )
        .toLowerCase()
        .replace(/[\s-]+/g, '_')

      const status = stringValue(
        firstValue(
          entry.status,
          entry.newStatus,
          entry.new_status
        )
      ).toLowerCase()

      const isCorrectionAction =
        correctionActions.has(action) ||
        status === 'returned for correction' ||
        status === 'rejected'

      if (!isCorrectionAction) continue

      history.push({
        action,
        performedBy: stringValue(
          firstValue(
            entry.performedBy,
            entry.performed_by,
            entry.adminName,
            entry.admin_name,
            entry.actorName,
            entry.actor_name,
            entry.userName,
            entry.user_name
          )
        ),
        performedAt: stringValue(
          firstValue(
            entry.performedAt,
            entry.performed_at,
            entry.timestamp,
            entry.createdAt,
            entry.created_at,
            entry.date
          )
        ),
        details: firstValue(
          entry.details,
          entry.reason,
          entry.rejectionReason,
          entry.rejection_reason,
          entry.correctionReason,
          entry.correction_reason,
          entry.feedback
        ),
      })
    }
  }

  history.sort((a, b) => {
    const aTime = new Date(a.performedAt).getTime()
    const bTime = new Date(b.performedAt).getTime()

    return (
      (Number.isFinite(bTime) ? bTime : 0) -
      (Number.isFinite(aTime) ? aTime : 0)
    )
  })

  const latest = history[0]
  const details = record(latest?.details)

  const reason = stringValue(
    firstValue(
      typeof latest?.details === 'string'
        ? latest.details
        : undefined,
      details.reason,
      details.rejectionReason,
      details.rejection_reason,
      details.correctionReason,
      details.correction_reason,
      details.feedback,
      details.adminFeedback,
      details.admin_feedback,
      details.message,
      details.comment,
      details.comments,
      metadata.correctionReason,
      metadata.correction_reason,
      metadata.rejectionReason,
      metadata.rejection_reason,
      metadata.adminFeedback,
      metadata.admin_feedback
    )
  )

  const adminName =
    stringValue(
      firstValue(
        latest?.performedBy,
        metadata.returnedBy,
        metadata.returned_by,
        metadata.rejectedBy,
        metadata.rejected_by,
        metadata.adminName
      )
    ) || 'Unknown'

  const rawDate = stringValue(
    firstValue(
      latest?.performedAt,
      metadata.returnedAt,
      metadata.returned_at,
      metadata.rejectedAt,
      metadata.rejected_at
    )
  )

  const parsedDate = rawDate
    ? new Date(rawDate)
    : null

  const rejectedAt =
    parsedDate &&
    !Number.isNaN(parsedDate.getTime())
      ? parsedDate.toLocaleString()
      : 'Unknown'

  return {
    reason,
    adminName,
    rejectedAt,
  }
}

function getCorrectionDocumentType(
  document: InstitutionDocument
): string {
  const metadata = savedMetadata(document)
  const fields = extractedFields(metadata)

  return (
    stringValue(
      firstValue(
        metadata.documentType,
        fields.documentType,
        metadata.category,
        fields.category
      )
    ) || 'Document'
  )
}

export default function OCRReview() {
  const { userProfile } = useAuthContext()
  const [searchParams, setSearchParams] = useSearchParams()

  const userId = userProfile?.uid ?? ''
  const userName = userProfile?.fullName ?? ''
  const staffDepartment = userProfile?.department ?? ''

  const requestedDocumentId =
    searchParams.get('documentId')?.trim() ?? ''

  const [documents, setDocuments] =
    useState<InstitutionDocument[]>([])

  const [selectedDocumentId, setSelectedDocumentId] =
    useState<string | null>(null)

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)

  const [
    correctionModalDocumentId,
    setCorrectionModalDocumentId,
  ] = useState<string | null>(null)

  const selectedDocument = useMemo(
    () =>
      documents.find(
        document => document.id === selectedDocumentId
      ) ?? null,
    [documents, selectedDocumentId]
  )

  const correctionModalDocument = useMemo(
    () =>
      documents.find(
        document =>
          document.id === correctionModalDocumentId &&
          document.status === 'Returned for Correction'
      ) ?? null,
    [documents, correctionModalDocumentId]
  )

  const correctionInfo = useMemo(
    () =>
      correctionModalDocument
        ? getCorrectionInfo(correctionModalDocument)
        : null,
    [correctionModalDocument]
  )

  const filteredDocuments = useMemo(() => {
    const search = searchTerm.trim().toLowerCase()

    if (!search) return documents

    return documents.filter(document =>
      document.fileName.toLowerCase().includes(search)
    )
  }, [documents, searchTerm])

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredDocuments.length / DOCUMENTS_PER_PAGE
    )
  )

  const safeCurrentPage = Math.max(
    1,
    Math.min(currentPage, totalPages)
  )

  const paginatedDocuments = useMemo(() => {
    const start =
      (safeCurrentPage - 1) * DOCUMENTS_PER_PAGE

    return filteredDocuments.slice(
      start,
      start + DOCUMENTS_PER_PAGE
    )
  }, [filteredDocuments, safeCurrentPage])

  const pageNumbers = useMemo(() => {
    const start = Math.max(1, safeCurrentPage - 2)
    const end = Math.min(
      totalPages,
      safeCurrentPage + 2
    )

    return Array.from(
      { length: end - start + 1 },
      (_, index) => start + index
    )
  }, [safeCurrentPage, totalPages])

  useEffect(() => {
    if (!requestedDocumentId || loading) return

    const index = documents.findIndex(
      document => document.id === requestedDocumentId
    )

    if (index === -1) {
      setError(
        'The requested document could not be found in your OCR Review documents.'
      )
      return
    }

    setError(null)
    setSearchTerm('')
    setSelectedDocumentId(requestedDocumentId)

    setCurrentPage(
      Math.floor(index / DOCUMENTS_PER_PAGE) + 1
    )
  }, [requestedDocumentId, documents, loading])

  useEffect(() => {
    if (!userId) {
      setDocuments([])
      setSelectedDocumentId(null)
      setLoading(false)
      return
    }

    let active = true

    const applyDocuments = (
      result: InstitutionDocument[]
    ) => {
      if (!active) return

      const ocrDocuments = result.filter(isOCRDocument)

      setDocuments(ocrDocuments)

      setSelectedDocumentId(currentId => {
        if (
          requestedDocumentId &&
          ocrDocuments.some(
            document =>
              document.id === requestedDocumentId
          )
        ) {
          return requestedDocumentId
        }

        if (
          currentId &&
          ocrDocuments.some(
            document => document.id === currentId
          )
        ) {
          return currentId
        }

        return ocrDocuments[0]?.id ?? null
      })
    }

    const load = async () => {
      try {
        setLoading(true)
        setError(null)

        applyDocuments(
          await getUserDocuments(
            userId,
            staffDepartment
          )
        )
      } catch (err) {
        console.error(
          '[OCRReview] Failed to load documents:',
          err
        )

        if (active) {
          setError(
            'Unable to load OCR-processed documents.'
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void load()

    const unsubscribe = subscribeToUserDocuments(
      userId,
      applyDocuments,
      staffDepartment
    )

    return () => {
      active = false
      unsubscribe?.()
    }
  }, [
    userId,
    staffDepartment,
    requestedDocumentId,
  ])

  const handleRefresh = async () => {
    if (!userId) return

    try {
      setRefreshing(true)
      setError(null)

      const result = (
        await getUserDocuments(
          userId,
          staffDepartment
        )
      ).filter(isOCRDocument)

      setDocuments(result)

      setSelectedDocumentId(currentId => {
        if (
          requestedDocumentId &&
          result.some(
            document =>
              document.id === requestedDocumentId
          )
        ) {
          return requestedDocumentId
        }

        if (
          currentId &&
          result.some(
            document => document.id === currentId
          )
        ) {
          return currentId
        }

        return result[0]?.id ?? null
      })
    } catch (err) {
      console.error(
        '[OCRReview] Refresh failed:',
        err
      )

      setError(
        'Unable to refresh OCR documents.'
      )
    } finally {
      setRefreshing(false)
    }
  }

  const handleSelectDocument = (
    documentId: string
  ) => {
    setSelectedDocumentId(documentId)
    setCorrectionModalDocumentId(null)

    if (requestedDocumentId) {
      const nextParams =
        new URLSearchParams(searchParams)

      nextParams.delete('documentId')

      setSearchParams(nextParams, {
        replace: true,
      })
    }
  }

  const handleSearchChange = (value: string) => {
    setSearchTerm(value)
    setCurrentPage(1)

    if (requestedDocumentId) {
      const nextParams =
        new URLSearchParams(searchParams)

      nextParams.delete('documentId')

      setSearchParams(nextParams, {
        replace: true,
      })
    }
  }

  const handleOpenCorrection = (
    documentId: string
  ) => {
    setCorrectionModalDocumentId(documentId)
  }

  const handleCloseCorrection = () => {
    setCorrectionModalDocumentId(null)
  }

  const handleReviewOCRInformation = () => {
    if (!correctionModalDocument) return

    setSelectedDocumentId(
      correctionModalDocument.id
    )

    setCorrectionModalDocumentId(null)

    window.requestAnimationFrame(() => {
      document
        .getElementById('ocr-review-editor')
        ?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        })
    })
  }

  const paginationStart =
    filteredDocuments.length > 0
      ? (safeCurrentPage - 1) *
          DOCUMENTS_PER_PAGE +
        1
      : 0

  const paginationEnd = Math.min(
    safeCurrentPage * DOCUMENTS_PER_PAGE,
    filteredDocuments.length
  )

  const isReturnedDocument =
    selectedDocument?.status ===
    'Returned for Correction'

  const selectedIsTrashed =
    selectedDocument !== null &&
    isDocumentInTrash(selectedDocument)

  const selectedDocumentDepartment =
    normalizeDepartment(
      selectedDocument?.departmentId
    )

  const currentStaffDepartment =
    normalizeDepartment(staffDepartment)

  const isOtherDepartmentDocument =
    selectedDocument !== null &&
    (
      !selectedDocumentDepartment ||
      !currentStaffDepartment ||
      selectedDocumentDepartment !==
        currentStaffDepartment
    )

  const isReadOnlyDocument =
    selectedIsTrashed ||
    isOtherDepartmentDocument

  return (
    <StaffLayout>
      <div className="min-h-full w-full bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
        <div className="w-full px-3 py-3 sm:px-4 sm:py-4">

          {/* PAGE HEADER */}

          <header className="flex min-h-[72px] flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:px-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="shrink-0 rounded-xl bg-blue-100 p-2.5 dark:bg-blue-950/50">
                <FileText className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>

              <div className="min-w-0">
                <h1 className="truncate text-xl font-bold sm:text-2xl">
                  OCR Review
                </h1>

                <p className="hidden text-sm text-slate-500 dark:text-slate-400 sm:block">
                  Review and correct OCR-extracted document information.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleRefresh()}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <RefreshCw
                className={`h-4 w-4 ${
                  refreshing ? 'animate-spin' : ''
                }`}
              />
              <span className="hidden sm:inline">
                Refresh
              </span>
            </button>
          </header>

          {/* ERROR MESSAGE */}

          {error && (
            <div className="mt-3 flex gap-3 rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-900/50 dark:bg-red-950/30">
              <AlertCircle className="h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />

              <div>
                <p className="font-medium text-red-800 dark:text-red-200">
                  OCR Review Error
                </p>

                <p className="mt-1 text-sm text-red-700 dark:text-red-300">
                  {error}
                </p>
              </div>
            </div>
          )}

          {/* INFORMATION BANNER */}

          <div className="mt-3 rounded-lg border border-blue-200 bg-blue-50 p-3 dark:border-blue-900/50 dark:bg-blue-950/30">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />

              <div>
                <p className="font-semibold text-blue-900 dark:text-blue-200">
                  OCR Information Review
                </p>

                <p className="mt-1 text-sm text-blue-800 dark:text-blue-300">
                  Review saved OCR information and
                  propose corrections for Department
                  Admin approval.
                </p>
              </div>
            </div>
          </div>

          {/* RETURNED FOR CORRECTION */}

          {isReturnedDocument &&
            selectedDocument && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-900/50 dark:bg-red-950/30">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />

                    <div>
                      <p className="font-semibold text-red-900 dark:text-red-200">
                        Document Returned for Correction
                      </p>

                      <p className="mt-1 text-sm text-red-800 dark:text-red-300">
                        This document was returned by
                        the Department Admin. View the
                        correction reason before
                        updating or resubmitting it.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      handleOpenCorrection(
                        selectedDocument.id
                      )
                    }
                    className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500"
                  >
                    <Eye className="h-4 w-4" />
                    View Correction
                  </button>
                </div>
              </div>
            )}

          {/* TRASH WARNING */}

          {selectedIsTrashed && (
            <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-900/50 dark:bg-amber-950/30">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />

                <div>
                  <p className="font-semibold text-amber-900 dark:text-amber-200">
                    Document In Trash
                  </p>

                  <p className="mt-1 text-sm text-amber-800 dark:text-amber-300">
                    This document is in Trash.
                    You may view its OCR information,
                    but editing and saving corrections
                    are disabled.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* DOCUMENTS CONTENT */}

          {loading ? (
            <div className="mt-3 flex min-h-[400px] items-center justify-center rounded-xl border bg-white dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600" />

                <p className="text-sm text-slate-500">
                  Loading OCR-processed documents...
                </p>
              </div>
            </div>
          ) : documents.length === 0 ? (
            <div className="mt-3 flex min-h-[400px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 text-center dark:border-slate-700 dark:bg-slate-900">
              <FileText className="mb-4 h-8 w-8 text-slate-400" />

              <h2 className="text-lg font-semibold">
                No OCR-Processed Documents
              </h2>

              <p className="mt-2 max-w-md text-sm text-slate-500">
                Documents processed by OCR will
                appear here for review and correction.
              </p>
            </div>
          ) : (
            <div className="mt-3 grid w-full gap-3 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)]">

              {/* DOCUMENT SIDEBAR */}

              <aside className="flex max-h-[calc(100vh-170px)] min-h-[500px] min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-4">
                <div className="shrink-0">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="font-semibold">
                        OCR-Processed Documents
                      </h2>

                      <p className="mt-1 text-xs text-slate-500">
                        {filteredDocuments.length}{' '}
                        document
                        {filteredDocuments.length !== 1
                          ? 's'
                          : ''}
                      </p>
                    </div>

                    <CheckCircle2 className="h-5 w-5 text-blue-600" />
                  </div>

                  <div className="relative mt-3">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                    <input
                      value={searchTerm}
                      onChange={event =>
                        handleSearchChange(
                          event.target.value
                        )
                      }
                      placeholder="Search document title..."
                      className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:focus:ring-blue-900/40"
                    />
                  </div>
                </div>

                {/* DOCUMENT LIST */}

                <div className="mt-3 min-h-0 flex-1 overflow-y-auto pr-1">
                  {paginatedDocuments.length === 0 ? (
                    <div className="flex min-h-[250px] flex-col items-center justify-center text-center">
                      <Search className="mb-3 h-8 w-8 text-slate-300" />

                      <p className="font-medium">
                        No documents found
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Try a different title.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {paginatedDocuments.map(
                        document => {
                          const selected =
                            document.id ===
                            selectedDocumentId

                          const displayedStatus =
                            displayDocumentStatus(
                              document
                            )

                          return (
                            <button
                              key={document.id}
                              type="button"
                              onClick={() =>
                                handleSelectDocument(
                                  document.id
                                )
                              }
                              className={`w-full rounded-lg border p-3 text-left transition ${
                                selected
                                  ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-100 dark:bg-blue-950/40 dark:ring-blue-900/50'
                                  : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700'
                              }`}
                            >
                              <div className="flex items-start gap-3">
                                <div
                                  className={`mt-0.5 rounded-lg p-2 ${
                                    selected
                                      ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/50'
                                      : 'bg-slate-100 text-slate-500 dark:bg-slate-700'
                                  }`}
                                >
                                  <FileText className="h-5 w-5" />
                                </div>

                                <div className="min-w-0 flex-1">
                                  <p
                                    className="truncate font-medium"
                                    title={
                                      document.fileName
                                    }
                                  >
                                    {document.fileName}
                                  </p>

                                  <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                                    Department:{' '}
                                    {document.departmentId?.toUpperCase() ||
                                      'Unknown'}
                                  </p>

                                  <div className="mt-2 flex flex-wrap items-center gap-2">
                                    <span
                                      className={`max-w-full truncate rounded-full px-2 py-0.5 text-[11px] font-medium ${statusClasses(
                                        displayedStatus
                                      )}`}
                                    >
                                      {displayedStatus}
                                    </span>

                                    {document.ocrConfidence !=
                                      null && (
                                      <span className="text-[11px] text-slate-500">
                                        OCR{' '}
                                        {Math.round(
                                          Math.max(
                                            0,
                                            Math.min(
                                              100,
                                              document.ocrConfidence
                                            )
                                          )
                                        )}
                                        %
                                      </span>
                                    )}
                                  </div>

                                  <div className="mt-2 flex items-center gap-1 text-[11px] text-slate-400">
                                    <Clock className="h-3 w-3 shrink-0" />

                                    <span className="truncate">
                                      {new Date(
                                        document.uploadedAt
                                      ).toLocaleString()}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </button>
                          )
                        }
                      )}
                    </div>
                  )}
                </div>

                {/* PAGINATION */}

                {filteredDocuments.length > 0 && (
                  <div className="mt-3 shrink-0 border-t border-slate-200 pt-3 dark:border-slate-700">
                    <p className="mb-2 text-center text-xs text-slate-500">
                      Showing {paginationStart}–
                      {paginationEnd} of{' '}
                      {filteredDocuments.length}
                    </p>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setCurrentPage(page =>
                            Math.max(1, page - 1)
                          )
                        }
                        disabled={
                          safeCurrentPage === 1
                        }
                        className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-2 text-xs disabled:opacity-40 dark:border-slate-700"
                      >
                        <ChevronLeft className="h-4 w-4" />

                        <span className="hidden xl:inline">
                          Previous
                        </span>
                      </button>

                      <div className="flex min-w-0 items-center gap-1 overflow-hidden">
                        {pageNumbers.map(page => (
                          <button
                            key={page}
                            type="button"
                            onClick={() =>
                              setCurrentPage(page)
                            }
                            className={`h-8 min-w-8 rounded-lg px-2 text-xs font-medium ${
                              safeCurrentPage === page
                                ? 'bg-blue-600 text-white'
                                : 'border border-slate-300 dark:border-slate-700'
                            }`}
                          >
                            {page}
                          </button>
                        ))}
                      </div>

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
                          safeCurrentPage ===
                          totalPages
                        }
                        className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-2 text-xs disabled:opacity-40 dark:border-slate-700"
                      >
                        <span className="hidden xl:inline">
                          Next
                        </span>

                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </aside>

              {/* OCR DOCUMENT EDITOR */}

              <div
                id="ocr-review-editor"
                className="min-w-0 w-full"
              >
                {selectedDocument ? (
                  <StaffOCRMetadataReview
                    key={selectedDocument.id}
                    documentId={
                      selectedDocument.id
                    }
                    fileName={
                      selectedDocument.fileName
                    }
                    documentUrl={
                      selectedDocument.fileUrl
                    }
                    metadata={buildSavedMetadata(
                      selectedDocument
                    )}
                    ocrText={
                      selectedDocument.extractedText ??
                      ''
                    }
                    ocrConfidence={
                      selectedDocument.ocrConfidence
                    }
                    userId={userId}
                    userName={userName}
                    documentOwnerId={
                      selectedDocument.uploadedByUid
                    }
                    documentStatus={
                      selectedDocument.status
                    }
                    readOnly={
                      isReadOnlyDocument
                    }
                    onSaved={() =>
                      void handleRefresh()
                    }
                  />
                ) : (
                  <div className="flex min-h-[400px] items-center justify-center rounded-xl border bg-white dark:border-slate-800 dark:bg-slate-900">
                    <p className="text-sm text-slate-500">
                      Select a document to review.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* VIEW CORRECTION MODAL */}

      <AnimatePresence>
        {correctionModalDocument &&
          correctionInfo && (
            <motion.div
              key={
                correctionModalDocument.id
              }
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
              role="dialog"
              aria-modal="true"
              aria-labelledby="ocr-correction-modal-title"
              onClick={
                handleCloseCorrection
              }
            >
              <motion.div
                initial={{
                  opacity: 0,
                  scale: 0.95,
                  y: 12,
                }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  y: 0,
                }}
                exit={{
                  opacity: 0,
                  scale: 0.95,
                  y: 12,
                }}
                onClick={event =>
                  event.stopPropagation()
                }
                className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-red-200 bg-white p-6 shadow-2xl dark:border-red-500/20 dark:bg-slate-900"
              >
                {/* MODAL HEADER */}

                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="shrink-0 rounded-2xl bg-red-100 p-3 text-red-600 dark:bg-red-400/15 dark:text-red-300">
                      <AlertCircle className="h-6 w-6" />
                    </div>

                    <div className="min-w-0">
                      <h3
                        id="ocr-correction-modal-title"
                        className="text-lg font-bold text-slate-900 dark:text-white"
                      >
                        Document Returned for Correction
                      </h3>

                      <p className="mt-1 break-words text-sm text-slate-600 dark:text-slate-300">
                        {
                          correctionModalDocument.fileName
                        }
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={
                      handleCloseCorrection
                    }
                    aria-label="Close correction details"
                    className="shrink-0 rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* CORRECTION REASON */}

                <div className="mt-6 space-y-4">
                  <div className="rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-500/20 dark:bg-red-500/10">
                    <p className="mb-2 text-sm font-semibold text-red-900 dark:text-red-300">
                      Admin Correction Reason:
                    </p>

                    {correctionInfo.reason ? (
                      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-red-800 dark:text-red-200">
                        {correctionInfo.reason}
                      </p>
                    ) : (
                      <p className="text-sm text-red-700 dark:text-red-300">
                        The Admin correction reason
                        was not found in the saved
                        document history.
                        Please contact your
                        Department Admin.
                      </p>
                    )}
                  </div>

                  {/* CORRECTION DETAILS */}

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
                    <p className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
                      Correction Details
                    </p>

                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between gap-4">
                        <span className="text-slate-600 dark:text-slate-400">
                          Returned by:
                        </span>

                        <span className="text-right font-medium text-slate-900 dark:text-white">
                          {correctionInfo.adminName}
                        </span>
                      </div>

                      <div className="flex justify-between gap-4">
                        <span className="text-slate-600 dark:text-slate-400">
                          Date / Time:
                        </span>

                        <span className="text-right font-medium text-slate-900 dark:text-white">
                          {correctionInfo.rejectedAt}
                        </span>
                      </div>

                      <div className="flex justify-between gap-4">
                        <span className="text-slate-600 dark:text-slate-400">
                          Document Type:
                        </span>

                        <span className="text-right font-medium text-slate-900 dark:text-white">
                          {getCorrectionDocumentType(
                            correctionModalDocument
                          )}
                        </span>
                      </div>

                      <div className="flex justify-between gap-4">
                        <span className="text-slate-600 dark:text-slate-400">
                          Status:
                        </span>

                        <span className="text-right font-semibold text-red-600 dark:text-red-400">
                          Returned for Correction
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* MODAL ACTIONS */}

                  <div className="flex flex-col gap-3 sm:flex-row">
                    <button
                      type="button"
                      onClick={
                        handleReviewOCRInformation
                      }
                      className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-500"
                    >
                      <FileText className="h-4 w-4" />
                      Review OCR Information
                    </button>

                    <button
                      type="button"
                      onClick={
                        handleCloseCorrection
                      }
                      className="flex flex-1 items-center justify-center rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
      </AnimatePresence>
    </StaffLayout>
  )
}
