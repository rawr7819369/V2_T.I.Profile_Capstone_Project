import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertCircle,
  Calendar,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  FileText,
  FolderOpen,
  History,
  Pencil,
  RefreshCw,
  RotateCcw,
  Search,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import StaffLayout from '../../layouts/StaffLayout'
import {
  deleteDocument,
  getUserDocuments,
  subscribeToUserDocuments,
  updateDocumentMetadata,
  updateDocumentStatus,
  type InstitutionDocument,
} from '../../supabase/documents'
import { supabase, STORAGE_BUCKET } from '../../supabase/config'
import { useAuthContext } from '../../context/AuthContext'
import { normalizeDepartmentId } from '../../utils/department'

type FilterStatus =
  | 'all'
  | 'draft'
  | 'Pending Verification'
  | 'Verified'
  | 'Returned for Correction'
  | 'Archived'

type UnknownRecord = Record<string, unknown>

interface TrackingEvent {
  action: string
  performedBy: string
  performedAt: string
  details: string
}

interface StaffFolder {
  id: string
  name: string
  department_id: string
  created_by: string
}

const DOCUMENTS_PER_PAGE = 10

function asRecord(value: unknown): UnknownRecord {
  return value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value)
    ? (value as UnknownRecord)
    : {}
}

function asText(value: unknown): string {
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number') return String(value)
  return ''
}

function firstText(...values: unknown[]): string {
  for (const value of values) {
    const text = asText(value)
    if (text) return text
  }

  return ''
}

function safeMillis(value: string | null | undefined): number {
  if (!value) return 0

  const timestamp = new Date(value).getTime()
  return Number.isNaN(timestamp) ? 0 : timestamp
}

function formatDate(value: string | null | undefined): string {
  const timestamp = safeMillis(value)

  return timestamp
    ? new Date(timestamp).toLocaleDateString()
    : 'Unknown date'
}

function formatDateTime(value: string): string {
  const timestamp = safeMillis(value)

  return timestamp
    ? new Date(timestamp).toLocaleString()
    : 'Date unavailable'
}

function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 Bytes'

  const sizes = ['Bytes', 'KB', 'MB', 'GB']

  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    sizes.length - 1,
  )

  const size =
    Math.round((bytes / Math.pow(1024, index)) * 100) / 100

  return `${size} ${sizes[index]}`
}

function getStatusColor(status: string | undefined): string {
  switch (status) {
    case 'draft':
      return 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'

    case 'Pending Verification':
      return 'bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300'

    case 'Verified':
      return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300'

    case 'Returned for Correction':
      return 'bg-rose-100 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300'

    case 'Archived':
      return 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'

    default:
      return 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
  }
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'An unexpected error occurred.'
}

function isOCRDocument(doc: InstitutionDocument): boolean {
  return Boolean(
    doc.ocrProcessed ||
      doc.extractedText?.trim() ||
      doc.ocrConfidence != null,
  )
}

function getDocumentTitle(doc: InstitutionDocument): string {
  return (
    doc.metadata?.title ||
    doc.fileName ||
    'Untitled Document'
  )
}

function getDocumentCategory(doc: InstitutionDocument): string {
  return doc.metadata?.category || 'Uncategorized'
}

function getDocumentTags(doc: InstitutionDocument): string[] {
  return Array.isArray(doc.metadata?.tags)
    ? doc.metadata.tags
    : []
}

function normalizeFolderDepartment(value: string): string {
  return value.split('(')[0].trim().toLowerCase()
}

function getTrackingHistory(
  doc: InstitutionDocument,
): TrackingEvent[] {
  const documentRecord = doc as unknown as UnknownRecord

  const trackingValue =
    doc.tracking_history ??
    documentRecord.trackingHistory

  const rawEntries = Array.isArray(trackingValue)
    ? trackingValue
    : Array.isArray(asRecord(trackingValue).history)
      ? (asRecord(trackingValue).history as unknown[])
      : []

  const events: TrackingEvent[] = []

  const appendEntry = (value: unknown) => {
    const entry = asRecord(value)

    const detailsValue =
      entry.details ??
      entry.reason ??
      entry.message

    const detailsRecord = asRecord(detailsValue)

    const details =
      typeof detailsValue === 'string'
        ? detailsValue
        : firstText(
            detailsRecord.reason,
            detailsRecord.message,
            detailsRecord.description,
            detailsRecord.feedback,
            entry.reason,
          )

    const action = firstText(
      entry.action,
      entry.type,
      entry.event,
      entry.status,
      entry.newStatus,
      entry.new_status,
    )

    if (!action) return

    events.push({
      action,
      performedBy:
        firstText(
          entry.performedBy,
          entry.performed_by,
          entry.actorName,
          entry.actor_name,
          entry.userName,
          entry.user_name,
          entry.adminName,
        ) || 'System / Unknown',
      performedAt: firstText(
        entry.performedAt,
        entry.performed_at,
        entry.timestamp,
        entry.createdAt,
        entry.created_at,
        entry.date,
      ),
      details,
    })
  }

  for (const rawEntry of rawEntries) {
    const entry = asRecord(rawEntry)

    if (Array.isArray(entry.history)) {
      for (const nestedEntry of entry.history) {
        appendEntry(nestedEntry)
      }
    } else {
      appendEntry(rawEntry)
    }
  }

  return events.sort(
    (a, b) =>
      safeMillis(b.performedAt) -
      safeMillis(a.performedAt),
  )
}

function formatTrackingAction(action: string): string {
  return action
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\b\w/g, character => character.toUpperCase())
}

