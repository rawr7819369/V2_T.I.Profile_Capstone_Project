
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import StaffLayout from '../../layouts/StaffLayout'
import { useAuthContext } from '../../context/AuthContext'
import { supabase } from '../../supabase/config'
import {
  subscribeToUserDocuments,
  type InstitutionDocument,
} from '../../supabase/documents'

const DOCUMENTS_PER_PAGE = 10

type SubmittedStatus =
  | 'Pending Verification'
  | 'Returned for Correction'
  | 'Verified'
  | 'Archived'

type StatusTab = 'All' | SubmittedStatus

interface CorrectionInfo {
  reason: string
  adminName: string
  rejectedAt: string
}

interface SubmittedDoc {
  id: string
  name: string
  uploadedDate: string
  documentType: string
  rolePosition: string
  scope: string
  status: SubmittedStatus
  ocrStatus: string
  department: string
  rejectionInfo?: CorrectionInfo
}

interface TrackingHistoryEntry {
  action: string
  performedBy: string
  performedAt: string
  details?: unknown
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

function firstText(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) {
      return value.trim()
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
      return String(value)
    }
  }
  return ''
}

function getTimestampMillis(value: unknown): number {
  if (typeof value !== 'string' || !value) return 0
  const timestamp = new Date(value).getTime()
  return Number.isFinite(timestamp) ? timestamp : 0
}

function formatDate(value: unknown): string {
  const timestamp = getTimestampMillis(value)
  return timestamp
    ? new Date(timestamp).toLocaleString()
    : 'Unknown'
}

function formatRelativeDate(value: unknown): string {
  const timestamp = getTimestampMillis(value)
  if (!timestamp) return 'Unknown date'

  const diffMs = Math.max(0, Date.now() - timestamp)
  const minutes = Math.floor(diffMs / 60000)
  const hours = Math.floor(diffMs / 3600000)
  const days = Math.floor(diffMs / 86400000)

  if (minutes < 1) return 'Just now'
  if (hours < 1) {
    return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`
  }
  if (hours < 24) {
    return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`
  }
  if (days < 7) {
    return `${days} ${days === 1 ? 'day' : 'days'} ago`
  }
  return new Date(timestamp).toLocaleDateString()
}

