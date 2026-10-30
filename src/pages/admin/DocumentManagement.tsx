
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle, Archive, ArrowDown, Check, CheckCircle,
  ChevronDown, Clock, Download, Eye, File, FileText,
  Filter, Loader2, RefreshCw, Search, ShieldCheck,
  Trash2, X, XCircle,
} from 'lucide-react'
import {
  useCallback, useEffect, useMemo, useState,
  type ReactNode,
} from 'react'
import AdminLayout from '../../layouts/AdminLayout'
import { useAuthContext } from '../../context/AuthContext'
import { supabase } from '../../supabase/config'
import OCRResultPanel from '../../components/ocr/OCRResultPanel'
import type { OCRResult } from '../../lib/tesseract'
import {
  archiveDocument,
  deleteDocument,
  getAssignedDocuments,
  getDepartmentDocuments,
  updateDocumentStatus,
  type InstitutionDocument,
} from '../../supabase/documents'

type StatusFilter =
  | 'all'
  | 'Pending Verification'
  | 'Verified'
  | 'Returned for Correction'
  | 'Archived'
  | 'deleted'

type SortOption =
  | 'newest' | 'oldest' | 'name-asc'
  | 'name-desc' | 'size-desc' | 'size-asc'

type DialogState =
  | { type: 'reject'; document: InstitutionDocument }
  | { type: 'archive'; document: InstitutionDocument }
  | { type: 'delete'; document: InstitutionDocument }
  | null

type Notice = {
  type: 'success' | 'warning' | 'error' | 'info'
  message: string
}

const BUCKET_NAME = 'documents'
const ARCHIVE_RETENTION_YEARS = 5

const STATUS_OPTIONS: { label: string; value: StatusFilter }[] = [
  { label: 'All documents', value: 'all' },
  { label: 'Pending Verification', value: 'Pending Verification' },
  { label: 'Verified', value: 'Verified' },
  { label: 'Returned for correction', value: 'Returned for Correction' },
  { label: 'Archived', value: 'Archived' },
  { label: 'In Trash', value: 'deleted' },
]

function normalizeDepartment(value?: string | null): string {
  if (!value) return ''
  return value.trim().toLowerCase().split('(')[0].trim()
}

function formatDate(value?: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return 'Unknown size'
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let size = bytes / 1024
  let index = 0
  while (size >= 1024 && index < units.length - 1) {
    size /= 1024
    index++
  }
  return `${size.toFixed(1)} ${units[index]}`
}

function getDocumentTitle(doc: InstitutionDocument): string {
  return doc.metadata?.title?.trim() || doc.fileName || 'Untitled document'
}

/**
 * Show the OCR Document Review action only for an initial
 * Staff submission that is awaiting Admin verification.
 *
 * A document that has previously been returned for correction
 * must not show this action when Staff resubmits it.
 */
function shouldShowOCRDocumentReview(
  doc: InstitutionDocument,
): boolean {
  if (doc.status !== 'Pending Verification') {
    return false
  }

  const history = doc.tracking?.history ?? []

  const hasPreviousCorrection = history.some((event) => {
    const action = event.action.trim().toLowerCase()

    return (
      action === 'status_changed_to_returned for correction' ||
      action === 'document_rejected' ||
      action === 'rejected' ||
      action === 'returned_for_correction'
    )
  })

  return !hasPreviousCorrection
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (
    error &&
    typeof error === 'object' &&
    'message' in error &&
    typeof error.message === 'string'
  ) return error.message
  return 'An unexpected error occurred. Please try again.'
}

function getStatusClasses(status: string): string {
  switch (status) {
    case 'Verified':
      return 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-400/20'
    case 'Pending Verification':
      return 'bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-950/50 dark:text-blue-300 dark:ring-blue-400/20'
    case 'Returned for Correction':
      return 'bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-rose-400/20'
    case 'Archived':
      return 'bg-violet-50 text-violet-700 ring-violet-600/20 dark:bg-violet-950/50 dark:text-violet-300 dark:ring-violet-400/20'
    case 'deleted':
      return 'bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-400/20'
    default:
      return 'bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-400/20'
  }
}

function getStatusLabel(status: string): string {
  if (status === 'deleted') return 'In Trash'
  if (status === 'Pending Verification') return 'Pending Verification'
  return status || 'Unknown'
}

function isHttpUrl(value: string): boolean {
  return value.startsWith('https://') || value.startsWith('http://')
}

async function resolveDocumentUrl(
  doc: InstitutionDocument,
): Promise<string> {
  const candidates = [
    doc.adminFileUrl,
    doc.fileUrl,
    doc.storagePath,
  ].filter((value): value is string => Boolean(value?.trim()))

  if (!candidates.length) {
    throw new Error('No file URL or Storage path is saved for this document.')
  }

  for (const candidate of candidates) {
    if (isHttpUrl(candidate)) {
      if (
        candidate.includes('/storage/v1/object/') &&
        doc.storagePath &&
        !isHttpUrl(doc.storagePath)
      ) {
        const { data, error } = await supabase.storage
          .from(BUCKET_NAME)
          .createSignedUrl(doc.storagePath, 600)
        if (!error && data?.signedUrl) return data.signedUrl
      }
      return candidate
    }

    if (candidate.startsWith('blob:')) return candidate

    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .createSignedUrl(candidate, 600)

    if (!error && data?.signedUrl) return data.signedUrl
  }

  throw new Error(
    'The document file could not be accessed. Check the Storage path and permissions.',
  )
}

