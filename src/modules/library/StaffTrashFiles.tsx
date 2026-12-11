import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  FileText,
  Folder,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react'

import { useAuthContext } from '../../context/AuthContext'
import { supabase } from '../../supabase/config'
import OpenDocumentButton from '../../components/files/OpenDocumentButton'
import {
  permanentlyDeleteDocument,
  updateDocumentStatus,
} from '../../supabase/documents'
import { getDisplayName, normalizeForCompare } from '../../utils/fileNames'

type DocumentStatus =
  | 'draft'
  | 'Pending Verification'
  | 'Returned for Correction'
  | 'Verified'
  | 'Archived'

type DataRecord = Record<string, unknown>

interface TrashDocument {
  id: string
  name: string
  fileName: string
  ownerId: string
  folder: string
  folderId: string | null
  size: string
  deletedDate: string
  deletedBy: string
  originalStatus: DocumentStatus | null
  originalStage: string | null
}

interface TrashFolder {
  id: string
  name: string
  createdBy: string
  deletedDate: string
  deletedBy: string
  documents: TrashDocument[]
}

type TrashTarget =
  | { kind: 'document'; document: TrashDocument }
  | { kind: 'folder'; folder: TrashFolder }

interface ConfirmModal {
  type: 'restore' | 'delete'
  target: TrashTarget
}

interface Toast {
  type: 'success' | 'error'
  message: string
}

const VALID_STATUSES: DocumentStatus[] = [
  'draft',
  'Pending Verification',
  'Returned for Correction',
  'Verified',
  'Archived',
]

const TRASH_METADATA_KEYS = [
  'trashOriginalStatus',
  'trashOriginalStage',
  'trashedAt',
  'trashedBy',
  'trashFolderId',
  'trashFolderName',
]

function asRecord(value: unknown): DataRecord {
  return value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value)
    ? (value as DataRecord)
    : {}
}

function getString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function normalizeDepartment(value: unknown): string {
  return getString(value).split('(')[0].trim().toLowerCase()
}

function isDocumentStatus(
  value: unknown,
): value is DocumentStatus {
  return (
    typeof value === 'string' &&
    VALID_STATUSES.includes(value as DocumentStatus)
  )
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'

  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  )

  return `${(bytes / 1024 ** index).toFixed(
    index === 0 ? 0 : 1,
  )} ${units[index]}`
}