async function downloadDocumentBlob(
  storagePath: string,
  fileName: string,
): Promise<Blob> {
  const normalizedPath = storagePath.trim()

  if (!normalizedPath) {
    throw new Error(
      'This document does not have a valid storage path.',
    )
  }

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .download(normalizedPath)

  if (error) throw new Error(error.message)

  if (!data) {
    throw new Error(
      'Supabase did not return the document file.',
    )
  }

  const isPdf =
    fileName.toLowerCase().endsWith('.pdf') ||
    data.type.toLowerCase().includes('pdf')

  if (isPdf && data.type !== 'application/pdf') {
    return new Blob([data], {
      type: 'application/pdf',
    })
  }

  return data
}

export default function StaffDocumentManagement() {
  const navigate = useNavigate()
  const { userProfile } = useAuthContext()

  const [documents, setDocuments] =
    useState<InstitutionDocument[]>([])

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [searchQuery, setSearchQuery] = useState('')

  const [statusFilter, setStatusFilter] =
    useState<FilterStatus>('all')

  const [submittingDocumentId, setSubmittingDocumentId] =
    useState<string | null>(null)

  const [openingDocumentId, setOpeningDocumentId] =
    useState<string | null>(null)

  const [downloadingDocumentId, setDownloadingDocumentId] =
    useState<string | null>(null)

  const [trackingDocumentId, setTrackingDocumentId] =
    useState<string | null>(null)

  const [moveDocument, setMoveDocument] =
    useState<InstitutionDocument | null>(null)

  const [staffFolders, setStaffFolders] =
    useState<StaffFolder[]>([])

  const [selectedFolderId, setSelectedFolderId] =
    useState('')

  const [loadingFolders, setLoadingFolders] =
    useState(false)

  const [movingDocument, setMovingDocument] =
    useState(false)

  const [trashingDocumentId, setTrashingDocumentId] =
    useState<string | null>(null)

  const [trashConfirmationDocument, setTrashConfirmationDocument] =
  useState<InstitutionDocument | null>(null)

  const [currentPage, setCurrentPage] = useState(1)

  const departmentId = useMemo(() => {
    if (!userProfile?.department) return undefined

    return normalizeDepartmentId(userProfile.department)
  }, [userProfile?.department])

  const folderDepartmentId = useMemo(() => {
    return normalizeFolderDepartment(
      userProfile?.department ?? '',
    )
  }, [userProfile?.department])

  useEffect(() => {
    if (!userProfile?.uid) {
      setDocuments([])
      setLoading(false)
      return
    }

    let cancelled = false

    setLoading(true)
    setErrorMessage('')

    const unsubscribe = subscribeToUserDocuments(
      userProfile.uid,
      nextDocuments => {
        if (cancelled) return

        setDocuments(nextDocuments)
        setLoading(false)
      },
      departmentId,
    )

    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [userProfile?.uid, departmentId])

  const filteredDocs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    return documents
      .filter(doc => {
        if (
          statusFilter !== 'all' &&
          doc.status !== statusFilter
        ) {
          return false
        }

        if (!query) return true

        const title =
          doc.metadata?.title?.toLowerCase() || ''

        const fileName =
          doc.fileName?.toLowerCase() || ''

        const extractedText =
          doc.extractedText?.toLowerCase() || ''

        const category =
          doc.metadata?.category?.toLowerCase() || ''

        const tags = getDocumentTags(doc)

        return (
          title.includes(query) ||
          fileName.includes(query) ||
          extractedText.includes(query) ||
          category.includes(query) ||
          tags.some(tag =>
            tag.toLowerCase().includes(query),
          )
        )
      })
      .sort(
        (a, b) =>
          safeMillis(b.uploadedAt) -
          safeMillis(a.uploadedAt),
      )
  }, [documents, searchQuery, statusFilter])

  const totalPages = Math.ceil(
    filteredDocs.length / DOCUMENTS_PER_PAGE,
  )

  const paginatedDocs = useMemo(() => {
    const start =
      (currentPage - 1) * DOCUMENTS_PER_PAGE

    return filteredDocs.slice(
      start,
      start + DOCUMENTS_PER_PAGE,
    )
  }, [filteredDocs, currentPage])

  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery, statusFilter])

  useEffect(() => {
    if (
      totalPages > 0 &&
      currentPage > totalPages
    ) {
      setCurrentPage(totalPages)
    }
  }, [currentPage, totalPages])

  const trackingDocument = useMemo(
    () =>
      documents.find(
        doc => doc.id === trackingDocumentId,
      ) ?? null,
    [documents, trackingDocumentId],
  )

  const trackingEvents = useMemo(
    () =>
      trackingDocument
        ? getTrackingHistory(trackingDocument)
        : [],
    [trackingDocument],
  )

  const availableFolders = useMemo(() => {
    if (!moveDocument) return []

    const currentCategory = getDocumentCategory(
      moveDocument,
    )
      .trim()
      .toLowerCase()

    return staffFolders.filter(
      folder =>
        folder.name.trim().toLowerCase() !==
        currentCategory,
    )
  }, [staffFolders, moveDocument])

  const getPageNumbers = (): (number | string)[] => {
    if (totalPages <= 7) {
      return Array.from(
        { length: totalPages },
        (_, index) => index + 1,
      )
    }

    if (currentPage <= 4) {
      return [
        1,
        2,
        3,
        4,
        5,
        'ellipsis',
        totalPages,
      ]
    }

    if (currentPage >= totalPages - 3) {
      return [
        1,
        'ellipsis',
        totalPages - 4,
        totalPages - 3,
        totalPages - 2,
        totalPages - 1,
        totalPages,
      ]
    }

    return [
      1,
      'ellipsis',
      currentPage - 1,
      currentPage,
      currentPage + 1,
      'ellipsis-end',
      totalPages,
    ]
  }

  const goToPage = (page: number) => {
    if (
      page < 1 ||
      page > totalPages ||
      page === currentPage
    ) {
      return
    }

    setCurrentPage(page)

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  const totalDocuments = documents.length

  const draftDocuments = documents.filter(
    doc => doc.status === 'draft',
  ).length

  const pendingDocuments = documents.filter(
    doc => doc.status === 'Pending Verification',
  ).length

  const verifiedDocuments = documents.filter(
    doc => doc.status === 'Verified',
  ).length

  const isOwnedByStaff = (
    doc: InstitutionDocument,
  ): boolean => {
    return Boolean(
      userProfile?.uid &&
        doc.uploadedByUid === userProfile.uid,
    )
  }

  const refreshDocuments = async () => {
    if (!userProfile?.uid) return

    const refreshedDocuments = await getUserDocuments(
      userProfile.uid,
      departmentId,
    )

    setDocuments(refreshedDocuments)
  }

  const handleRefresh = async () => {
    if (!userProfile?.uid) return

    setRefreshing(true)
    setErrorMessage('')
    setSuccessMessage('')

    try {
      await refreshDocuments()
    } catch (error) {
      console.error(
        '[StaffDocumentManagement] Refresh error:',
        error,
      )

      setErrorMessage(
        `Unable to refresh your documents: ${getErrorMessage(error)}`,
      )
    } finally {
      setRefreshing(false)
    }
  }

  const handleSubmitForReview = async (
    doc: InstitutionDocument,
  ) => {
    if (!userProfile?.uid) return

    const canSubmit =
      isOwnedByStaff(doc) &&
      (doc.status === 'draft' ||
        doc.status === 'Returned for Correction')

    if (!canSubmit || submittingDocumentId) return

    const isResubmission =
      doc.status === 'Returned for Correction'

    const confirmed = window.confirm(
      isResubmission
        ? 'Resubmit this corrected document to your Department Admin for verification? Make sure you have saved your corrections in OCR Review first.'
        : 'Submit this document for Department Admin verification?',
    )

    if (!confirmed) return

    setSubmittingDocumentId(doc.id)
    setErrorMessage('')
    setSuccessMessage('')

    try {
      await updateDocumentStatus(
        doc.id,
        'Pending Verification',
        isResubmission
          ? 'staff_ocr_confirmed'
          : 'staff_review',
        userProfile.uid,
        userProfile.fullName,
        isResubmission
          ? 'Corrected document resubmitted for admin verification.'
          : 'Document submitted for admin verification.',
      )

      await refreshDocuments()

      setSuccessMessage(
        isResubmission
          ? 'Document successfully resubmitted for verification.'
          : 'Document successfully submitted for verification.',
      )
    } catch (error) {
      console.error(
        '[StaffDocumentManagement] Submission error:',
        error,
      )

      setErrorMessage(
        `Unable to ${
          isResubmission ? 'resubmit' : 'submit'
        } document: ${getErrorMessage(error)}`,
      )
    } finally {
      setSubmittingDocumentId(null)
    }
  }

  const handleEditInOCRReview = (
    doc: InstitutionDocument,
  ) => {
    const eligibleStatus =
      doc.status === 'draft' ||
      doc.status === 'Returned for Correction'

    if (!eligibleStatus || !isOwnedByStaff(doc)) {
      return
    }

    if (!isOCRDocument(doc)) {
      setErrorMessage(
        'This document does not have OCR information available for editing.',
      )
      return
    }

    navigate(
      `/staff/ocr-review?documentId=${encodeURIComponent(
        doc.id,
      )}`,
    )
  }

  const handleView = async (
    doc: InstitutionDocument,
  ) => {
    if (openingDocumentId) return

    setOpeningDocumentId(doc.id)
    setErrorMessage('')

    const previewWindow = window.open(
      'about:blank',
      '_blank',
    )

    if (previewWindow) {
      previewWindow.opener = null
    }

    try {
      if (!userProfile?.uid) {
        throw new Error(
          'You must be signed in to view documents.',
        )
      }

      if (!previewWindow || previewWindow.closed) {
        throw new Error(
          'Your browser blocked the document preview. Allow pop-ups for this website and try again.',
        )
      }

      const blob = await downloadDocumentBlob(
        doc.storagePath,
        doc.fileName || 'document.pdf',
      )

      if (previewWindow.closed) return

      const blobUrl = URL.createObjectURL(blob)

      previewWindow.location.replace(blobUrl)
    } catch (error) {
      if (previewWindow && !previewWindow.closed) {
        previewWindow.close()
      }

      console.error(
        '[StaffDocumentManagement] View error:',
        error,
      )

      setErrorMessage(
        `Unable to view document: ${getErrorMessage(error)}`,
      )
    } finally {
      setOpeningDocumentId(null)
    }
  }

  const handleDownload = async (
    doc: InstitutionDocument,
  ) => {
    if (downloadingDocumentId) return

    setDownloadingDocumentId(doc.id)
    setErrorMessage('')

    try {
      if (!userProfile?.uid) {
        throw new Error(
          'You must be signed in to download documents.',
        )
      }

      const blob = await downloadDocumentBlob(
        doc.storagePath,
        doc.fileName || 'document',
      )

      const blobUrl = URL.createObjectURL(blob)
      const anchor = document.createElement('a')

      try {
        anchor.href = blobUrl
        anchor.download = doc.fileName || 'document'
        anchor.style.display = 'none'

        document.body.appendChild(anchor)
        anchor.click()
      } finally {
        anchor.remove()

        window.setTimeout(() => {
          URL.revokeObjectURL(blobUrl)
        }, 60_000)
      }
    } catch (error) {
      console.error(
        '[StaffDocumentManagement] Download error:',
        error,
      )

      setErrorMessage(
        `Unable to download document: ${getErrorMessage(error)}`,
      )
    } finally {
      setDownloadingDocumentId(null)
    }
  }

  // =========================================================
  // MOVE TO FOLDER
  // =========================================================

  const handleOpenMoveToFolder = async (
    doc: InstitutionDocument,
  ) => {
    if (
      !userProfile?.uid ||
      !isOwnedByStaff(doc) ||
      doc.status !== 'Verified'
    ) {
      setErrorMessage(
        'Only your own Verified documents can be moved to folders.',
      )
      return
    }

    if (!folderDepartmentId) {
      setErrorMessage(
        'Your department information is unavailable.',
      )
      return
    }

    setMoveDocument(doc)
    setSelectedFolderId('')
    setStaffFolders([])
    setLoadingFolders(true)
    setErrorMessage('')
    setSuccessMessage('')

    try {
      const { data, error } = await supabase
        .from('document_folders')
        .select(
          'id, name, department_id, created_by',
        )
        .eq('created_by', userProfile.uid)
        .eq('department_id', folderDepartmentId)
        .eq('is_deleted', false)
        .order('name')

      if (error) throw error

      setStaffFolders(data ?? [])
    } catch (error) {
      console.error(
        '[StaffDocumentManagement] Load folders error:',
        error,
      )

      setErrorMessage(
        `Unable to load folders: ${getErrorMessage(error)}`,
      )

      setMoveDocument(null)
    } finally {
      setLoadingFolders(false)
    }
  }

  const handleMoveToFolder = async () => {
    if (
      !moveDocument ||
      !selectedFolderId ||
      !userProfile?.uid ||
      !folderDepartmentId ||
      movingDocument
    ) {
      return
    }

    setMovingDocument(true)
    setErrorMessage('')
    setSuccessMessage('')

    try {
      if (
        !isOwnedByStaff(moveDocument) ||
        moveDocument.status !== 'Verified'
      ) {
        throw new Error(
          'Only your own Verified documents can be moved.',
        )
      }

      // Verify that the destination folder still exists,
      // is active, and belongs to this Staff account.

      const { data: folder, error: folderError } =
        await supabase
          .from('document_folders')
          .select(
            'id, name, department_id, created_by',
          )
          .eq('id', selectedFolderId)
          .eq('created_by', userProfile.uid)
          .eq(
            'department_id',
            folderDepartmentId,
          )
          .eq('is_deleted', false)
          .maybeSingle()

      if (folderError) throw folderError

      if (!folder) {
        throw new Error(
          'The selected folder is unavailable or does not belong to your account.',
        )
      }

      if (
        folder.name.trim().toLowerCase() ===
        getDocumentCategory(moveDocument)
          .trim()
          .toLowerCase()
      ) {
        throw new Error(
          'This document is already in the selected folder.',
        )
      }

      // Verify that the document is still owned by this
      // Staff account and remains Verified.

      const { data: currentDocument, error: documentError } =
        await supabase
          .from('documents')
          .select(
            'id, status, uploaded_by_uid, department_id',
          )
          .eq('id', moveDocument.id)
          .eq('uploaded_by_uid', userProfile.uid)
          .eq('status', 'Verified')
          .maybeSingle()

      if (documentError) throw documentError

      if (!currentDocument) {
        throw new Error(
          'This document is no longer eligible to be moved.',
        )
      }

      if (
        normalizeFolderDepartment(
          currentDocument.department_id ?? '',
        ) !== folderDepartmentId
      ) {
        throw new Error(
          'The document does not belong to your department.',
        )
      }

      // Staff Folder Management groups documents
      // using metadata.category. Keep that behavior.

      await updateDocumentMetadata(
        moveDocument.id,
        {
          category: folder.name,
        },
        userProfile.uid,
      )

      await refreshDocuments()

      setSuccessMessage(
        `"${getDocumentTitle(
          moveDocument,
        )}" was moved to "${folder.name}".`,
      )

      setMoveDocument(null)
      setSelectedFolderId('')
      setStaffFolders([])
    } catch (error) {
      console.error(
        '[StaffDocumentManagement] Move to folder error:',
        error,
      )

      setErrorMessage(
        `Unable to move document: ${getErrorMessage(error)}`,
      )
    } finally {
      setMovingDocument(false)
    }
  }

  // =========================================================
  // MOVE TO TRASH + AUDIT LOG
  // =========================================================

  const handleOpenTrashConfirmation = (doc: InstitutionDocument) => {
    if (!userProfile?.uid || trashingDocumentId) return

    if (!isOwnedByStaff(doc)) {
      setErrorMessage('You can only move your own documents to Trash.')
      return
    }

    if (doc.status === 'deleted') return
    setErrorMessage('')
    setSuccessMessage('')
    setTrashConfirmationDocument(doc)
  }

  const handleCloseTrashConfirmation = () => {
    if (!trashingDocumentId) setTrashConfirmationDocument(null)
  }

  const recordDocumentTrashAudit = async (
    doc: InstitutionDocument,
    previousStatus: string,
  ) => {
    if (!userProfile?.uid) throw new Error('User session unavailable.')

    const { error } = await supabase.from('audit_logs').insert({
      action: 'Document Moved to Trash',
      actor: userProfile.fullName || 'Staff User',
      target: getDocumentTitle(doc),
      category: 'Document Management',
      department: userProfile.department || '',
      timestamp: new Date().toISOString(),
      metadata: {
        documentId: doc.id,
        fileName: doc.fileName,
        documentTitle: getDocumentTitle(doc),
        actorUid: userProfile.uid,
        actorRole: 'staff',
        previousStatus,
        newStatus: 'deleted',
        operation: 'move_to_trash',
      },
    })

    if (error) throw error
  }

  const handleMoveToTrash = async () => {
    const doc = trashConfirmationDocument
    if (!doc || !userProfile?.uid || trashingDocumentId) return

    if (!isOwnedByStaff(doc)) {
      setTrashConfirmationDocument(null)
      setErrorMessage('You can only move your own documents to Trash.')
      return
    }

    setTrashingDocumentId(doc.id)
    setErrorMessage('')
    setSuccessMessage('')

    try {
      const { data: currentDocument, error } = await supabase
        .from('documents')
        .select('id, status, uploaded_by_uid, department_id')
        .eq('id', doc.id)
        .eq('uploaded_by_uid', userProfile.uid)
        .neq('status', 'deleted')
        .maybeSingle()

      if (error) throw error
      if (!currentDocument) {
        throw new Error(
          'This document is no longer available or does not belong to your account.',
        )
      }

      if (
        normalizeFolderDepartment(currentDocument.department_id ?? '') !==
        folderDepartmentId
      ) {
        throw new Error('This document does not belong to your department.')
      }

      const previousStatus = currentDocument.status

      // Soft-delete the document. Original status remains in trash metadata.
      await deleteDocument(doc.id, userProfile.uid, userProfile.fullName)

      setTrashConfirmationDocument(null)
      setSuccessMessage(
        `"${getDocumentTitle(doc)}" was moved to Trash successfully. You can restore it from Staff Trash.`,
      )

      // Audit failure must not incorrectly report that deletion failed.
      try {
        await recordDocumentTrashAudit(doc, previousStatus)
      } catch (auditError) {
        console.error(
          '[StaffDocumentManagement] Trash audit log error:',
          auditError,
        )
        setErrorMessage(
          'The document was moved to Trash, but its audit log could not be recorded. Please contact your administrator.',
        )
      }

      try {
        await refreshDocuments()
      } catch (refreshError) {
        console.error(
          '[StaffDocumentManagement] Refresh after trash error:',
          refreshError,
        )
      }
    } catch (error) {
      console.error('[StaffDocumentManagement] Move to Trash error:', error)
      setErrorMessage(
        `Unable to move document to Trash: ${getErrorMessage(error)}`,
      )
    } finally {
      setTrashingDocumentId(null)
    }
  }

  const firstVisibleDocument =
    filteredDocs.length > 0
      ? (currentPage - 1) * DOCUMENTS_PER_PAGE + 1
      : 0

  const lastVisibleDocument = Math.min(
    currentPage * DOCUMENTS_PER_PAGE,
    filteredDocs.length,
  )

  return (
    <StaffLayout>
      <div className="space-y-6">
        {/* HEADER */}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
              My Documents
            </h1>

            <p className="text-slate-600 dark:text-slate-400">
              Manage and track your uploaded documents
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleRefresh()}
              disabled={refreshing}
              className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCw
                className={`h-4 w-4 ${
                  refreshing ? 'animate-spin' : ''
                }`}
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={() => navigate('/staff/upload')}
              className="flex items-center gap-2 rounded-full bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-300"
            >
              <Upload className="h-4 w-4" />
              Upload New
            </button>
          </div>
        </div>

        {/* ERROR MESSAGE */}

        {errorMessage && (
          <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />

            <div className="flex-1">
              <p className="font-semibold">
                Something went wrong
              </p>

              <p className="mt-1">{errorMessage}</p>
            </div>

            <button
              type="button"
              onClick={() => setErrorMessage('')}
              className="text-xs font-semibold underline underline-offset-2"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* SUCCESS MESSAGE */}

        {successMessage && (
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300">
            <CheckCircle className="mt-0.5 h-5 w-5 shrink-0" />

            <p className="flex-1">{successMessage}</p>

            <button
              type="button"
              onClick={() => setSuccessMessage('')}
              aria-label="Dismiss success message"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* STATISTICS */}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: 'Total',
              value: totalDocuments,
              icon: FileText,
              color:
                'bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300',
            },
            {
              label: 'Draft',
              value: draftDocuments,
              icon: Clock,
              color:
                'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
            },
            {
              label: 'Pending Verification',
              value: pendingDocuments,
              icon: Clock,
              color:
                'bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300',
            },
            {
              label: 'Verified',
              value: verifiedDocuments,
              icon: CheckCircle,
              color:
                'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300',
            },
          ].map(stat => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/80"
            >
              <div className="flex items-center gap-3">
                <div
                  className={`rounded-xl p-2 ${stat.color}`}
                >
                  <stat.icon className="h-5 w-5" />
                </div>

                <div>
                  <p className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
                    {stat.value}
                  </p>

                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {stat.label}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* FILTERS */}

        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm sm:flex-row sm:items-center dark:border-slate-700 dark:bg-slate-900/80">
          <div className="relative min-w-0 flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

            <input
              type="text"
              placeholder="Search your documents..."
              value={searchQuery}
              onChange={event =>
                setSearchQuery(event.target.value)
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm outline-none transition focus:border-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={event =>
              setStatusFilter(
                event.target.value as FilterStatus,
              )
            }
            className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm outline-none transition focus:border-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="all">All Status</option>
            <option value="draft">Draft</option>

            <option value="Pending Verification">
              Pending Verification
            </option>

            <option value="Verified">Verified</option>

            <option value="Returned for Correction">
              Returned for Correction
            </option>

            <option value="Archived">Archived</option>
          </select>
        </div>

        {/* DOCUMENTS */}

        {loading ? (
          <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white/80 py-16 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
            <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
              <RefreshCw className="h-4 w-4 animate-spin" />
              Loading your documents...
            </div>
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white/80 py-16 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
            <FileText className="h-12 w-12 text-slate-300 dark:text-slate-600" />

            <p className="mt-4 font-medium text-slate-700 dark:text-slate-300">
              {searchQuery.trim() || statusFilter !== 'all'
                ? 'No matching documents'
                : 'No documents yet'}
            </p>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {searchQuery.trim() || statusFilter !== 'all'
                ? 'Try changing your search or status filter.'
                : 'Upload a document to get started.'}
            </p>

            {!searchQuery.trim() &&
              statusFilter === 'all' && (
                <button
                  type="button"
                  onClick={() =>
                    navigate('/staff/upload')
                  }
                  className="mt-5 flex items-center gap-2 rounded-full bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-300"
                >
                  <Upload className="h-4 w-4" />
                  Upload Your First Document
                </button>
              )}
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {paginatedDocs.map(doc => {
                const isDraft =
                  doc.status === 'draft'

                const isReturned =
                  doc.status ===
                  'Returned for Correction'

                const owned = isOwnedByStaff(doc)

                const canSubmit =
                  owned && (isDraft || isReturned)

                const canEditOCR =
                  canSubmit && isOCRDocument(doc)

                const canMoveToFolder =
                  owned && doc.status === 'Verified'

                const canMoveToTrash =
                  owned && doc.status !== 'deleted'

                const isSubmitting =
                  submittingDocumentId === doc.id

                const isOpening =
                  openingDocumentId === doc.id

                const isDownloading =
                  downloadingDocumentId === doc.id

                const isTrashing =
                  trashingDocumentId === doc.id

                const hasStoragePath = Boolean(
                  doc.storagePath?.trim(),
                )

                return (
                  <motion.div
                    key={doc.id}
                    initial={{
                      opacity: 0,
                      y: 10,
                    }}
                    animate={{
                      opacity: 1,
                      y: 0,
                    }}
                    className="rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm transition hover:shadow-md dark:border-slate-700 dark:bg-slate-900/80"
                  >
                    <div className="flex flex-col gap-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate font-semibold text-slate-900 dark:text-slate-100">
                            {getDocumentTitle(doc)}
                          </h3>

                          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
                            <span className="flex items-center gap-1">
                              <FolderOpen className="h-4 w-4" />
                              {getDocumentCategory(doc)}
                            </span>

                            <span className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              {formatDate(doc.uploadedAt)}
                            </span>

                            <span>
                              {formatFileSize(doc.fileSize)}
                            </span>

                            {doc.ocrProcessed && (
                              <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                                <CheckCircle className="h-4 w-4" />
                                OCR Processed
                              </span>
                            )}
                          </div>

                          {getDocumentTags(doc).length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-2">
                              {getDocumentTags(doc).map(
                                tag => (
                                  <span
                                    key={tag}
                                    className="flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                                  >
                                    <Tag className="h-3 w-3" />
                                    {tag}
                                  </span>
                                ),
                              )}
                            </div>
                          )}
                        </div>

                        <span
                          className={`shrink-0 self-start rounded-full px-3 py-1 text-xs font-semibold ${getStatusColor(
                            doc.status,
                          )}`}
                        >
                          {doc.status || 'Unknown'}
                        </span>
                      </div>

                      {/* DOCUMENT ACTIONS */}

                      <div className="flex flex-col gap-3 border-t border-slate-200 pt-3 dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex flex-wrap items-center gap-2">
                          {canEditOCR && (
                            <button
                              type="button"
                              onClick={() =>
                                handleEditInOCRReview(doc)
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 dark:border-blue-700 dark:bg-blue-900/20 dark:text-blue-300 dark:hover:bg-blue-900/30"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit in OCR Review
                            </button>
                          )}

                          {isDraft && owned && (
                            <button
                              type="button"
                              disabled={isSubmitting}
                              onClick={() =>
                                void handleSubmitForReview(doc)
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 transition hover:bg-amber-100 disabled:opacity-60 dark:border-amber-600 dark:bg-amber-900/20 dark:text-amber-400"
                            >
                              {isSubmitting ? (
                                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Upload className="h-3.5 w-3.5" />
                              )}

                              {isSubmitting
                                ? 'Submitting...'
                                : 'Submit for Review'}
                            </button>
                          )}

                          {isReturned && owned && (
                            <button
                              type="button"
                              disabled={isSubmitting}
                              onClick={() =>
                                void handleSubmitForReview(doc)
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60 dark:border-rose-700 dark:bg-rose-900/20 dark:text-rose-300"
                            >
                              {isSubmitting ? (
                                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <RotateCcw className="h-3.5 w-3.5" />
                              )}

                              {isSubmitting
                                ? 'Resubmitting...'
                                : 'Resubmit Document'}
                            </button>
                          )}

                          {doc.status ===
                            'Pending Verification' && (
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              Awaiting admin verification
                            </span>
                          )}

                          {doc.status === 'Verified' && (
                            <span className="text-xs text-emerald-600 dark:text-emerald-400">
                              Document verified
                            </span>
                          )}

                          {doc.status === 'Archived' && (
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              Document archived
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {/* MOVE TO FOLDER */}

                          {canMoveToFolder && (
                            <button
                              type="button"
                              onClick={() =>
                                void handleOpenMoveToFolder(
                                  doc,
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 dark:border-blue-700 dark:bg-blue-900/20 dark:text-blue-300"
                              title="Move to Folder"
                            >
                              <FolderOpen className="h-4 w-4" />
                              Move to Folder
                            </button>
                          )}

                          {/* TRACKING HISTORY */}

                          <button
                            type="button"
                            onClick={() =>
                              setTrackingDocumentId(doc.id)
                            }
                            className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                            title="View Tracking History"
                            aria-label="View Tracking History"
                          >
                            <History className="h-4 w-4" />
                          </button>

                          {/* VIEW DOCUMENT */}

                          <button
                            type="button"
                            onClick={() =>
                              void handleView(doc)
                            }
                            disabled={
                              !hasStoragePath ||
                              Boolean(openingDocumentId)
                            }
                            className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-800"
                            title={
                              !hasStoragePath
                                ? 'File unavailable'
                                : isOpening
                                  ? 'Opening document...'
                                  : 'View Document'
                            }
                            aria-label="View Document"
                          >
                            {isOpening ? (
                              <RefreshCw className="h-4 w-4 animate-spin" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>

                          {/* DOWNLOAD DOCUMENT */}

                          <button
                            type="button"
                            onClick={() =>
                              void handleDownload(doc)
                            }
                            disabled={
                              !hasStoragePath ||
                              Boolean(downloadingDocumentId)
                            }
                            className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-800"
                            title={
                              !hasStoragePath
                                ? 'File unavailable'
                                : isDownloading
                                  ? 'Downloading document...'
                                  : 'Download Document'
                            }
                            aria-label="Download Document"
                          >
                            {isDownloading ? (
                              <RefreshCw className="h-4 w-4 animate-spin" />
                            ) : (
                              <Download className="h-4 w-4" />
                            )}
                          </button>

                          {/* MOVE TO TRASH */}

                          {canMoveToTrash && (
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenTrashConfirmation(doc)
                              }
                              disabled={Boolean(trashingDocumentId)}
                              className="rounded-lg p-2 text-rose-600 transition hover:bg-rose-50 disabled:opacity-40 dark:text-rose-400 dark:hover:bg-rose-900/20"
                              title={
                                isTrashing
                                  ? 'Moving to Trash...'
                                  : 'Move to Trash'
                              }
                              aria-label="Move to Trash"
                            >
                              {isTrashing ? (
                                <RefreshCw className="h-4 w-4 animate-spin" />
                              ) : (
                                <Trash2 className="h-4 w-4" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </div>

            {/* PAGINATION */}

            {totalPages > 1 && (
              <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/80 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Showing{' '}
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {firstVisibleDocument}–
                    {lastVisibleDocument}
                  </span>{' '}
                  of{' '}
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {filteredDocs.length}
                  </span>{' '}
                  documents
                </p>

                <div className="flex items-center justify-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      goToPage(currentPage - 1)
                    }
                    disabled={currentPage === 1}
                    className="flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </button>

                  <div className="flex items-center gap-1">
                    {getPageNumbers().map(
                      (page, index) => {
                        if (
                          page === 'ellipsis' ||
                          page === 'ellipsis-end'
                        ) {
                          return (
                            <span
                              key={`${page}-${index}`}
                              className="flex h-9 w-9 items-center justify-center text-sm text-slate-400"
                            >
                              ...
                            </span>
                          )
                        }

                        return (
                          <button
                            key={page}
                            type="button"
                            onClick={() =>
                              goToPage(page as number)
                            }
                            className={`h-9 min-w-9 rounded-lg px-2 text-sm font-semibold transition ${
                              currentPage === page
                                ? 'bg-amber-400 text-slate-950'
                                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {page}
                          </button>
                        )
                      },
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      goToPage(currentPage + 1)
                    }
                    disabled={currentPage === totalPages}
                    className="flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* MOVE TO TRASH CONFIRMATION MODAL */}
        {trashConfirmationDocument && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
            role="presentation"
            onClick={handleCloseTrashConfirmation}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="trash-confirmation-title"
              aria-describedby="trash-confirmation-description"
              onClick={event => event.stopPropagation()}
              className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
            >
              <div className="flex items-start gap-4 border-b border-slate-200 p-6 dark:border-slate-800">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-100 dark:bg-rose-500/15">
                  <Trash2 className="h-6 w-6 text-rose-600 dark:text-rose-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 id="trash-confirmation-title" className="text-lg font-bold text-slate-900 dark:text-white">
                    Move Document to Trash?
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Please confirm before continuing.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={Boolean(trashingDocumentId)}
                  onClick={handleCloseTrashConfirmation}
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 disabled:opacity-40 dark:hover:bg-slate-800"
                  aria-label="Close confirmation"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="space-y-4 p-6">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
                  <div className="flex items-start gap-3">
                    <FileText className="mt-1 h-5 w-5 shrink-0 text-slate-500" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Selected Document
                      </p>
                      <p className="mt-1 break-words text-sm font-semibold text-slate-900 dark:text-white">
                        {getDocumentTitle(trashConfirmationDocument)}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          Current Status:
                        </span>
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusColor(trashConfirmationDocument.status)}`}>
                          {trashConfirmationDocument.status}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
                <div
                  id="trash-confirmation-description"
                  className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/20 dark:bg-amber-500/10"
                >
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <div>
                    <p className="text-sm font-semibold text-amber-900 dark:text-amber-300">
                      Important Notice
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-amber-800 dark:text-amber-200/90">
                      This document will be removed from your active list and moved to Staff Trash.
                      You can restore it later. This action will be recorded in the Audit Log.
                    </p>
                    {(trashConfirmationDocument.status === 'Verified' ||
                      trashConfirmationDocument.status === 'Pending Verification') && (
                      <p className="mt-2 text-xs font-medium text-amber-800 dark:text-amber-300">
                        Moving this document may affect its availability to your Department Admin.
                      </p>
                    )}
                  </div>
                </div>
                <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                  This does not permanently delete the document.
                </p>
              </div>
              <div className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={Boolean(trashingDocumentId)}
                  onClick={handleCloseTrashConfirmation}
                  className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={Boolean(trashingDocumentId)}
                  onClick={() => void handleMoveToTrash()}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
                >
                  {trashingDocumentId ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Moving to Trash...
                    </>
                  ) : (
                    <>
                      <Trash2 className="h-4 w-4" />
                      Move to Trash
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* MOVE TO FOLDER MODAL */}

        {moveDocument && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
            role="presentation"
            onClick={() => {
              if (!movingDocument) {
                setMoveDocument(null)
              }
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="move-folder-title"
              onClick={event =>
                event.stopPropagation()
              }
              className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
            >
              <div className="mb-5 flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-blue-100 p-3 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                    <FolderOpen className="h-6 w-6" />
                  </div>

                  <div>
                    <h2
                      id="move-folder-title"
                      className="text-lg font-semibold text-slate-900 dark:text-white"
                    >
                      Move to Folder
                    </h2>

                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Choose a destination folder
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={movingDocument}
                  onClick={() => setMoveDocument(null)}
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-800"
                  aria-label="Close Move to Folder"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mb-5 rounded-xl bg-slate-50 p-4 dark:bg-slate-800">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Selected Document
                </p>

                <p className="mt-1 break-words text-sm font-semibold text-slate-900 dark:text-white">
                  {getDocumentTitle(moveDocument)}
                </p>

                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Current Folder:{' '}
                  {getDocumentCategory(moveDocument)}
                </p>

                <span className="mt-2 inline-flex rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                  Verified
                </span>
              </div>

              <label
                htmlFor="staff-move-folder"
                className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Destination Folder
              </label>

              {loadingFolders ? (
                <div className="flex items-center gap-2 py-4 text-sm text-slate-500">
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Loading your folders...
                </div>
              ) : availableFolders.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  No other active Staff-owned folders are
                  available. Create another folder in Staff
                  Folder Management first.
                </div>
              ) : (
                <select
                  id="staff-move-folder"
                  value={selectedFolderId}
                  onChange={event =>
                    setSelectedFolderId(
                      event.target.value,
                    )
                  }
                  disabled={movingDocument}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="">
                    Select a destination folder
                  </option>

                  {availableFolders.map(folder => (
                    <option
                      key={folder.id}
                      value={folder.id}
                    >
                      {folder.name}
                    </option>
                  ))}
                </select>
              )}

              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Moving this document changes its folder
                category. Its Verified status, OCR data,
                and stored file will remain unchanged.
              </p>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  disabled={movingDocument}
                  onClick={() =>
                    setMoveDocument(null)
                  }
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={
                    !selectedFolderId ||
                    movingDocument ||
                    loadingFolders
                  }
                  onClick={() =>
                    void handleMoveToFolder()
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {movingDocument ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <FolderOpen className="h-4 w-4" />
                  )}

                  {movingDocument
                    ? 'Moving...'
                    : 'Move to Folder'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TRACKING HISTORY MODAL */}

        {trackingDocument && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
            role="presentation"
            onClick={() =>
              setTrackingDocumentId(null)
            }
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="tracking-history-title"
              onClick={event =>
                event.stopPropagation()
              }
              className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2
                    id="tracking-history-title"
                    className="flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-slate-100"
                  >
                    <History className="h-5 w-5" />
                    Document Tracking History
                  </h2>

                  <p className="mt-1 break-words text-sm text-slate-500 dark:text-slate-400">
                    {getDocumentTitle(
                      trackingDocument,
                    )}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setTrackingDocumentId(null)
                  }
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Close
                </button>
              </div>

              <div className="mt-5">
                <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">
                  Current Status:{' '}
                  <span className="font-semibold">
                    {trackingDocument.status}
                  </span>
                </p>

                {trackingEvents.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center dark:border-slate-700">
                    <History className="mx-auto h-8 w-8 text-slate-400" />

                    <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
                      No tracking history entries are
                      available for this document.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {trackingEvents.map(
                      (event, index) => (
                        <div
                          key={`${event.action}-${event.performedAt}-${index}`}
                          className="relative border-l-2 border-amber-300 pb-2 pl-5 dark:border-amber-600"
                        >
                          <span className="absolute -left-[7px] top-1 h-3 w-3 rounded-full bg-amber-400" />

                          <p className="font-semibold text-slate-900 dark:text-slate-100">
                            {formatTrackingAction(
                              event.action,
                            )}
                          </p>

                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {formatDateTime(
                              event.performedAt,
                            )}
                          </p>

                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Performed by:{' '}
                            {event.performedBy}
                          </p>

                          {event.details && (
                            <p className="mt-2 whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-3 text-sm text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              {event.details}
                            </p>
                          )}
                        </div>
                      ),
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </StaffLayout>
  )
}