async function writeDocumentAudit(
  action: string,
  documentId: string,
  documentName: string,
  actor: string,
  details: string,
  context?: {
    actorUserId?: string
    department?: string
    previousStatus?: string
  },
): Promise<void> {
  const { error } = await supabase.from('audit_logs').insert({
    action,
    actor,
    target: documentName,
    category: 'Document Management',
    document_id: documentId,
    document_name: documentName,
    department: context?.department || null,
    timestamp: new Date().toISOString(),
    metadata: {
      details,
      userName: actor,
      userRole: 'Admin',
      actorUserId: context?.actorUserId || null,
      previousStatus: context?.previousStatus || null,
      newStatus: action === 'Document Moved to Trash' ? 'deleted' : 'Archived',
    },
  })

  if (error) {
    console.warn('[DocumentManagement] Audit log insert failed:', error)
  }
}

function IconButton({
  title, onClick, disabled = false,
  children, variant = 'default',
}: {
  title: string
  onClick: () => void
  disabled?: boolean
  children: ReactNode
  variant?: 'default' | 'success' | 'danger' | 'primary'
}) {
  const styles = {
    default: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white',
    success: 'text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/50',
    danger: 'text-rose-700 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/50',
    primary: 'text-blue-700 hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-950/50',
  }

  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-xl transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${styles[variant]}`}
    >
      {children}
    </button>
  )
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex max-w-full items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${getStatusClasses(status)}`}>
      {getStatusLabel(status)}
    </span>
  )
}