function formatDate(value: unknown): string {
  const text = getString(value)
  if (!text) return 'Unknown'

  const date = new Date(text)

  return Number.isNaN(date.getTime())
    ? 'Unknown'
    : date.toLocaleDateString('en-PH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message

  return (
    getString(asRecord(error).message) ||
    'An unexpected error occurred.'
  )
}

function getHistoryEntries(value: unknown): DataRecord[] {
  if (!Array.isArray(value)) return []

  const entries: DataRecord[] = []

  for (const item of value) {
    const record = asRecord(item)

    if (!Object.keys(record).length) continue

    if (Array.isArray(record.history)) {
      entries.push(...getHistoryEntries(record.history))
    } else {
      entries.push(record)
    }
  }

  return entries
}

function findPreviousStatus(
  metadata: DataRecord,
  trackingHistory: unknown,
): DocumentStatus | null {
  const savedValues = [
    metadata.trashOriginalStatus,
    metadata.originalStatusBeforeTrash,
    metadata.previousStatus,
  ]

  for (const value of savedValues) {
    if (isDocumentStatus(value)) return value
  }

  const history = getHistoryEntries(trackingHistory)

  for (let index = history.length - 1; index >= 0; index--) {
    const entry = history[index]

    if (entry.action === 'document_deleted') {
      const details = asRecord(entry.details)

      if (isDocumentStatus(details.previousStatus)) {
        return details.previousStatus
      }
    }
  }

  return null
}

function getOriginalStage(
  metadata: DataRecord,
): string | null {
  return (
    getString(
      metadata.trashOriginalStage ??
        metadata.originalStageBeforeTrash,
    ) || null
  )
}

function getDeletedInformation(
  trackingHistory: unknown,
): { date: string; by: string } {
  const history = getHistoryEntries(trackingHistory)

  for (let index = history.length - 1; index >= 0; index--) {
    const entry = history[index]

    if (
      entry.action === 'document_deleted' ||
      entry.action === 'deleted'
    ) {
      return {
        date: getString(entry.performedAt),
        by: getString(entry.performedBy),
      }
    }
  }

  return { date: '', by: '' }
}

function getRestoreStage(status: DocumentStatus): string {
  switch (status) {
    case 'Pending Verification':
      return 'awaiting_admin_confirmation'
    case 'Returned for Correction':
      return 'returned_for_correction'
    case 'Verified':
      return 'verified'
    case 'Archived':
      return 'archived'
    default:
      return 'draft'
  }
}

export default function StaffTrashFiles() {
  const { userProfile } = useAuthContext()

  const userId = userProfile?.uid || ''
  const userName = userProfile?.fullName || 'Staff'
  const departmentId = normalizeDepartment(
    userProfile?.department,
  )

  const [trashFiles, setTrashFiles] = useState<
    TrashDocument[]
  >([])

  const [trashFolders, setTrashFolders] = useState<
    TrashFolder[]
  >([])

  const [expandedFolders, setExpandedFolders] = useState<
    Record<string, boolean>
  >({})

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [modal, setModal] = useState<ConfirmModal | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [toast, setToast] = useState<Toast | null>(null)

  const showToast = useCallback(
    (type: Toast['type'], message: string) => {
      setToast({ type, message })
    },
    [],
  )

  useEffect(() => {
    if (!toast) return

    const timer = window.setTimeout(
      () => setToast(null),
      4000,
    )

    return () => window.clearTimeout(timer)
  }, [toast])

  // ======================================================
  // AUDIT LOGGING
  // ======================================================

  const recordAudit = async (
    action: string,
    category: 'Document Management' | 'Folder Management',
    target: string,
    details: string,
    extraMetadata: DataRecord = {},
  ): Promise<void> => {
    const { error } = await supabase
      .from('audit_logs')
      .insert({
        action,
        actor: userName,
        target,
        category,
        department: departmentId,
        timestamp: new Date().toISOString(),
        metadata: {
          actorUserId: userId,
          userName,
          userRole: 'Staff',
          department: departmentId,
          details,
          ...extraMetadata,
        },
      })

    if (error) {
      throw new Error(
        `Audit log could not be saved: ${error.message}`,
      )
    }
  }

  // ======================================================
  // LOAD STAFF-OWNED TRASH
  // ======================================================

  const loadTrashFiles = useCallback(
    async (showLoading = true) => {
      if (!userId || !departmentId) {
        setTrashFiles([])
        setTrashFolders([])
        setLoading(false)
        setRefreshing(false)
        return
      }

      if (showLoading) {
        setLoading(true)
      } else {
        setRefreshing(true)
      }

      try {
        const [documentsResult, foldersResult] =
          await Promise.all([
            supabase
              .from('documents')
              .select('*')
              .eq('uploaded_by_uid', userId)
              .eq('department_id', departmentId)
              .eq('status', 'deleted')
              .order('updated_at', {
                ascending: false,
              }),

            supabase
              .from('document_folders')
              .select(
                'id, name, department_id, created_by, deleted_at, deleted_by',
              )
              .eq('created_by', userId)
              .eq('department_id', departmentId)
              .eq('is_deleted', true)
              .order('deleted_at', {
                ascending: false,
              }),
          ])

        if (documentsResult.error) {
          throw documentsResult.error
        }

        if (foldersResult.error) {
          throw foldersResult.error
        }

        const files: TrashDocument[] = (
          documentsResult.data ?? []
        ).map(row => {
          const metadata = asRecord(row.metadata)

          const deletedInfo = getDeletedInformation(
            row.tracking_history,
          )

          return {
            id: String(row.id),
            name:
              getString(metadata.title) ||
              getString(row.file_name) ||
              'Untitled Document',
            fileName: getString(row.file_name),
            ownerId: getString(row.uploaded_by_uid),
            folder:
              getString(metadata.category) ||
              'Uncategorized',
            folderId:
              getString(metadata.trashFolderId) || null,
            size: formatFileSize(
              Number(row.file_size || 0),
            ),
            deletedDate: formatDate(
              getString(metadata.trashedAt) ||
                deletedInfo.date ||
                row.updated_at,
            ),
            deletedBy:
              getString(metadata.trashedBy) ||
              deletedInfo.by ||
              'Unknown',
            originalStatus: findPreviousStatus(
              metadata,
              row.tracking_history,
            ),
            originalStage: getOriginalStage(metadata),
          }
        })

        const folders: TrashFolder[] = (
          foldersResult.data ?? []
        ).map(row => ({
          id: String(row.id),
          name: getString(row.name),
          createdBy: getString(row.created_by),
          deletedDate: formatDate(row.deleted_at),
          deletedBy:
            getString(row.deleted_by) || 'Unknown',
          documents: files.filter(
            file =>
              file.folderId === String(row.id) &&
              file.ownerId === userId,
          ),
        }))

        setTrashFiles(files)
        setTrashFolders(folders)
      } catch (error) {
        console.error(
          '[StaffTrashFiles] Loading failed:',
          error,
        )

        showToast(
          'error',
          `Failed to load Trash: ${getErrorMessage(error)}`,
        )
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [departmentId, userId, showToast],
  )

  // ======================================================
  // REALTIME UPDATES
  // ======================================================

  useEffect(() => {
    void loadTrashFiles()

    if (!userId || !departmentId) return

    let refreshTimer:
      | ReturnType<typeof setTimeout>
      | undefined

    const refreshSoon = () => {
      if (refreshTimer) clearTimeout(refreshTimer)

      refreshTimer = setTimeout(() => {
        void loadTrashFiles(false)
      }, 300)
    }

    const channel = supabase
      .channel(`staff-trash-${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'documents',
          filter: `uploaded_by_uid=eq.${userId}`,
        },
        refreshSoon,
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'document_folders',
          filter: `created_by=eq.${userId}`,
        },
        refreshSoon,
      )
      .subscribe()

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer)
      void supabase.removeChannel(channel)
    }
  }, [userId, departmentId, loadTrashFiles])

  // ======================================================
  // GROUP DOCUMENTS
  // ======================================================

  const groupedDocumentIds = useMemo(() => {
    const ids = new Set<string>()

    for (const folder of trashFolders) {
      for (const document of folder.documents) {
        ids.add(document.id)
      }
    }

    return ids
  }, [trashFolders])

  const standaloneFiles = useMemo(
    () =>
      trashFiles.filter(
        file => !groupedDocumentIds.has(file.id),
      ),
    [trashFiles, groupedDocumentIds],
  )

  const filteredFolders = useMemo(() => {
    const query = normalizeForCompare(searchQuery)

    if (!query) return trashFolders

    return trashFolders.filter(
      folder =>
        normalizeForCompare(folder.name).includes(query) ||
        folder.documents.some(document =>
          normalizeForCompare(getDisplayName({
            fileName: document.fileName || document.name,
          })).includes(query),
        ),
    )
  }, [trashFolders, searchQuery])

  const filteredFiles = useMemo(() => {
    const query = normalizeForCompare(searchQuery)

    if (!query) return standaloneFiles

    return standaloneFiles.filter(
      file =>
        normalizeForCompare(file.name).includes(query) ||
        normalizeForCompare(getDisplayName({
          fileName: file.fileName,
        })).includes(query) ||
        normalizeForCompare(file.folder).includes(query),
    )
  }, [standaloneFiles, searchQuery])

  const totalItems =
    trashFolders.length + standaloneFiles.length

  const visibleItems =
    filteredFolders.length + filteredFiles.length

  const toggleFolder = (id: string) => {
    setExpandedFolders(previous => ({
      ...previous,
      [id]: !previous[id],
    }))
  }

  // ======================================================
  // VERIFY DOCUMENT OWNERSHIP
  // ======================================================

  const verifyTrashedDocument = async (
    documentId: string,
  ) => {
    if (!userId || !departmentId) {
      throw new Error('Staff account is unavailable.')
    }

    const { data, error } = await supabase
      .from('documents')
      .select(
        'id, status, uploaded_by_uid, department_id, metadata, tracking_history',
      )
      .eq('id', documentId)
      .eq('uploaded_by_uid', userId)
      .eq('department_id', departmentId)
      .eq('status', 'deleted')
      .maybeSingle()

    if (error) throw error

    if (!data) {
      throw new Error(
        'The document is no longer in your Trash or access was denied.',
      )
    }

    return data
  }

  const verifyTrashedFolder = async (
    folderId: string,
  ) => {
    if (!userId || !departmentId) {
      throw new Error('Staff account is unavailable.')
    }

    const { data, error } = await supabase
      .from('document_folders')
      .select('id, name, created_by')
      .eq('id', folderId)
      .eq('created_by', userId)
      .eq('department_id', departmentId)
      .eq('is_deleted', true)
      .maybeSingle()

    if (error) throw error

    if (!data) {
      throw new Error(
        'The folder is no longer in your Trash or access was denied.',
      )
    }

    return data
  }

  // ======================================================
  // RESTORE DOCUMENT
  // ======================================================

  const restoreDocument = async (
    doc: TrashDocument,
    restoringFolderId?: string,
  ) => {
    const current = await verifyTrashedDocument(doc.id)
    const metadata = asRecord(current.metadata)

    const originalStatus = findPreviousStatus(
      metadata,
      current.tracking_history,
    )

    if (!originalStatus) {
      throw new Error(
        `The original status of "${doc.name}" was not recorded. Restoration was cancelled.`,
      )
    }

    const folderId =
      getString(metadata.trashFolderId) || null

    if (folderId && folderId !== restoringFolderId) {
      const { data: deletedFolder, error } =
        await supabase
          .from('document_folders')
          .select('id')
          .eq('id', folderId)
          .eq('is_deleted', true)
          .maybeSingle()

      if (error) throw error

      if (deletedFolder) {
        throw new Error(
          'This document belongs to a deleted folder. Restore the folder instead.',
        )
      }
    }

    const stage =
      getOriginalStage(metadata) ||
      getRestoreStage(originalStatus)

    await updateDocumentStatus(
      doc.id,
      originalStatus,
      stage,
      userId,
      userName,
      'Document restored from Staff Trash.',
    )

    const cleanedMetadata = { ...metadata }

    for (const key of TRASH_METADATA_KEYS) {
      delete cleanedMetadata[key]
    }

    const { data: updated, error: cleanupError } =
      await supabase
        .from('documents')
        .update({
          metadata: cleanedMetadata,
        })
        .eq('id', doc.id)
        .eq('uploaded_by_uid', userId)
        .eq('department_id', departmentId)
        .eq('status', originalStatus)
        .select('id')
        .maybeSingle()

    if (cleanupError) throw cleanupError

    if (!updated) {
      throw new Error(
        'Document status was restored, but Trash metadata cleanup could not be confirmed.',
      )
    }

    // Document restoration audit entry.

    await recordAudit(
      'Document Restored',
      'Document Management',
      getDisplayName({ fileName: doc.fileName || doc.name }),
      `Staff restored document "${getDisplayName({
        fileName: doc.fileName || doc.name,
      })}" from Trash.`,
      {
        documentId: doc.id,
        fileName: doc.fileName,
        previousStatus: 'deleted',
        newStatus: originalStatus,
        restoredStage: stage,
        folderId,
      },
    )
  }

  // ======================================================
  // RESTORE FOLDER
  // ======================================================

  const restoreFolder = async (
    folder: TrashFolder,
  ) => {
    await verifyTrashedFolder(folder.id)

    const { data: rows, error } = await supabase
      .from('documents')
      .select(
        'id, file_name, metadata, uploaded_by_uid, tracking_history',
      )
      .eq('department_id', departmentId)
      .eq('status', 'deleted')

    if (error) throw error

    const associatedRows = (rows ?? []).filter(row => {
      const metadata = asRecord(row.metadata)

      return (
        getString(metadata.trashFolderId) === folder.id
      )
    })

    const foreignDocuments = associatedRows.filter(
      row => getString(row.uploaded_by_uid) !== userId,
    )

    if (foreignDocuments.length > 0) {
      throw new Error(
        'This folder contains documents belonging to another user. Restoration was cancelled.',
      )
    }

    // Check original statuses before making changes.

    for (const row of associatedRows) {
      const metadata = asRecord(row.metadata)

      if (
        !findPreviousStatus(
          metadata,
          row.tracking_history,
        )
      ) {
        throw new Error(
          `The previous status of "${getString(
            row.file_name,
          )}" is unavailable. Folder restoration was cancelled.`,
        )
      }
    }

    let restoredCount = 0

    for (const row of associatedRows) {
      const document =
        folder.documents.find(
          item => item.id === String(row.id),
        ) ?? {
          id: String(row.id),
          name:
            getString(row.file_name) ||
            'Untitled Document',
          fileName: getString(row.file_name),
          ownerId: userId,
          folder: folder.name,
          folderId: folder.id,
          size: '',
          deletedDate: '',
          deletedBy: '',
          originalStatus: null,
          originalStage: null,
        }

      await restoreDocument(document, folder.id)
      restoredCount++
    }

    // Restore the folder itself.

    const { data: restoredFolder, error: folderError } =
      await supabase
        .from('document_folders')
        .update({
          is_deleted: false,
          deleted_at: null,
          deleted_by: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', folder.id)
        .eq('created_by', userId)
        .eq('department_id', departmentId)
        .eq('is_deleted', true)
        .select('id')
        .maybeSingle()

    if (folderError) throw folderError

    if (!restoredFolder) {
      throw new Error(
        'Associated documents were restored, but the folder record could not be restored.',
      )
    }

    // Folder restoration audit entry.

    await recordAudit(
      'Folder Restored',
      'Document Management',
      folder.name,
      `Staff restored folder "${folder.name}" with ${restoredCount} associated document(s).`,
      {
        folderId: folder.id,
        folderName: folder.name,
        restoredDocumentCount: restoredCount,
        previousStatus: 'deleted',
        newStatus: 'active',
      },
    )

    showToast(
      'success',
      `Folder "${folder.name}" restored with ${restoredCount} document(s).`,
    )
  }

  // ======================================================
  // PERMANENTLY DELETE DOCUMENT
  // ======================================================

  const deleteDocumentForever = async (
    doc: TrashDocument,
  ) => {
    await verifyTrashedDocument(doc.id)

    await permanentlyDeleteDocument(doc.id)

    await recordAudit(
      'Document Permanently Deleted',
      'Document Management',
      getDisplayName({ fileName: doc.fileName || doc.name }),
      `Staff permanently deleted document "${getDisplayName({
        fileName: doc.fileName || doc.name,
      })}".`,
      {
        documentId: doc.id,
        fileName: doc.fileName,
        previousStatus: 'deleted',
        newStatus: 'permanently deleted',
      },
    )

    showToast(
      'success',
      `"${doc.name}" permanently deleted.`,
    )
  }

  // ======================================================
  // PERMANENTLY DELETE FOLDER
  // ======================================================

  const deleteFolderForever = async (
    folder: TrashFolder,
  ) => {
    await verifyTrashedFolder(folder.id)

    const { data: rows, error } = await supabase
      .from('documents')
      .select('id, uploaded_by_uid, metadata')
      .eq('department_id', departmentId)
      .eq('status', 'deleted')

    if (error) throw error

    const associatedRows = (rows ?? []).filter(row => {
      const metadata = asRecord(row.metadata)

      return (
        getString(metadata.trashFolderId) === folder.id
      )
    })

    if (
      associatedRows.some(
        row =>
          getString(row.uploaded_by_uid) !== userId,
      )
    ) {
      throw new Error(
        'This folder contains documents belonging to another user. Permanent deletion was cancelled.',
      )
    }

    for (const row of associatedRows) {
      const docId = String(row.id)

      await verifyTrashedDocument(docId)
      await permanentlyDeleteDocument(docId)
    }

    // Confirm no associated deleted documents remain.

    const { data: remainingRows, error: remainingError } =
      await supabase
        .from('documents')
        .select('id, metadata')
        .eq('department_id', departmentId)
        .eq('status', 'deleted')

    if (remainingError) throw remainingError

    const hasRemainingDocuments = (
      remainingRows ?? []
    ).some(row => {
      const metadata = asRecord(row.metadata)

      return (
        getString(metadata.trashFolderId) === folder.id
      )
    })

    if (hasRemainingDocuments) {
      throw new Error(
        'Some associated documents remain in Trash. Folder deletion was cancelled.',
      )
    }

    const { data: deletedFolder, error: folderError } =
      await supabase
        .from('document_folders')
        .delete()
        .eq('id', folder.id)
        .eq('created_by', userId)
        .eq('department_id', departmentId)
        .eq('is_deleted', true)
        .select('id')
        .maybeSingle()

    if (folderError) throw folderError

    if (!deletedFolder) {
      throw new Error(
        'The folder record could not be permanently deleted.',
      )
    }

    await recordAudit(
      'Folder Permanently Deleted',
      'Folder Management',
      folder.name,
      `Staff permanently deleted folder "${folder.name}" and its ${associatedRows.length} associated document(s).`,
      {
        folderId: folder.id,
        folderName: folder.name,
        deletedDocumentCount: associatedRows.length,
        previousStatus: 'deleted',
        newStatus: 'permanently deleted',
      },
    )

    showToast(
      'success',
      `Folder "${folder.name}" permanently deleted.`,
    )
  }

  // ======================================================
  // CONFIRM ACTION
  // ======================================================

  const handleConfirm = async () => {
    if (!modal || !userId || busyId) return

    const currentModal = modal
    const target = currentModal.target

    const id =
      target.kind === 'folder'
        ? `folder:${target.folder.id}`
        : `document:${target.document.id}`

    setBusyId(id)

    try {
      if (currentModal.type === 'restore') {
        if (target.kind === 'folder') {
          await restoreFolder(target.folder)
        } else {
          await restoreDocument(target.document)

          showToast(
            'success',
            `"${target.document.name}" restored successfully.`,
          )
        }
      } else if (target.kind === 'folder') {
        await deleteFolderForever(target.folder)
      } else {
        await deleteDocumentForever(target.document)
      }

      setModal(null)
      await loadTrashFiles(false)
    } catch (error) {
      console.error(
        '[StaffTrashFiles] Action failed:',
        error,
      )

      showToast(
        'error',
        `${
          currentModal.type === 'restore'
            ? 'Restore'
            : 'Permanent deletion'
        } failed: ${getErrorMessage(error)}`,
      )

      await loadTrashFiles(false)
    } finally {
      setBusyId(null)
    }
  }

  // ======================================================
  // ACTION BUTTONS
  // ======================================================

  const renderActionButtons = (
    target: TrashTarget,
  ) => {
    const id =
      target.kind === 'folder'
        ? `folder:${target.folder.id}`
        : `document:${target.document.id}`

    const disabled = busyId !== null

    return (
      <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            setModal({
              type: 'restore',
              target,
            })
          }
          className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 dark:bg-emerald-900/20 dark:text-emerald-400"
        >
          {busyId === id ? (
            <Loader2
              size={16}
              className="animate-spin"
            />
          ) : (
            <RotateCcw size={16} />
          )}
          Restore
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            setModal({
              type: 'delete',
              target,
            })
          }
          className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:bg-rose-900/20 dark:text-rose-400"
        >
          <Trash2 size={16} />
          Delete Forever
        </button>
      </div>
    )
  }

  // ======================================================
  // PAGE
  // ======================================================

  return (
    <div className="space-y-6 p-4 text-slate-900 dark:text-slate-100 sm:p-6 lg:p-8">
      {/* HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold">
            Trash
          </h1>

          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Restore your deleted documents and folders
            or permanently remove them.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            void loadTrashFiles(false)
          }
          disabled={
            loading ||
            refreshing ||
            busyId !== null
          }
          className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900"
        >
          <RefreshCw
            size={16}
            className={
              refreshing ? 'animate-spin' : ''
            }
          />
          Refresh
        </button>
      </div>

      {/* SUMMARY */}

      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex items-center gap-3 rounded-xl bg-slate-100 px-4 py-3 dark:bg-slate-800">
          <Trash2
            size={19}
            className="text-slate-500"
          />

          <span className="text-sm text-slate-600 dark:text-slate-300">
            Items in Trash:
          </span>

          <span className="font-bold">
            {totalItems}
          </span>
        </div>

        <div className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-3 text-sm dark:bg-slate-800">
          <FileText size={17} />
          {trashFiles.length} Documents
        </div>

        <div className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-3 text-sm dark:bg-slate-800">
          <Folder size={17} />
          {trashFolders.length} Folders
        </div>
      </div>

      {/* SEARCH */}

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

        <input
          type="text"
          value={searchQuery}
          onChange={event =>
            setSearchQuery(event.target.value)
          }
          placeholder="Search trashed documents and folders..."
          className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-amber-400 dark:border-slate-700 dark:bg-slate-900"
        />
      </div>

      {/* LOADING */}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(item => (
            <div
              key={item}
              className="h-24 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800"
            />
          ))}
        </div>
      ) : visibleItems === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-12 text-center dark:border-slate-700 dark:bg-slate-800">
          <Trash2 className="mx-auto h-12 w-12 text-slate-400" />

          <h3 className="mt-4 text-lg font-semibold">
            {searchQuery
              ? 'No matching items'
              : 'Trash is empty'}
          </h3>

          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {searchQuery
              ? 'Try another search term.'
              : 'Your deleted documents and folders will appear here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* DELETED FOLDERS */}

          {filteredFolders.map(folder => {
            const expanded = Boolean(
              expandedFolders[folder.id],
            )

            return (
              <motion.div
                key={`folder-${folder.id}`}
                initial={{
                  opacity: 0,
                  y: 8,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <div className="shrink-0 rounded-xl bg-amber-50 p-3 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400">
                      <Folder size={21} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="break-words font-semibold">
                        {folder.name}
                      </h3>

                      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span>
                          {folder.documents.length}{' '}
                          document(s)
                        </span>

                        <span>
                          Deleted {folder.deletedDate}
                        </span>

                        <span>
                          By {folder.deletedBy}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-900/20 dark:text-amber-300">
                          Folder in Trash
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            toggleFolder(folder.id)
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                        >
                          {expanded ? (
                            <ChevronUp size={14} />
                          ) : (
                            <ChevronDown size={14} />
                          )}

                          {expanded
                            ? 'Hide Documents'
                            : 'View Documents'}
                        </button>
                      </div>
                    </div>
                  </div>

                  {renderActionButtons({
                    kind: 'folder',
                    folder,
                  })}
                </div>

                {expanded && (
                  <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                    {folder.documents.length === 0 ? (
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        This folder contains no
                        documents currently in Trash.
                      </p>
                    ) : (
                      folder.documents.map(doc => (
                        <div
                          key={doc.id}
                          className="flex items-center gap-3 rounded-lg bg-slate-50 p-3 dark:bg-slate-800"
                        >
                          <FileText
                            size={18}
                            className="shrink-0 text-blue-600 dark:text-blue-400"
                          />

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">
                              {getDisplayName({
                                fileName: doc.fileName || doc.name,
                              })}
                            </p>

                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {doc.size}
                              {' · '}
                              Previous status:{' '}
                              {doc.originalStatus ||
                                'Not recorded'}
                            </p>
                          </div>
                          <OpenDocumentButton
                            documentId={doc.id}
                            label="View"
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-white dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900"
                          />
                        </div>
                      ))
                    )}
                  </div>
                )}
              </motion.div>
            )
          })}

          {/* STANDALONE DOCUMENTS */}

          {filteredFiles.map(file => (
            <motion.div
              key={`document-${file.id}`}
              initial={{
                opacity: 0,
                y: 8,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <div className="shrink-0 rounded-xl bg-slate-100 p-3 text-slate-500 dark:bg-slate-800">
                    <FileText size={21} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="break-words font-semibold">
                      {file.name}
                    </h3>

                    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span>{file.size}</span>
                      <span>{file.folder}</span>

                      <span>
                        Deleted {file.deletedDate}
                      </span>

                      <span>
                        By {file.deletedBy}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        In Trash
                      </span>

                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        Previous status:{' '}
                        {file.originalStatus ||
                          'Not recorded'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <OpenDocumentButton
                    documentId={file.id}
                    label="View"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-white dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900"
                  />
                  {renderActionButtons({
                    kind: 'document',
                    document: file,
                  })}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* CONFIRMATION MODAL */}

      <AnimatePresence>
        {modal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={event => {
              if (
                event.target === event.currentTarget &&
                busyId === null
              ) {
                setModal(null)
              }
            }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{
                opacity: 0,
                scale: 0.95,
              }}
              animate={{
                opacity: 1,
                scale: 1,
              }}
              exit={{ opacity: 0 }}
              role="dialog"
              aria-modal="true"
              className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`rounded-full p-3 ${
                    modal.type === 'restore'
                      ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30'
                      : 'bg-rose-100 text-rose-600 dark:bg-rose-900/30'
                  }`}
                >
                  {modal.type === 'restore' ? (
                    <RotateCcw size={22} />
                  ) : (
                    <AlertTriangle size={22} />
                  )}
                </div>

                <button
                  type="button"
                  disabled={busyId !== null}
                  onClick={() => setModal(null)}
                  aria-label="Close dialog"
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X size={19} />
                </button>
              </div>

              <h2 className="mt-4 text-lg font-bold">
                {modal.type === 'restore'
                  ? modal.target.kind === 'folder'
                    ? 'Restore Folder'
                    : 'Restore Document'
                  : modal.target.kind === 'folder'
                    ? 'Permanently Delete Folder'
                    : 'Permanently Delete Document'}
              </h2>

              <p className="mt-3 break-words text-sm leading-6 text-slate-600 dark:text-slate-300">
                {modal.type === 'restore'
                  ? modal.target.kind === 'folder'
                    ? `Restore "${modal.target.folder.name}" and its associated documents to their previous statuses?`
                    : `Restore "${modal.target.document.name}" to its previous status?`
                  : modal.target.kind === 'folder'
                    ? `Permanently delete "${modal.target.folder.name}" and its associated documents? This cannot be undone.`
                    : `Permanently delete "${modal.target.document.name}"? This cannot be undone.`}
              </p>

              {modal.type === 'restore' &&
                modal.target.kind === 'document' && (
                  <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800">
                    Previous status:{' '}
                    <strong>
                      {modal.target.document
                        .originalStatus ||
                        'Not recorded'}
                    </strong>

                    {!modal.target.document
                      .originalStatus && (
                      <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">
                        The original status is
                        unavailable. Restoration
                        cannot proceed safely.
                      </p>
                    )}
                  </div>
                )}

              {modal.type === 'restore' &&
                modal.target.kind === 'folder' && (
                  <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800">
                    <strong>
                      {
                        modal.target.folder.documents
                          .length
                      }
                    </strong>{' '}
                    associated document(s) will be
                    restored with this folder.
                  </div>
                )}

              {modal.type === 'delete' && (
                <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
                  {modal.target.kind === 'folder'
                    ? 'The folder and its associated document records and stored files will be permanently removed. If interrupted, some items may remain.'
                    : 'The document record and its stored files will be permanently removed.'}
                </div>
              )}

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  disabled={busyId !== null}
                  onClick={() => setModal(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={
                    busyId !== null ||
                    (modal.type === 'restore' &&
                      modal.target.kind ===
                        'document' &&
                      !modal.target.document
                        .originalStatus)
                  }
                  onClick={() =>
                    void handleConfirm()
                  }
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 ${
                    modal.type === 'restore'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {busyId !== null ? (
                    <Loader2
                      size={16}
                      className="animate-spin"
                    />
                  ) : modal.type === 'restore' ? (
                    <RotateCcw size={16} />
                  ) : (
                    <Trash2 size={16} />
                  )}

                  {modal.type === 'restore'
                    ? 'Restore'
                    : 'Delete Forever'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* NOTIFICATIONS */}

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{
              opacity: 0,
              x: 30,
            }}
            animate={{
              opacity: 1,
              x: 0,
            }}
            exit={{
              opacity: 0,
              x: 30,
            }}
            role="status"
            className={`fixed bottom-4 right-4 z-[120] flex max-w-md items-start gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-xl ${
              toast.type === 'success'
                ? 'bg-emerald-600'
                : 'bg-rose-600'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle
                size={18}
                className="shrink-0"
              />
            ) : (
              <AlertTriangle
                size={18}
                className="shrink-0"
              />
            )}

            <span>{toast.message}</span>

            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setToast(null)}
            >
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}