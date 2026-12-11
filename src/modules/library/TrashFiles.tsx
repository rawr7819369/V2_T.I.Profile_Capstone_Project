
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
import { getDisplayName } from '../../utils/fileNames'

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
  owner: string
  ownerId: string
  department: string
  type: string
  size: string
  folder: string
  folderId: string | null
  deletedDate: string
  deletedBy: string
  originalStatus: DocumentStatus | null
  originalStage: string | null
}

interface TrashFolder {
  id: string
  name: string
  department: string
  createdBy: string
  deletedBy: string
  deletedDate: string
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

function isDocumentStatus(value: unknown): value is DocumentStatus {
  return typeof value === 'string' &&
    VALID_STATUSES.includes(value as DocumentStatus)
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'

  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  )

  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`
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
  return getString(asRecord(error).message) ||
    'An unexpected error occurred.'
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
    const action = getString(entry.action)

    if (action.startsWith('status_changed_to_')) {
      const status = action.slice('status_changed_to_'.length)
      if (isDocumentStatus(status)) return status
    }

    if (isDocumentStatus(action)) return action

    if (action === 'document_deleted') {
      const details = asRecord(entry.details)
      if (isDocumentStatus(details.previousStatus)) {
        return details.previousStatus
      }
    }
  }

  return null
}

function getOriginalStage(metadata: DataRecord): string | null {
  return getString(
    metadata.trashOriginalStage ??
    metadata.originalStageBeforeTrash,
  ) || null
}

function getDeletedInformation(trackingHistory: unknown): {
  date: string
  by: string
} {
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

export default function TrashFiles() {
  const { userProfile } = useAuthContext()

  const departmentId = normalizeDepartment(userProfile?.department)
  const userId = userProfile?.uid || ''
  const userName = userProfile?.fullName || 'Department Admin'

  const [trashFiles, setTrashFiles] = useState<TrashDocument[]>([])
  const [trashFolders, setTrashFolders] = useState<TrashFolder[]>([])
  const [expandedFolders, setExpandedFolders] = useState<
    Record<string, boolean>
  >({})

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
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

    const timer = window.setTimeout(() => setToast(null), 4000)
    return () => window.clearTimeout(timer)
  }, [toast])

  const loadTrashFiles = useCallback(async (showLoading = true) => {
    if (!departmentId || !userId) {
      setTrashFiles([])
      setTrashFolders([])
      setLoading(false)
      setRefreshing(false)
      return
    }

    if (showLoading) setLoading(true)
    else setRefreshing(true)

    try {
      const [documentsResult, foldersResult] = await Promise.all([
        supabase
          .from('documents')
          .select('*')
          .eq('department_id', departmentId)
          .eq('status', 'deleted')
          .order('updated_at', { ascending: false }),

        supabase
          .from('document_folders')
          .select(
            'id, name, department_id, created_by, deleted_at, deleted_by',
          )
          .eq('department_id', departmentId)
          .eq('created_by', userId)
          .eq('is_deleted', true)
          .order('deleted_at', { ascending: false }),
      ])

      if (documentsResult.error) throw documentsResult.error
      if (foldersResult.error) throw foldersResult.error

      const files: TrashDocument[] = (
        documentsResult.data ?? []
      ).map(row => {
        const metadata = asRecord(row.metadata)
        const deletedInfo = getDeletedInformation(row.tracking_history)

        return {
          id: String(row.id),
          fileName: getString(row.file_name),
          name:
            getString(metadata.title) ||
            getString(row.file_name) ||
            'Untitled Document',
          owner: getString(row.uploaded_by),
          ownerId: getString(row.uploaded_by_uid),
          department:
            getString(metadata.department) ||
            getString(row.department_id) ||
            departmentId,
          type: getString(row.file_type).toUpperCase(),
          size: formatFileSize(Number(row.file_size || 0)),
          folder: getString(metadata.category) || 'Uncategorized',
          folderId: getString(metadata.trashFolderId) || null,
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
        department: getString(row.department_id),
        createdBy: getString(row.created_by),
        deletedBy: getString(row.deleted_by) || 'Unknown',
        deletedDate: formatDate(row.deleted_at),
        documents: files.filter(
          file =>
            file.folderId === String(row.id) &&
            file.ownerId === userId,
        ),
      }))

      setTrashFiles(files)
      setTrashFolders(folders)
    } catch (error) {
      console.error('[TrashFiles] Loading failed:', error)
      showToast(
        'error',
        `Failed to load Trash: ${getErrorMessage(error)}`,
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [departmentId, userId, showToast])

  useEffect(() => {
    void loadTrashFiles()

    if (!departmentId || !userId) return

    let refreshTimer: ReturnType<typeof setTimeout> | undefined

    const refreshSoon = () => {
      if (refreshTimer) clearTimeout(refreshTimer)

      refreshTimer = setTimeout(() => {
        void loadTrashFiles(false)
      }, 300)
    }

    const channel = supabase
      .channel(`admin-trash-${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'documents',
          filter: `department_id=eq.${departmentId}`,
        },
        refreshSoon,
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'document_folders',
          filter: `department_id=eq.${departmentId}`,
        },
        refreshSoon,
      )
      .subscribe()

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer)
      void supabase.removeChannel(channel)
    }
  }, [departmentId, userId, loadTrashFiles])

  // Only hide documents that actually appear inside a
  // displayed deleted folder. This avoids losing documents
  // from the listing when folder ownership differs.
  const groupedDocumentIds = useMemo(() => {
    const ids = new Set<string>()

    for (const folder of trashFolders) {
      for (const doc of folder.documents) {
        ids.add(doc.id)
      }
    }

    return ids
  }, [trashFolders])

  const standaloneFiles = useMemo(
    () => trashFiles.filter(file => !groupedDocumentIds.has(file.id)),
    [trashFiles, groupedDocumentIds],
  )

  const totalItems = trashFolders.length + standaloneFiles.length

  const toggleFolder = (id: string) => {
    setExpandedFolders(previous => ({
      ...previous,
      [id]: !previous[id],
    }))
  }

  const recordDocumentAudit = async (
    action: 'Document Restored' | 'Document Permanently Deleted',
    doc: TrashDocument,
    details: string,
    previousStatus: string,
    newStatus: string,
  ): Promise<void> => {
    const filename = getDisplayName({
      fileName: doc.fileName || doc.name,
    })

    const { error } = await supabase.from('audit_logs').insert({
      action,
      actor: userName,
      target: filename,
      category: 'Document Management',
      document_id:
        action === 'Document Permanently Deleted' ? null : doc.id,
      document_name: filename,
      timestamp: new Date().toISOString(),
      metadata: {
        actorUserId: userId,
        userName,
        userRole: 'Admin',
        department: departmentId,
        documentId: doc.id,
        fileName: filename,
        file_name: filename,
        details,
        previousStatus,
        newStatus,
      },
    })

    if (error) {
      throw new Error(
        `Audit log could not be saved: ${error.message}`,
      )
    }
  }

  const recordFolderAudit = async (
    action: string,
    folder: TrashFolder,
    details: string,
  ) => {
    const { error } = await supabase.from('audit_logs').insert({
      action,
      actor: userName,
      target: folder.name,
      category: 'Folder Management',
      department: departmentId,
      timestamp: new Date().toISOString(),
      metadata: {
        actorUserId: userId,
        userName,
        userRole: 'Admin',
        folderId: folder.id,
        folderName: folder.name,
        documentCount: folder.documents.length,
        details,
      },
    })

    if (error) throw error
  }

  const restoreDocument = async (doc: TrashDocument) => {
    if (!doc.originalStatus) {
      throw new Error(
        'The original document status was not saved. Restore was cancelled.',
      )
    }

    // Prevent restoring a document separately when its
    // parent folder is still in Trash.
    if (
      doc.folderId &&
      trashFolders.some(folder => folder.id === doc.folderId)
    ) {
      throw new Error(
        'This document belongs to a deleted folder. Restore the folder instead.',
      )
    }

    const stage =
      doc.originalStage || getRestoreStage(doc.originalStatus)

    // Read current metadata before changing the document.
    const { data: current, error: readError } = await supabase
      .from('documents')
      .select('id, status, metadata, department_id')
      .eq('id', doc.id)
      .eq('department_id', departmentId)
      .eq('status', 'deleted')
      .maybeSingle()

    if (readError) throw readError

    if (!current) {
      throw new Error(
        'The document is no longer in Trash or you do not have permission.',
      )
    }

    const currentMetadata = asRecord(current.metadata)
    const cleanedMetadata = { ...currentMetadata }

    for (const key of TRASH_METADATA_KEYS) {
      delete cleanedMetadata[key]
    }

    // Restore through the existing document service so
    // its status tracking and related workflow remain active.
    await updateDocumentStatus(
      doc.id,
      doc.originalStatus,
      stage,
      userId,
      userName,
      'Document restored from Trash.',
    )

    // Remove temporary Trash metadata after restoration.
    // This update also checks the expected restored status.
    const { data: cleaned, error: metadataError } = await supabase
      .from('documents')
      .update({
        metadata: cleanedMetadata,
      })
      .eq('id', doc.id)
      .eq('department_id', departmentId)
      .eq('status', doc.originalStatus)
      .select('id')
      .maybeSingle()

    if (metadataError || !cleaned) {
      throw new Error(
        'The document status was restored, but Trash metadata cleanup failed. ' +
        (metadataError?.message || 'Check document permissions.'),
      )
    }

    try {
      await recordDocumentAudit(
        'Document Restored',
        doc,
        `Restored from Trash to status "${doc.originalStatus}".`,
        'deleted',
        doc.originalStatus,
      )

      showToast(
        'success',
        `Document restored to "${doc.originalStatus}".`,
      )
    } catch (error) {
      console.error('[TrashFiles] Restore audit failed:', error)
      showToast(
        'error',
        `Document restored, but audit logging failed: ${getErrorMessage(error)}`,
      )
    }
  }

  const restoreFolder = async (folder: TrashFolder) => {
    if (folder.createdBy !== userId) {
      throw new Error(
        'You cannot restore a folder owned by another user.',
      )
    }

    // The database function restores associated documents
    // to Verified and current_stage = verified.
    // It also cleans Trash metadata and records an audit.
    const { data, error } = await supabase.rpc(
      'restore_admin_folder_from_trash',
      {
        p_folder_id: folder.id,
        p_user_id: userId,
      },
    )

    if (error) throw error

    const restoredCount = Number(data ?? 0)

    showToast(
      'success',
      `Folder "${folder.name}" restored with ${restoredCount} Verified document(s).`,
    )
  }

  const deleteDocumentForever = async (
    doc: TrashDocument,
    recordAudit = true,
  ) => {
    await permanentlyDeleteDocument(doc.id)

    if (recordAudit) {
      try {
        await recordDocumentAudit(
          'Document Permanently Deleted',
          doc,
          'Permanently deleted the document record and its stored files from Trash.',
          'deleted',
          'permanently deleted',
        )
      } catch (error) {
        console.error(
          '[TrashFiles] Permanent delete audit failed:',
          error,
        )
        showToast(
          'error',
          `Document deleted, but audit logging failed: ${getErrorMessage(error)}`,
        )
        return
      }
    }

    showToast('success', 'Document permanently deleted.')
  }

  const deleteFolderForever = async (folder: TrashFolder) => {
    if (folder.createdBy !== userId) {
      throw new Error(
        'You cannot delete a folder owned by another user.',
      )
    }

    // Confirm the folder is still deleted and belongs
    // to the currently authenticated Admin.
    const { data: currentFolder, error: folderReadError } =
      await supabase
        .from('document_folders')
        .select('id')
        .eq('id', folder.id)
        .eq('created_by', userId)
        .eq('department_id', departmentId)
        .eq('is_deleted', true)
        .maybeSingle()

    if (folderReadError) throw folderReadError

    if (!currentFolder) {
      throw new Error(
        'The deleted folder was not found or access was denied.',
      )
    }

    const { data: currentDocuments, error: documentsError } =
      await supabase
        .from('documents')
        .select('id, metadata, uploaded_by_uid')
        .eq('department_id', departmentId)
        .eq('status', 'deleted')

    if (documentsError) throw documentsError

    const matchingDocuments = (currentDocuments ?? []).filter(row => {
      const metadata = asRecord(row.metadata)
      return getString(metadata.trashFolderId) === folder.id
    })

    // Do not silently ignore documents owned by someone else.
    // Their presence requires a separate authorized workflow.
    const otherOwnerDocuments = matchingDocuments.filter(
      row => getString(row.uploaded_by_uid) !== userId,
    )

    if (otherOwnerDocuments.length > 0) {
      throw new Error(
        'This folder contains documents owned by another user. ' +
        'Permanent deletion was cancelled to prevent data loss.',
      )
    }

    // Delete associated documents using the existing
    // document service, which handles stored file removal.
    for (const doc of matchingDocuments) {
      await permanentlyDeleteDocument(String(doc.id))
    }

    // Recheck the database before deleting the folder.
    const { data: remaining, error: remainingError } = await supabase
      .from('documents')
      .select('id, metadata')
      .eq('department_id', departmentId)
      .eq('status', 'deleted')

    if (remainingError) throw remainingError

    const hasRemainingDocuments = (remaining ?? []).some(row => {
      const metadata = asRecord(row.metadata)
      return getString(metadata.trashFolderId) === folder.id
    })

    if (hasRemainingDocuments) {
      throw new Error(
        'Some associated documents remain in Trash. ' +
        'Folder deletion was cancelled.',
      )
    }

    const { data: deletedFolder, error: folderError } = await supabase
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
        'The folder record could not be permanently deleted. Check permissions.',
      )
    }

    try {
      await recordFolderAudit(
        'Folder Permanently Deleted',
        folder,
        'Deleted the folder and its associated document records and stored files.',
      )
    } catch (error) {
      console.error('[TrashFiles] Folder audit failed:', error)
      showToast(
        'error',
        `Folder deleted, but audit logging failed: ${getErrorMessage(error)}`,
      )
      return
    }

    showToast(
      'success',
      `Folder "${folder.name}" permanently deleted.`,
    )
  }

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
        }
      } else if (target.kind === 'folder') {
        await deleteFolderForever(target.folder)
      } else {
        await deleteDocumentForever(target.document)
      }

      setModal(null)
      await loadTrashFiles(false)
    } catch (error) {
      console.error('[TrashFiles] Action failed:', error)

      showToast(
        'error',
        `${currentModal.type === 'restore' ? 'Restore' : 'Permanent deletion'} failed: ${getErrorMessage(error)}`,
      )

      await loadTrashFiles(false)
    } finally {
      setBusyId(null)
    }
  }

  const renderActionButtons = (target: TrashTarget) => {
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
          onClick={() => setModal({ type: 'restore', target })}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 dark:bg-emerald-900/20 dark:text-emerald-400 dark:hover:bg-emerald-900/30"
        >
          {busyId === id ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <RotateCcw size={16} />
          )}
          Restore
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => setModal({ type: 'delete', target })}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:bg-rose-900/20 dark:text-rose-400 dark:hover:bg-rose-900/30"
        >
          <Trash2 size={16} />
          Delete Forever
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-4 text-slate-900 dark:text-slate-100 sm:p-6 lg:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold">Trash</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Restore deleted folders and documents or permanently remove them.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadTrashFiles(false)}
          disabled={loading || refreshing || busyId !== null}
          className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
        >
          <RefreshCw
            size={16}
            className={refreshing ? 'animate-spin' : ''}
          />
          Refresh
        </button>
      </div>

      <div className="inline-flex items-center gap-3 rounded-xl bg-slate-100 px-4 py-3 dark:bg-slate-800">
        <Trash2 size={19} className="text-slate-500" />
        <span className="text-sm text-slate-600 dark:text-slate-300">
          Items in Trash:
        </span>
        <span className="font-bold">{totalItems}</span>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(item => (
            <div
              key={item}
              className="h-24 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800"
            />
          ))}
        </div>
      ) : totalItems === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-12 text-center dark:border-slate-700 dark:bg-slate-800">
          <Trash2 className="mx-auto h-12 w-12 text-slate-400" />
          <h3 className="mt-4 text-lg font-semibold">
            Trash is empty
          </h3>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Folders and documents moved to Trash will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {trashFolders.map(folder => {
            const expanded = Boolean(expandedFolders[folder.id])

            return (
              <motion.div
                key={`folder-${folder.id}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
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
                          {folder.documents.length} document(s)
                        </span>
                        <span>Deleted {folder.deletedDate}</span>
                        <span>By {folder.deletedBy}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-900/20 dark:text-amber-300">
                          Folder in Trash
                        </span>

                        <button
                          type="button"
                          onClick={() => toggleFolder(folder.id)}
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
                        This folder contains no documents currently in Trash.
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
                            <p
                              className="truncate text-sm font-medium"
                              title={getDisplayName({
                                fileName: doc.fileName || doc.name,
                              })}
                            >
                              {getDisplayName({
                                fileName: doc.fileName || doc.name,
                              })}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {doc.size}
                              {' · '}
                              Previous status:{' '}
                              {doc.originalStatus || 'Not recorded'}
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

          {standaloneFiles.map(file => (
            <motion.div
              key={`document-${file.id}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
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
                      <span>Deleted {file.deletedDate}</span>
                      <span>By {file.deletedBy}</span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        In Trash
                      </span>

                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        Previous status:{' '}
                        {file.originalStatus || 'Not recorded'}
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
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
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
                    ? `Restore "${modal.target.folder.name}" and its associated documents to Verified?`
                    : `Restore "${modal.target.document.name}" to its previous status?`
                  : modal.target.kind === 'folder'
                    ? `Permanently delete "${modal.target.folder.name}" and its associated documents? This action cannot be undone.`
                    : `Are you sure you want to permanently delete "${modal.target.document.name}"? This action cannot be undone.`}
              </p>

              {modal.type === 'restore' &&
                modal.target.kind === 'document' && (
                  <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800">
                    Previous status:{' '}
                    <strong>
                      {modal.target.document.originalStatus ||
                        'Not recorded'}
                    </strong>

                    {!modal.target.document.originalStatus && (
                      <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">
                        The original status is unavailable. Restore
                        cannot proceed safely until the previous
                        status is recovered.
                      </p>
                    )}
                  </div>
                )}

              {modal.type === 'restore' &&
                modal.target.kind === 'folder' && (
                  <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800">
                    <strong>
                      {modal.target.folder.documents.length}
                    </strong>{' '}
                    associated document(s) will be restored
                    together with this folder to Verified.
                  </div>
                )}

              {modal.type === 'delete' && (
                <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
                  {modal.target.kind === 'folder'
                    ? 'The folder, its associated document records, and stored files will be permanently removed. If deletion is interrupted, remaining items may need to be deleted again.'
                    : 'The document record and its stored files are intended to be removed permanently.'}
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
                    (
                      modal.type === 'restore' &&
                      modal.target.kind === 'document' &&
                      !modal.target.document.originalStatus
                    )
                  }
                  onClick={() => void handleConfirm()}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 ${
                    modal.type === 'restore'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {busyId !== null ? (
                    <Loader2 size={16} className="animate-spin" />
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

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 30 }}
            role="status"
            className={`fixed bottom-4 right-4 z-[120] flex max-w-md items-start gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-xl ${
              toast.type === 'success'
                ? 'bg-emerald-600'
                : 'bg-rose-600'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle size={18} className="shrink-0" />
            ) : (
              <AlertTriangle size={18} className="shrink-0" />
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