function ConfirmDialog({
  title, description, confirmLabel,
  danger = false, busy, onConfirm, onCancel,
}: {
  title: string
  description: string
  confirmLabel: string
  danger?: boolean
  busy: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onCancel()
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="document-dialog-title"
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
      >
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <AlertTriangle size={23} />
        </div>
        <h2 id="document-dialog-title" className="text-lg font-bold text-slate-900 dark:text-white">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
          {description}
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
              danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {busy && <Loader2 size={16} className="animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </motion.div>
    </div>
  )
}

export default function DocumentManagement() {
  const { userProfile } = useAuthContext()
  const userId = userProfile?.uid || ''
  const userName =
    userProfile?.fullName || userProfile?.email || 'Department Admin'
  const departmentId = normalizeDepartment(userProfile?.department)
    console.log('[DocumentManagement] Admin session:', {
    userId,
    departmentId,
    profileDepartment: userProfile?.department,
    expectedAssignedAdminId: 'f0bd1b43-c40c-4041-99fc-ed1372a723d2',
  })

  const [documents, setDocuments] = useState<InstitutionDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [sortBy, setSortBy] = useState<SortOption>('newest')
  const [dialog, setDialog] = useState<DialogState>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [busyDocumentIds, setBusyDocumentIds] = useState<string[]>([])
  const [openingDocumentIds, setOpeningDocumentIds] = useState<string[]>([])
  const [notice, setNotice] = useState<Notice | null>(null)
  const [ocrResultDocument, setOcrResultDocument] =
    useState<InstitutionDocument | null>(null)

  const isBusy = useCallback(
    (id: string) => busyDocumentIds.includes(id),
    [busyDocumentIds],
  )

  const isOpening = useCallback(
    (id: string) => openingDocumentIds.includes(id),
    [openingDocumentIds],
  )

  const showNotice = useCallback(
    (type: Notice['type'], message: string) => {
      setNotice({ type, message })
    },
    [],
  )

  const markBusy = useCallback((id: string, busy: boolean) => {
    setBusyDocumentIds((current) =>
      busy
        ? current.includes(id) ? current : [...current, id]
        : current.filter((item) => item !== id),
    )
  }, [])

  const markOpening = useCallback((id: string, opening: boolean) => {
    setOpeningDocumentIds((current) =>
      opening
        ? current.includes(id) ? current : [...current, id]
        : current.filter((item) => item !== id),
    )
  }, [])

  const loadDocuments = useCallback(
    async (showSpinner = true) => {
      if (!userId) {
        setDocuments([])
        setLoading(false)
        setRefreshing(false)
        return
      }

      if (showSpinner) setLoading(true)
      else setRefreshing(true)

      try {
        const [departmentDocs, assignedDocs, correctionResult] = await Promise.all([
          departmentId
            ? getDepartmentDocuments(departmentId)
            : Promise.resolve([] as InstitutionDocument[]),
          getAssignedDocuments(userId),
          supabase
            .from('ocr_correction_requests')
            .select('document_id')
            .eq('status', 'pending'),
        ])

        console.log('[DocumentManagement] Retrieved documents:', {
          departmentId,
          departmentCount: departmentDocs.length,
          assignedCount: assignedDocs.length,
          departmentDocuments: departmentDocs.map((doc) => ({
            id: doc.id,
            fileName: doc.fileName,
            status: doc.status,
            currentStage: doc.currentStage,
          })),
          assignedDocuments: assignedDocs.map((doc) => ({
            id: doc.id,
            fileName: doc.fileName,
            status: doc.status,
          })),
          correctionError: correctionResult.error,
        })

        // Fail closed: an unreadable correction-request list must never
        // accidentally expose OCR-only requests for document approval.
        if (correctionResult.error) throw correctionResult.error

        const pendingCorrectionIds = new Set(
          (correctionResult.data ?? []).map((request) => request.document_id),
        )
        const merged = new Map<string, InstitutionDocument>()

        // OCR-only corrections belong exclusively to OCR Document Review.
        // Ordinary submissions, resubmissions, and Trash records remain here.
        for (const doc of [...departmentDocs, ...assignedDocs]) {
          if (pendingCorrectionIds.has(doc.id)) continue
          merged.set(doc.id, doc)
        }

        setDocuments(
          [...merged.values()].sort(
            (a, b) =>
              new Date(b.uploadedAt).getTime() -
              new Date(a.uploadedAt).getTime(),
          ),
        )
      } catch (error) {
        console.error('[DocumentManagement] Load failed:', error)
        setDocuments([])
        showNotice('error', `Could not load documents: ${getErrorMessage(error)}`)
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [departmentId, showNotice, userId],
  )

  useEffect(() => {
    void loadDocuments()
    if (!userId) return

    let debounceTimer: ReturnType<typeof setTimeout> | undefined

    const refreshOnChange = () => {
      if (debounceTimer) clearTimeout(debounceTimer)
      debounceTimer = setTimeout(() => void loadDocuments(false), 350)
    }

    const channel = supabase
      .channel(`admin-document-management-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'documents' },
        refreshOnChange,
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'ocr_correction_requests' },
        refreshOnChange,
      )
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR') {
          console.error('[DocumentManagement] Realtime subscription failed.')
        }
      })
    return () => {
      if (debounceTimer) clearTimeout(debounceTimer)
      void supabase.removeChannel(channel)
    }
  }, [loadDocuments, userId])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), 4500)
    return () => clearTimeout(timer)
  }, [notice])

  const ocrReviewDocuments = useMemo(() => {
  return documents.filter(shouldShowOCRDocumentReview)
  }, [documents])

  const filteredDocuments = useMemo(() => {
    const query = search.trim().toLowerCase()

    const result = documents.filter((doc) => {
      const statusMatches =
        statusFilter === 'all' || doc.status === statusFilter

      const searchableText = [
        doc.fileName,
        getDocumentTitle(doc),
        doc.metadata?.category,
        doc.metadata?.department,
        doc.metadata?.referenceNumber,
        doc.metadata?.sourceOffice,
        doc.uploadedBy,
        doc.uploadedByUid,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      return statusMatches && (!query || searchableText.includes(query))
    })

    result.sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return new Date(a.uploadedAt).getTime() -
            new Date(b.uploadedAt).getTime()
        case 'name-asc':
          return getDocumentTitle(a).localeCompare(getDocumentTitle(b))
        case 'name-desc':
          return getDocumentTitle(b).localeCompare(getDocumentTitle(a))
        case 'size-desc':
          return b.fileSize - a.fileSize
        case 'size-asc':
          return a.fileSize - b.fileSize
        default:
          return new Date(b.uploadedAt).getTime() -
            new Date(a.uploadedAt).getTime()
      }
    })

    return result
  }, [documents, search, sortBy, statusFilter])

  const stats = useMemo(
    () => ({
      total: documents.filter((doc) => doc.status !== 'deleted').length,
      pending: documents.filter((doc) => doc.status === 'Pending Verification').length,
      verified: documents.filter((doc) => doc.status === 'Verified').length,
      returned: documents.filter((doc) => doc.status === 'Returned for Correction').length,
      archived: documents.filter((doc) => doc.status === 'Archived').length,
    }),
    [documents],
  )

  const selectedOCRResult: OCRResult | null = ocrResultDocument
    ? {
        text: ocrResultDocument.extractedText || '',
        words: [],
        confidence: Math.max(
          0,
          Math.min(100, Number(ocrResultDocument.ocrConfidence ?? 0)),
        ),
      }
    : null

  const openOCRResult = useCallback((doc: InstitutionDocument) => {
    if (doc.status === 'deleted') return
    setOcrResultDocument(doc)
  }, [])

  const openDocument = useCallback(
    async (doc: InstitutionDocument) => {
      if (doc.status === 'deleted' || isOpening(doc.id)) return
      markOpening(doc.id, true)

      const tab = window.open('about:blank', '_blank')

      if (tab) {
        tab.opener = null
        tab.document.title = 'Opening document…'
        tab.document.body.innerHTML =
          '<p style="font-family:Arial,sans-serif;color:#475569">Opening document…</p>'
      }

      try {
        if (!tab) {
          throw new Error('Your browser blocked the new tab. Allow pop-ups and try again.')
        }

        const url = await resolveDocumentUrl(doc)
        if (!tab.closed) tab.location.href = url
        else throw new Error('The document tab was closed before it could open.')
      } catch (error) {
        if (tab && !tab.closed) tab.close()
        console.error('[DocumentManagement] View failed:', error)
        showNotice('error', `Unable to view document: ${getErrorMessage(error)}`)
      } finally {
        markOpening(doc.id, false)
      }
    },
    [isOpening, markOpening, showNotice],
  )

  const downloadDocument = useCallback(
    async (doc: InstitutionDocument) => {
      if (doc.status === 'deleted' || isBusy(doc.id)) return
      markBusy(doc.id, true)

      try {
        const url = await resolveDocumentUrl(doc)
        const response = await fetch(url)

        if (!response.ok) {
          throw new Error(`File download failed (HTTP ${response.status}).`)
        }

        const blob = await response.blob()
        const objectUrl = URL.createObjectURL(blob)
        const anchor = document.createElement('a')

        anchor.href = objectUrl
        anchor.download = doc.fileName || 'document'
        anchor.style.display = 'none'
        document.body.appendChild(anchor)
        anchor.click()
        anchor.remove()

        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500)
        showNotice('success', `Downloading ${doc.fileName || 'document'}.`)
      } catch (error) {
        console.error('[DocumentManagement] Download failed:', error)
        showNotice('error', `Unable to download document: ${getErrorMessage(error)}`)
      } finally {
        markBusy(doc.id, false)
      }
    },
    [isBusy, markBusy, showNotice],
  )

  const approveDocument = useCallback(
    async (doc: InstitutionDocument) => {
      if (doc.status === 'deleted' || isBusy(doc.id)) return

      if (doc.status !== 'Pending Verification') {
        showNotice('info', 'Only documents pending verification can be approved.')
        return
      }

      markBusy(doc.id, true)

      try {
        await updateDocumentStatus(
          doc.id,
          'Verified',
          'verified',
          userId,
          userName,
          'Document approved by department admin.',
        )

        setDocuments((current) =>
          current.map((item) =>
            item.id === doc.id
              ? {
                  ...item,
                  status: 'Verified',
                  currentStage: 'verified',
                  approvedBy: userId,
                  approvedAt: new Date().toISOString(),
                }
              : item,
          ),
        )

        showNotice('success', `${getDocumentTitle(doc)} was approved.`)
      } catch (error) {
        console.error('[DocumentManagement] Approval failed:', error)
        showNotice('error', `Approval failed: ${getErrorMessage(error)}`)
        await loadDocuments(false)
      } finally {
        markBusy(doc.id, false)
      }
    },
    [isBusy, loadDocuments, markBusy, showNotice, userId, userName],
  )

  const rejectDocument = useCallback(async () => {
    if (!dialog || dialog.type !== 'reject') return

    const doc = dialog.document
    if (doc.status === 'deleted') return

    const reason = rejectReason.trim()

    if (!reason) {
      showNotice('error', 'Please enter a reason for returning this document.')
      return
    }

    if (isBusy(doc.id)) return
    markBusy(doc.id, true)

    try {
      await updateDocumentStatus(
        doc.id,
        'Returned for Correction',
        'returned_for_correction',
        userId,
        userName,
        reason,
      )

      setDocuments((current) =>
        current.map((item) =>
          item.id === doc.id
            ? {
                ...item,
                status: 'Returned for Correction',
                currentStage: 'returned_for_correction',
              }
            : item,
        ),
      )

      setDialog(null)
      setRejectReason('')
      showNotice('warning', `${getDocumentTitle(doc)} was returned for correction.`)
    } catch (error) {
      console.error('[DocumentManagement] Return failed:', error)
      showNotice('error', `Unable to return document: ${getErrorMessage(error)}`)
      await loadDocuments(false)
    } finally {
      markBusy(doc.id, false)
    }
  }, [
    dialog, isBusy, loadDocuments, markBusy,
    rejectReason, showNotice, userId, userName,
  ])

  const changeStatus = useCallback(
    async (doc: InstitutionDocument, nextStatus: string) => {
      if (
        doc.status === 'deleted' ||
        isBusy(doc.id) ||
        nextStatus === doc.status
      ) return

      if (nextStatus === 'Archived') {
        setDialog({ type: 'archive', document: doc })
        return
      }

      if (nextStatus === 'deleted') {
        setDialog({ type: 'delete', document: doc })
        return
      }

      if (nextStatus === 'Returned for Correction') {
        setRejectReason('')
        setDialog({ type: 'reject', document: doc })
        return
      }

      if (
        nextStatus !== 'Pending Verification' &&
        nextStatus !== 'Verified'
      ) {
        showNotice('error', 'That status is not supported.')
        return
      }

      markBusy(doc.id, true)

      try {
        const nextStage =
          nextStatus === 'Pending Verification'
            ? 'awaiting_admin_confirmation'
            : 'verified'

        await updateDocumentStatus(
          doc.id,
          nextStatus,
          nextStage,
          userId,
          userName,
          `Status changed to ${nextStatus} by department admin.`,
        )

        setDocuments((current) =>
          current.map((item) =>
            item.id === doc.id
              ? { ...item, status: nextStatus, currentStage: nextStage }
              : item,
          ),
        )

        showNotice('success', `Document status changed to ${getStatusLabel(nextStatus)}.`)
      } catch (error) {
        console.error('[DocumentManagement] Status update failed:', error)
        showNotice('error', `Status update failed: ${getErrorMessage(error)}`)
        await loadDocuments(false)
      } finally {
        markBusy(doc.id, false)
      }
    },
    [isBusy, loadDocuments, markBusy, showNotice, userId, userName],
  )

  const confirmArchive = useCallback(async () => {
    if (!dialog || dialog.type !== 'archive') return

    const doc = dialog.document
    if (doc.status === 'deleted' || isBusy(doc.id)) return

    markBusy(doc.id, true)

    try {
      await archiveDocument(
        doc.id,
        ARCHIVE_RETENTION_YEARS,
        userId,
        userName,
      )

      setDocuments((current) =>
        current.map((item) =>
          item.id === doc.id
            ? {
                ...item,
                status: 'Archived',
                archivedBy: userName,
                archivedAt: new Date().toISOString(),
              }
            : item,
        ),
      )

      await writeDocumentAudit(
        'Document Archived',
        doc.id,
        getDocumentTitle(doc),
        userName,
        `Archived with a ${ARCHIVE_RETENTION_YEARS}-year retention period.`,
      )

      setDialog(null)
      showNotice(
        'success',
        `Document archived with a ${ARCHIVE_RETENTION_YEARS}-year retention period.`,
      )
    } catch (error) {
      console.error('[DocumentManagement] Archive failed:', error)
      showNotice('error', `Unable to archive document: ${getErrorMessage(error)}`)
      await loadDocuments(false)
    } finally {
      markBusy(doc.id, false)
    }
  }, [
    dialog, isBusy, loadDocuments, markBusy,
    showNotice, userId, userName,
  ])

  const confirmDelete = useCallback(async () => {
    if (!dialog || dialog.type !== 'delete') return

    const doc = dialog.document
    if (doc.status === 'deleted' || isBusy(doc.id)) return

    markBusy(doc.id, true)

    try {
      // Soft delete: keep the database record and stored file.
      await deleteDocument(doc.id, userId, userName)

      // Keep the document visible with status "In Trash".
      setDocuments((current) =>
        current.map((item) =>
          item.id === doc.id
            ? {
                ...item,
                status: 'deleted',
                currentStage: 'in_trash',
              }
            : item,
        ),
      )

      await writeDocumentAudit(
        'Document Moved to Trash',
        doc.id,
        getDocumentTitle(doc),
        userName,
        `Moved to Trash from status "${doc.status}". The stored file is retained.`,
        {
          actorUserId: userId,
          department: doc.departmentId || departmentId,
          previousStatus: doc.status,
        },
      )

      setDialog(null)
      showNotice('success', `${getDocumentTitle(doc)} was moved to Trash.`)
    } catch (error) {
      console.error('[DocumentManagement] Move to Trash failed:', error)
      showNotice('error', `Unable to move document to Trash: ${getErrorMessage(error)}`)
      await loadDocuments(false)
    } finally {
      markBusy(doc.id, false)
    }
  }, [
    dialog, isBusy, loadDocuments, markBusy,
    showNotice, userId, userName,
  ])

  const clearFilters = useCallback(() => {
    setSearch('')
    setStatusFilter('all')
  }, [])

  const sortedLabel =
    sortBy === 'newest' ? 'newest'
    : sortBy === 'oldest' ? 'oldest'
    : sortBy === 'name-asc' ? 'name A–Z'
    : sortBy === 'name-desc' ? 'name Z–A'
    : sortBy === 'size-desc' ? 'largest file'
    : 'smallest file'

  return (
    <AdminLayout>
      <div className="w-full min-w-0 bg-slate-50 text-slate-900 dark:bg-[#020618] dark:text-slate-100">
        <div className="w-full min-w-0 space-y-6">
          <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="mb-2 flex items-center gap-2 text-sm font-medium text-blue-600 dark:text-blue-400">
                <ShieldCheck size={17} /> Administration
              </div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Document Management
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-400">
                Review submissions, manage document status, and organize department records.
              </p>
              {departmentId && (
                <p className="mt-1 text-xs text-slate-500">
                  Department: {userProfile?.department || departmentId}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => void loadDocuments(false)}
              disabled={loading || refreshing}
              className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold shadow-sm transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800 sm:self-auto"
            >
              <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
              Refresh
            </button>
          </header>

          <AnimatePresence>
            {notice && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                role="status"
                className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
                  notice.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
                    : notice.type === 'warning'
                      ? 'border-orange-300 bg-orange-50 text-orange-800 dark:border-orange-800 dark:bg-orange-950/40 dark:text-orange-200'
                      : notice.type === 'error'
                        ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200'
                        : 'border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200'
                }`}
              >
                {notice.type === 'success' ? (
                  <CheckCircle size={18} className="mt-0.5 shrink-0" />
                ) : notice.type === 'warning' ? (
                  <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                ) : notice.type === 'error' ? (
                  <XCircle size={18} className="mt-0.5 shrink-0" />
                ) : (
                  <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                )}
                <p className="flex-1">{notice.message}</p>
                <button
                  type="button"
                  aria-label="Dismiss notification"
                  onClick={() => setNotice(null)}
                  className="rounded-lg p-1 opacity-70 hover:opacity-100"
                >
                  <X size={16} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            {[
              { label: 'Total documents', value: stats.total, icon: FileText, style: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200' },
              { label: 'OCR Document Review', value: ocrReviewDocuments.length, icon: Clock, style: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300' },
              { label: 'Verified', value: stats.verified, icon: CheckCircle, style: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' },
              { label: 'Returned', value: stats.returned, icon: XCircle, style: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300' },
              { label: 'Archived', value: stats.archived, icon: Archive, style: 'bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300' },
            ].map((item) => {
              const Icon = item.icon
              return (
                <div
                  key={item.label}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 sm:text-sm">
                      {item.label}
                    </span>
                    <span className={`rounded-xl p-2 ${item.style}`}>
                      <Icon size={17} />
                    </span>
                  </div>
                  <p className="mt-3 text-2xl font-bold tabular-nums">
                    {item.value}
                  </p>
                </div>
              )
            })}
          </div>

          {/* OCR Document Review */}
          {ocrReviewDocuments.length > 0 && (
            <section className="overflow-hidden rounded-2xl border border-blue-900/30 bg-white shadow-sm dark:bg-slate-900">
              <div className="border-b border-slate-200 p-4 dark:border-slate-800 sm:p-5">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={19} className="text-blue-500" />
                  <h2 className="text-lg font-bold">
                    OCR Document Review
                  </h2>
                </div>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Review submitted documents awaiting approval or correction.
                </p>
              </div>

              <div className="space-y-4 p-4 sm:p-5">
                {ocrReviewDocuments.map((doc) => {
                  const disabled = isBusy(doc.id)

                  return (
                    <div
                      key={doc.id}
                      className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                    >
                      <div className="flex items-start gap-3">
                        <div className="rounded-lg bg-blue-50 p-3 text-blue-600 dark:bg-blue-950/50">
                          <FileText size={20} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="break-words text-sm font-bold">
                            {getDocumentTitle(doc)}
                          </h3>

                          <p className="mt-1 break-all text-xs text-slate-500 dark:text-slate-400">
                            {doc.fileName}
                          </p>

                          <span className="mt-2 inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                            OCR Document Review
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-1 gap-4 rounded-lg bg-slate-50 p-4 text-sm dark:bg-slate-800/50 sm:grid-cols-2">
                        <div>
                          <p className="text-xs text-slate-500">
                            Submitted by
                          </p>
                          <p className="font-semibold">
                            {doc.uploadedBy || 'Unknown'}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-slate-500">
                            Date submitted
                          </p>
                          <p className="font-semibold">
                            {formatDate(doc.uploadedAt)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-slate-500">
                            Department
                          </p>
                          <p className="font-semibold">
                            {doc.metadata?.department || doc.departmentId}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-slate-500">
                            File size
                          </p>
                          <p className="font-semibold">
                            {formatFileSize(doc.fileSize)}
                          </p>
                        </div>

                        <div className="sm:col-span-2">
                          <p className="text-xs text-slate-500">
                            Document category
                          </p>
                          <p className="font-semibold">
                            {doc.metadata?.category || 'Uncategorized'}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => openOCRResult(doc)}
                          className="inline-flex items-center gap-2 rounded-lg border border-blue-300 px-3 py-2 text-xs font-semibold text-blue-600 disabled:opacity-50 dark:border-blue-800 dark:text-blue-400"
                        >
                          <Eye size={15} />
                          View OCR Result
                        </button>

                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => void approveDocument(doc)}
                          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                        >
                          <Check size={15} />
                          Approve
                        </button>

                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => {
                            setRejectReason('')
                            setDialog({
                              type: 'reject',
                              document: doc,
                            })
                          }}
                          className="inline-flex items-center gap-2 rounded-lg border border-rose-300 px-3 py-2 text-xs font-semibold text-rose-600 disabled:opacity-50 dark:border-rose-900 dark:text-rose-400"
                        >
                          <XCircle size={15} />
                          Return for Correction
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="border-t border-slate-200 px-4 py-3 text-xs text-slate-500 dark:border-slate-800">
                {ocrReviewDocuments.length} document(s) awaiting initial OCR review
              </div>
            </section>
          )}

          {/* Document records */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800 sm:p-5">
              <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                <div>
                  <h2 className="text-lg font-bold">Document records</h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Search and manage documents assigned to your department.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:flex">
                  <label className="relative block min-w-0 sm:min-w-64">
                    <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="search"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search documents..."
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-950"
                    />
                  </label>
                  <label className="relative block">
                    <Filter size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <select
                      value={statusFilter}
                      onChange={(event) => {
                        setStatusFilter(event.target.value as StatusFilter)
                      }}
                      className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-9 pr-9 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 sm:min-w-48"
                    >
                      {STATUS_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  </label>
                  <label className="relative block">
                    <select
                      aria-label="Sort documents"
                      value={sortBy}
                      onChange={(event) => setSortBy(event.target.value as SortOption)}
                      className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white px-3 pr-9 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 sm:min-w-44"
                    >
                      <option value="newest">Newest first</option>
                      <option value="oldest">Oldest first</option>
                      <option value="name-asc">Name A–Z</option>
                      <option value="name-desc">Name Z–A</option>
                      <option value="size-desc">Largest file</option>
                      <option value="size-asc">Smallest file</option>
                    </select>
                    <ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  </label>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Showing {filteredDocuments.length} of {documents.length} documents
                </span>
                {(search || statusFilter !== 'all') && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            </div>

            {loading ? (
              <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-8">
                <Loader2 size={28} className="animate-spin text-blue-600" />
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Loading document records...
                </p>
              </div>
            ) : filteredDocuments.length === 0 ? (
              <div className="flex min-h-64 flex-col items-center justify-center p-8 text-center">
                <div className="mb-4 rounded-2xl bg-slate-100 p-4 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  <File size={30} />
                </div>
                <h3 className="font-semibold">No documents found</h3>
                <p className="mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
                  {search || statusFilter !== 'all'
                    ? 'Try changing your search or filters.'
                    : 'There are no documents available for this department yet.'}
                </p>
                {(search || statusFilter !== 'all') && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="mt-4 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    Reset filters
                  </button>
                )}
              </div>
            ) : (
              <>
                {/* Desktop table */}
                <div className="hidden overflow-x-auto lg:block">
                  <table className="w-full min-w-[1050px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950/70 dark:text-slate-400">
                      <tr>
                        <th className="px-5 py-4 font-semibold">Document</th>
                        <th className="px-4 py-4 font-semibold">Department</th>
                        <th className="px-4 py-4 font-semibold">Submitted</th>
                        <th className="px-4 py-4 font-semibold">File size</th>
                        <th className="px-4 py-4 font-semibold">Status</th>
                        <th className="px-4 py-4 font-semibold">Change status</th>
                        <th className="px-4 py-4 text-right font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredDocuments.map((doc) => {
                        const inTrash = doc.status === 'deleted'
                        const disabled = inTrash || isBusy(doc.id)
                        return (
                          <tr
                            key={doc.id}
                            className={`transition ${
                              inTrash
                                ? 'bg-slate-50/70 dark:bg-slate-800/20'
                                : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/30'
                            }`}
                          >
                            <td className="max-w-sm px-5 py-4">
                              <div className="flex min-w-0 items-center gap-3">
                                <div className="shrink-0 rounded-xl bg-blue-50 p-2.5 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                                  <FileText size={20} />
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate font-semibold" title={getDocumentTitle(doc)}>
                                    {getDocumentTitle(doc)}
                                  </p>
                                  <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400" title={doc.fileName}>
                                    {doc.fileName}
                                  </p>
                                  {inTrash && (
                                    <p className="mt-1 text-xs text-slate-500">
                                      Actions unavailable while in Trash
                                    </p>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-4 text-slate-600 dark:text-slate-300">
                              {doc.metadata?.department || doc.departmentId || '—'}
                            </td>
                            <td className="whitespace-nowrap px-4 py-4 text-slate-600 dark:text-slate-300">
                              {formatDate(doc.uploadedAt)}
                            </td>
                            <td className="whitespace-nowrap px-4 py-4 text-slate-600 dark:text-slate-300">
                              {formatFileSize(doc.fileSize)}
                            </td>
                            <td className="px-4 py-4">
                              <StatusBadge status={doc.status} />
                            </td>
                            <td className="px-4 py-4">
                              <select
                                aria-label={`Change status for ${doc.fileName}`}
                                value={doc.status}
                                disabled={disabled}
                                onChange={(event) => void changeStatus(doc, event.target.value)}
                                className="max-w-48 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950"
                              >
                                {inTrash && <option value="deleted">In Trash</option>}
                                <option value="Pending Verification">Pending Verification</option>
                                <option value="Verified">Verified</option>
                                <option value="Returned for Correction">Returned for Correction</option>
                                <option value="Archived">Archived</option>
                              </select>
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex items-center justify-end gap-1">
                                <IconButton
                                  title={inTrash ? 'Unavailable: In Trash' : 'View document'}
                                  disabled={disabled || isOpening(doc.id)}
                                  onClick={() => void openDocument(doc)}
                                  variant="primary"
                                >
                                  {isOpening(doc.id)
                                    ? <Loader2 size={17} className="animate-spin" />
                                    : <Eye size={17} />}
                                </IconButton>
                                <IconButton
                                  title={inTrash ? 'Unavailable: In Trash' : 'Download document'}
                                  disabled={disabled}
                                  onClick={() => void downloadDocument(doc)}
                                >
                                  <Download size={17} />
                                </IconButton>
                                {doc.status === 'Pending Verification' && (
                                <>
                                  {shouldShowOCRDocumentReview(doc) && (
                                    <IconButton
                                      title="OCR Document Review"
                                      disabled={disabled}
                                      onClick={() => openOCRResult(doc)}
                                      variant="primary"
                                    >
                                      <FileText size={17} />
                                    </IconButton>
                                  )}
                                    <IconButton
                                      title="Approve document"
                                      disabled={disabled}
                                      onClick={() => void approveDocument(doc)}
                                      variant="success"
                                    >
                                      <Check size={17} />
                                    </IconButton>
                                    <IconButton
                                      title="Return for correction"
                                      disabled={disabled}
                                      onClick={() => {
                                        setRejectReason('')
                                        setDialog({ type: 'reject', document: doc })
                                      }}
                                      variant="danger"
                                    >
                                      <XCircle size={17} />
                                    </IconButton>
                                  </>
                                )}
                                <IconButton
                                  title={inTrash ? 'Already in Trash' : 'Move to Trash'}
                                  disabled={disabled}
                                  onClick={() => setDialog({ type: 'delete', document: doc })}
                                  variant="danger"
                                >
                                  <Trash2 size={17} />
                                </IconButton>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile and tablet cards */}
                <div className="divide-y divide-slate-100 dark:divide-slate-800 lg:hidden">
                  {filteredDocuments.map((doc) => {
                    const inTrash = doc.status === 'deleted'
                    const disabled = inTrash || isBusy(doc.id)
                    return (
                      <article key={doc.id} className="space-y-4 p-4 sm:p-5">
                        <div className="flex items-start gap-3">
                          <div className="shrink-0 rounded-xl bg-blue-50 p-3 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                            <FileText size={22} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="break-words font-bold">
                              {getDocumentTitle(doc)}
                            </h3>
                            <p className="mt-1 break-all text-xs text-slate-500 dark:text-slate-400">
                              {doc.fileName}
                            </p>
                            <div className="mt-2">
                              <StatusBadge status={doc.status} />
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/50">
                          <div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">Department</p>
                            <p className="mt-1 break-words font-semibold">
                              {doc.metadata?.department || doc.departmentId || '—'}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">File size</p>
                            <p className="mt-1 font-semibold">
                              {formatFileSize(doc.fileSize)}
                            </p>
                          </div>
                          <div className="col-span-2">
                            <p className="text-xs text-slate-500 dark:text-slate-400">Submitted</p>
                            <p className="mt-1 font-semibold">
                              {formatDate(doc.uploadedAt)}
                            </p>
                          </div>
                        </div>

                        {inTrash ? (
                          <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
                            <Trash2 size={16} className="shrink-0" />
                            This document is in Trash. All actions are unavailable until it is restored from the Trash module.
                          </div>
                        ) : (
                          <>
                            <label className="block">
                              <span className="mb-1.5 block text-xs font-semibold text-slate-500 dark:text-slate-400">
                                Change status
                              </span>
                              <select
                                value={doc.status}
                                disabled={disabled}
                                onChange={(event) => void changeStatus(doc, event.target.value)}
                                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950"
                              >
                                <option value="Pending Verification">Pending Verification</option>
                                <option value="Verified">Verified</option>
                                <option value="Returned for Correction">Returned for Correction</option>
                                <option value="Archived">Archived</option>
                              </select>
                            </label>
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={disabled || isOpening(doc.id)}
                                onClick={() => void openDocument(doc)}
                                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-blue-700 disabled:opacity-40 dark:border-slate-700 dark:text-blue-300"
                              >
                                <Eye size={16} /> View
                              </button>
                              <button
                                type="button"
                                disabled={disabled}
                                onClick={() => void downloadDocument(doc)}
                                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold disabled:opacity-40 dark:border-slate-700"
                              >
                                <Download size={16} /> Download
                              </button>
                              {doc.status === 'Pending Verification' && (
                                <>
                                  {shouldShowOCRDocumentReview(doc) && (
                                    <button
                                      type="button"
                                      disabled={disabled}
                                      onClick={() => openOCRResult(doc)}
                                      className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-blue-200 px-3 py-2 text-sm font-semibold text-blue-700 disabled:opacity-40 dark:border-blue-800 dark:text-blue-300"
                                    >
                                      <FileText size={16} /> OCR Document Review
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    disabled={disabled}
                                    onClick={() => void approveDocument(doc)}
                                    className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-emerald-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-40"
                                  >
                                    <Check size={16} /> Approve
                                  </button>
                                  <button
                                    type="button"
                                    disabled={disabled}
                                    onClick={() => {
                                      setRejectReason('')
                                      setDialog({ type: 'reject', document: doc })
                                    }}
                                    className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-700 disabled:opacity-40 dark:border-rose-900 dark:text-rose-300"
                                  >
                                    <XCircle size={16} /> Return
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                disabled={disabled}
                                onClick={() => setDialog({ type: 'delete', document: doc })}
                                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-700 disabled:opacity-40 dark:border-rose-900 dark:text-rose-300"
                              >
                                <Trash2 size={16} /> Move to Trash
                              </button>
                            </div>
                          </>
                        )}
                      </article>
                    )
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 sm:px-5">
                  <span>{filteredDocuments.length} document(s)</span>
                  <span>Sorted by {sortedLabel}</span>
                </div>
              </>
            )}
          </section>
        </div>

        {/* Confirmation dialogs */}
        <AnimatePresence>
          {dialog?.type === 'archive' && (
            <ConfirmDialog
              title="Archive document?"
              description={`Archive "${getDocumentTitle(dialog.document)}" with a ${ARCHIVE_RETENTION_YEARS}-year retention period?`}
              confirmLabel="Archive Document"
              busy={isBusy(dialog.document.id)}
              onConfirm={() => void confirmArchive()}
              onCancel={() => setDialog(null)}
            />
          )}

          {dialog?.type === 'delete' && (
            <ConfirmDialog
              title="Move document to Trash?"
              description={`Move "${getDocumentTitle(dialog.document)}" to Trash? It will remain visible in Document Management with the status "In Trash", but all actions will be disabled until it is restored. The document will not be permanently deleted.`}
              confirmLabel="Move to Trash"
              danger
              busy={isBusy(dialog.document.id)}
              onConfirm={() => void confirmDelete()}
              onCancel={() => setDialog(null)}
            />
          )}

          {dialog?.type === 'reject' && (
            <div
              className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
              onMouseDown={(event) => {
                if (
                  event.target === event.currentTarget &&
                  !isBusy(dialog.document.id)
                ) {
                  setDialog(null)
                }
              }}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.97, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: 8 }}
                role="dialog"
                aria-modal="true"
                aria-labelledby="reject-dialog-title"
                className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                  <AlertTriangle size={23} />
                </div>
                <h2
                  id="reject-dialog-title"
                  className="text-lg font-bold text-slate-900 dark:text-white"
                >
                  Return document for correction?
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  Explain what needs to be corrected in "{getDocumentTitle(dialog.document)}".
                </p>
                <label className="mt-4 block">
                  <span className="mb-2 block text-sm font-semibold">
                    Reason for correction
                  </span>
                  <textarea
                    value={rejectReason}
                    onChange={(event) => setRejectReason(event.target.value)}
                    rows={4}
                    placeholder="Describe the corrections required..."
                    disabled={isBusy(dialog.document.id)}
                    className="w-full resize-y rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950"
                  />
                </label>
                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    disabled={isBusy(dialog.document.id)}
                    onClick={() => {
                      setDialog(null)
                      setRejectReason('')
                    }}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold dark:border-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isBusy(dialog.document.id) || !rejectReason.trim()}
                    onClick={() => void rejectDocument()}
                    className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isBusy(dialog.document.id)
                      ? <Loader2 size={16} className="animate-spin" />
                      : <ArrowDown size={16} />}
                    Return for Correction
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* OCR Result modal */}
        <AnimatePresence>
          {ocrResultDocument && selectedOCRResult && (
            <div
              className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-slate-950/70 p-3 backdrop-blur-sm sm:p-6"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                  setOcrResultDocument(null)
                }
              }}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.97, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: 10 }}
                className="my-auto w-full max-w-5xl"
                role="dialog"
                aria-modal="true"
                aria-label="OCR Document Result"
              >
                <OCRResultPanel
                  fileName={ocrResultDocument.fileName}
                  result={selectedOCRResult}
                  metadata={ocrResultDocument.metadata}
                  onDismiss={() => setOcrResultDocument(null)}
                />
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </AdminLayout>
  )
}