function getDepartmentAbbreviation(
  department: string | null | undefined
): string {
  const value = (department || '').trim()
  if (!value) return 'DEPTABBR'

  const normalized = value.toLowerCase().replace(/\s+/g, ' ').trim()
  const knownDepartments: Record<string, string> = {
    ccs: 'CCS',
    'college of computer studies': 'CCS',
    cba: 'CBA',
    'college of business administration': 'CBA',
    coe: 'COE',
    'college of engineering': 'COE',
    cea: 'CEA',
    'college of architecture': 'CEA',
    cas: 'CAS',
    'college of arts and sciences': 'CAS',
    shs: 'SHS',
    'senior high school': 'SHS',
    reg: 'REG',
    registrar: 'REG',
    'registrar office': 'REG',
  }

  if (knownDepartments[normalized]) {
    return knownDepartments[normalized]
  }

  const prefix = normalized.match(/^([a-z]{2,5})\s*[\[(]/i)
  if (prefix) return prefix[1].toUpperCase()

  const words = value
    .replace(/[()\[\]]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (words.length === 1) return words[0].toUpperCase()
  return words.map(word => word[0]).join('').toUpperCase()
}

function getDocumentRolePosition(
  document: InstitutionDocument
): string {
  const metadata = asRecord(document.metadata)
  const fields = asRecord(metadata.extractedFields)

  return (
    firstText(
      fields.notedByRole,
      fields.noted_by_role,
      fields.notedByPosition,
      fields.noted_by_position,
      metadata.notedByRole,
      metadata.noted_by_role,
      metadata.notedByPosition,
      metadata.noted_by_position
    ) || 'Role/Position not specified'
  )
}

function getDocumentScope(
  document: InstitutionDocument,
  staffDepartment: string | null | undefined
): string {
  const metadata = asRecord(document.metadata)
  const fields = asRecord(metadata.extractedFields)
  const suggestions = asRecord(document.classificationSuggestions)
  const suggestionFields = asRecord(suggestions.extractedFields)

  const rawAccessLevel = firstText(
    metadata.suggestedAccessLevel,
    metadata.accessLevel,
    metadata.suggested_access_level,
    metadata.access_level,
    fields.suggestedAccessLevel,
    fields.accessLevel,
    fields.suggested_access_level,
    fields.access_level,
    suggestions.suggestedAccessLevel,
    suggestions.accessLevel,
    suggestions.suggested_access_level,
    suggestions.access_level,
    suggestionFields.suggestedAccessLevel,
    suggestionFields.accessLevel
  )

  const normalized = rawAccessLevel
    .toLowerCase()
    .replace(/[_\s]+/g, '-')
    .trim()

  if (
    [
      'public',
      'general',
      'general-institution',
      'institution-wide',
      'general-departments',
      'general-department',
      'institution',
    ].includes(normalized)
  ) {
    return 'General Institution'
  }

  const abbreviation = getDepartmentAbbreviation(staffDepartment)
  return `Department-Specific (${abbreviation})`
}

function getTrackingHistory(
  document: InstitutionDocument
): TrackingHistoryEntry[] {
  if (!Array.isArray(document.tracking_history)) return []

  const entries: TrackingHistoryEntry[] = []

  for (const tracking of document.tracking_history) {
    if (!tracking || typeof tracking !== 'object') continue

    const record = asRecord(tracking)
    const history = Array.isArray(record.history)
      ? record.history
      : []

    for (const rawEntry of history) {
      const entry = asRecord(rawEntry)

      if (
        typeof entry.action === 'string' &&
        typeof entry.performedBy === 'string' &&
        typeof entry.performedAt === 'string'
      ) {
        entries.push({
          action: entry.action,
          performedBy: entry.performedBy,
          performedAt: entry.performedAt,
          details: entry.details,
        })
      }
    }
  }

  return entries
}

function normalizeAction(action: string): string {
  return action.trim().toLowerCase().replace(/[\s-]+/g, '_')
}

function extractReason(value: unknown): string {
  if (typeof value === 'string') return value.trim()

  const record = asRecord(value)
  return firstText(
    record.reason,
    record.rejectionReason,
    record.rejection_reason,
    record.correctionReason,
    record.correction_reason,
    record.feedback,
    record.adminFeedback,
    record.admin_feedback,
    record.message,
    record.details,
    record.comment,
    record.comments
  )
}

function getCorrectionInfo(
  document: InstitutionDocument
): CorrectionInfo | undefined {
  if (document.status !== 'Returned for Correction') {
    return undefined
  }

  const history = getTrackingHistory(document)
  const correctionActions = new Set([
    'status_changed_to_rejected',
    'rejected',
    'status_changed_to_returned_for_correction',
    'returned_for_correction',
    'document_rejected',
    'document_returned_for_correction',
  ])

  const correctionEntries = history
    .filter(entry => correctionActions.has(normalizeAction(entry.action)))
    .sort(
      (a, b) =>
        getTimestampMillis(b.performedAt) -
        getTimestampMillis(a.performedAt)
    )

  const latestEntry = correctionEntries[0]
  const metadata = asRecord(document.metadata)

  const reason =
    extractReason(latestEntry?.details) ||
    firstText(
      metadata.correctionReason,
      metadata.correction_reason,
      metadata.rejectionReason,
      metadata.rejection_reason,
      metadata.adminFeedback,
      metadata.admin_feedback
    )

  return {
    reason,
    adminName:
      firstText(latestEntry?.performedBy) ||
      firstText(
        metadata.returnedBy,
        metadata.rejectedBy,
        metadata.adminName
      ) ||
      'Unknown',
    rejectedAt: latestEntry?.performedAt
      ? formatDate(latestEntry.performedAt)
      : formatDate(
          firstText(metadata.returnedAt, metadata.rejectedAt)
        ),
  }
}

function getStatusBadge(status: SubmittedStatus) {
  switch (status) {
    case 'Pending Verification':
      return (
        <span className="flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-400/15 dark:text-amber-300">
          <Clock className="h-3.5 w-3.5" />
          Pending Verification
        </span>
      )

    case 'Returned for Correction':
      return (
        <span className="flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-800 dark:bg-red-400/15 dark:text-red-300">
          <AlertTriangle className="h-3.5 w-3.5" />
          Returned for Correction
        </span>
      )

    case 'Verified':
      return (
        <span className="flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Verified
        </span>
      )

    case 'Archived':
      return (
        <span className="flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800 dark:bg-blue-400/15 dark:text-blue-300">
          <Archive className="h-3.5 w-3.5" />
          Archived
        </span>
      )
  }
}

export default function StaffSubmitted() {
  const { userProfile } = useAuthContext()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState<StatusTab>('All')
  const [selectedRejection, setSelectedRejection] =
    useState<SubmittedDoc | null>(null)
  const [documents, setDocuments] = useState<InstitutionDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const [fileError, setFileError] = useState('')
  const [openingDocumentId, setOpeningDocumentId] = useState<string | null>(null)

  useEffect(() => {
    if (!userProfile?.uid) {
      setDocuments([])
      setLoading(false)
      return
    }

    setLoading(true)

    const unsubscribe = subscribeToUserDocuments(
      userProfile.uid,
      docs => {
        setDocuments(docs)
        setLoading(false)
      },
      userProfile.department?.toLowerCase()
    )

    return () => unsubscribe()
  }, [userProfile?.uid, userProfile?.department])

  const submittedDocs = useMemo<SubmittedDoc[]>(() => {
    return documents.map(doc => {
      let status: SubmittedStatus = 'Pending Verification'

      if (doc.status === 'Verified') status = 'Verified'
      if (doc.status === 'Archived') status = 'Archived'
      if (doc.status === 'Returned for Correction') {
        status = 'Returned for Correction'
      }

      const metadata = asRecord(doc.metadata)

      return {
        id: doc.id,
        name: firstText(doc.fileName) || 'Untitled Document',
        uploadedDate: formatRelativeDate(doc.uploadedAt),
        documentType: firstText(metadata.category) || 'Document',
        rolePosition: getDocumentRolePosition(doc),
        scope: getDocumentScope(doc, userProfile?.department),
        status,
        ocrStatus: doc.ocrProcessed ? 'Processed' : 'Not Processed',
        department: doc.departmentId,
        rejectionInfo: getCorrectionInfo(doc),
      }
    })
  }, [documents, userProfile?.department])

  const filteredDocs = useMemo(() => {
    if (activeTab === 'All') return submittedDocs
    return submittedDocs.filter(doc => doc.status === activeTab)
  }, [submittedDocs, activeTab])

  const totalPages = Math.ceil(
    filteredDocs.length / DOCUMENTS_PER_PAGE
  )

  const safeCurrentPage = Math.max(
    1,
    Math.min(currentPage, Math.max(1, totalPages))
  )

  const startIndex =
    (safeCurrentPage - 1) * DOCUMENTS_PER_PAGE

  const endIndex = Math.min(
    startIndex + DOCUMENTS_PER_PAGE,
    filteredDocs.length
  )

  const paginatedDocs = filteredDocs.slice(startIndex, endIndex)

  const goToPage = (page: number) => {
    if (totalPages === 0) return

    const safePage = Math.max(1, Math.min(page, totalPages))
    setCurrentPage(safePage)

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  const getPageNumbers = (): (number | '...')[] => {
    if (totalPages <= 5) {
      return Array.from(
        { length: totalPages },
        (_, index) => index + 1
      )
    }

    if (safeCurrentPage <= 3) {
      return [1, 2, 3, 4, '...', totalPages]
    }

    if (safeCurrentPage >= totalPages - 2) {
      return [
        1,
        '...',
        totalPages - 3,
        totalPages - 2,
        totalPages - 1,
        totalPages,
      ]
    }

    return [
      1,
      '...',
      safeCurrentPage - 1,
      safeCurrentPage,
      safeCurrentPage + 1,
      '...',
      totalPages,
    ]
  }

  const openCorrection = (doc: SubmittedDoc) => {
    if (doc.status !== 'Returned for Correction') return
    setSelectedRejection(doc)
  }

  const closeCorrection = () => {
    setSelectedRejection(null)
  }

  const viewDocument = async (doc: SubmittedDoc) => {
    if (openingDocumentId) return

    const previewTab = window.open('about:blank', '_blank')

    if (!previewTab) {
      setFileError('Please allow pop-ups to preview this document.')
      return
    }

    setFileError('')
    setOpeningDocumentId(doc.id)

    try {
      const { data: record, error: recordError } = await supabase
        .from('documents')
        .select('storage_path')
        .eq('id', doc.id)
        .single()

      if (recordError) throw recordError

      if (!record?.storage_path) {
        throw new Error('Document storage path is unavailable.')
      }

      const { data: file, error: downloadError } =
        await supabase.storage
          .from('documents')
          .download(record.storage_path)

      if (downloadError) throw downloadError

      if (!file) {
        throw new Error('The document could not be loaded.')
      }

      const objectUrl = URL.createObjectURL(file)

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
      console.error('[StaffSubmitted] View failed:', error)

      setFileError(
        error instanceof Error
          ? error.message
          : 'Unable to view this document.'
      )
    } finally {
      setOpeningDocumentId(null)
    }
  }

  const tabs: StatusTab[] = [
    'All',
    'Pending Verification',
    'Returned for Correction',
    'Verified',
    'Archived',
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
            Submitted Documents
          </h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            Track the verification lifecycle of your uploaded and
            scanned documents submitted to Department Admin.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 rounded-[24px] border border-slate-200/80 bg-white/70 p-2 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
          {tabs.map(tab => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setActiveTab(tab)
                setCurrentPage(1)
                setFileError('')
              }}
              className={`rounded-2xl px-4 py-2 text-sm font-semibold transition ${
                activeTab === tab
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {fileError && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
          >
            {fileError}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-slate-500 dark:text-slate-400">
              Loading documents...
            </div>
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white/80 py-12 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
            <FileText className="h-12 w-12 text-slate-300" />
            <p className="mt-4 text-slate-500 dark:text-slate-400">
              No submitted documents found
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {paginatedDocs.map(doc => (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-[28px] border border-slate-200/80 bg-white/70 p-5 shadow-sm transition hover:shadow-md dark:border-slate-700 dark:bg-slate-900/70"
              >
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="rounded-2xl bg-yellow-400/15 p-3 text-yellow-600 dark:text-yellow-300">
                      <FileText className="h-6 w-6" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="break-words font-semibold text-slate-900 dark:text-white">
                        {doc.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-medium text-slate-700 dark:text-slate-200">
                          {doc.rolePosition}
                        </span>
                        {' • '}
                        Submitted {doc.uploadedDate}
                        {' • '}
                        Scope: {doc.scope}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-3">
                    {getStatusBadge(doc.status)}

                    <div className="flex flex-wrap items-center gap-2">
                      {doc.status === 'Returned for Correction' && (
                        <button
                          type="button"
                          onClick={() => openCorrection(doc)}
                          className="flex items-center gap-1.5 rounded-2xl bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-red-500"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          View Correction
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => void viewDocument(doc)}
                        disabled={
                          !doc.id || openingDocumentId !== null
                        }
                        className="flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        {openingDocumentId === doc.id
                          ? 'Opening...'
                          : 'View Details'}
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {!loading && filteredDocs.length > 0 && (
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white/70 px-4 py-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/70 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Showing{' '}
              <span className="font-semibold text-slate-900 dark:text-white">
                {startIndex + 1}–{endIndex}
              </span>{' '}
              of{' '}
              <span className="font-semibold text-slate-900 dark:text-white">
                {filteredDocs.length}
              </span>{' '}
              documents
            </p>

            {totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <button
                  type="button"
                  onClick={() => goToPage(safeCurrentPage - 1)}
                  disabled={safeCurrentPage === 1}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>

                {getPageNumbers().map((page, index) =>
                  page === '...' ? (
                    <span
                      key={`ellipsis-${index}`}
                      className="px-2 text-slate-400"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={page}
                      type="button"
                      onClick={() => goToPage(page)}
                      aria-current={
                        safeCurrentPage === page
                          ? 'page'
                          : undefined
                      }
                      className={`min-w-10 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                        safeCurrentPage === page
                          ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                          : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {page}
                    </button>
                  )
                )}

                <button
                  type="button"
                  onClick={() => goToPage(safeCurrentPage + 1)}
                  disabled={safeCurrentPage === totalPages}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}

        <AnimatePresence>
          {selectedRejection && (
            <motion.div
              key="correction-modal"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
              role="dialog"
              aria-modal="true"
              aria-labelledby="correction-modal-title"
              onClick={closeCorrection}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 12 }}
                onClick={event => event.stopPropagation()}
                className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-red-200 bg-white p-6 shadow-2xl dark:border-red-500/20 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-2xl bg-red-100 p-3 text-red-600 dark:bg-red-400/15 dark:text-red-300">
                      <AlertTriangle className="h-6 w-6" />
                    </div>
                    <div>
                      <h3
                        id="correction-modal-title"
                        className="text-lg font-bold text-slate-900 dark:text-white"
                      >
                        Document Returned for Correction
                      </h3>
                      <p className="mt-1 break-words text-sm text-slate-600 dark:text-slate-300">
                        {selectedRejection.name}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={closeCorrection}
                    aria-label="Close correction details"
                    className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="mt-6 space-y-4">
                  <div className="rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-500/20 dark:bg-red-500/10">
                    <p className="mb-2 text-sm font-semibold text-red-900 dark:text-red-300">
                      Admin Correction Reason:
                    </p>

                    {selectedRejection.rejectionInfo?.reason ? (
                      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-red-800 dark:text-red-200">
                        {selectedRejection.rejectionInfo.reason}
                      </p>
                    ) : (
                      <p className="text-sm text-red-700 dark:text-red-300">
                        The admin's correction reason was not found in
                        the saved document history. Please contact
                        your Department Admin for clarification.
                      </p>
                    )}
                  </div>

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
                          {selectedRejection.rejectionInfo?.adminName ||
                            'Unknown'}
                        </span>
                      </div>

                      <div className="flex justify-between gap-4">
                        <span className="text-slate-600 dark:text-slate-400">
                          Date / Time:
                        </span>
                        <span className="text-right font-medium text-slate-900 dark:text-white">
                          {selectedRejection.rejectionInfo?.rejectedAt ||
                            'Unknown'}
                        </span>
                      </div>

                      <div className="flex justify-between gap-4">
                        <span className="text-slate-600 dark:text-slate-400">
                          Document Type:
                        </span>
                        <span className="text-right font-medium text-slate-900 dark:text-white">
                          {selectedRejection.documentType}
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

                  <div className="flex flex-col gap-3 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => {
                        const documentId = selectedRejection.id
                        closeCorrection()
                        navigate(
                          `/staff/ocr-review?documentId=${encodeURIComponent(documentId)}`
                        )
                      }}
                      className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-500"
                    >
                      <Upload className="h-4 w-4" />
                      Re-upload Corrected File
                    </button>

                    <button
                      type="button"
                      onClick={closeCorrection}
                      className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </StaffLayout>
  )
}
