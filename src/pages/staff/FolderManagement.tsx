import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Check,
  ClipboardList,
  Download,
  Eye,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  Loader2,
  Pencil,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import StaffLayout from '../../layouts/StaffLayout'
import { useAuth } from '../../hooks/useAuth'
import { supabase } from '../../supabase/config'
import {
  deleteDocument,
  getUserDocuments,
  subscribeToUserDocuments,
  updateDocumentMetadata,
  type InstitutionDocument,
} from '../../supabase/documents'

interface SavedFolder {
  id: string
  name: string
  department_id: string
  created_by: string
  is_deleted: boolean
}

type FolderOwnership = 'Staff' | 'Admin' | 'Unknown'

interface CategoryFolder {
  key: string
  id?: string
  createdBy?: string
  name: string
  ownership: FolderOwnership
  documents: InstitutionDocument[]
  isInTrash: boolean
  isReadOnly: boolean
}

function normalizeDepartment(value: string): string {
  return value.split('(')[0].trim().toLowerCase()
}

function normalizeName(value: string): string {
  return value.trim().toLocaleLowerCase()
}

function getCategory(document: InstitutionDocument): string {
  const category = document.metadata?.category

  return typeof category === 'string' && category.trim()
    ? category.trim()
    : 'Uncategorized'
}

function getTrashFolderId(
  document: InstitutionDocument,
): string | null {
  const value = document.metadata?.trashFolderId

  return typeof value === 'string' && value.trim()
    ? value.trim()
    : null
}

function isTrashedDocument(
  document: InstitutionDocument,
): boolean {
  return (
    document.status === 'deleted' &&
    document.currentStage === 'in_trash'
  )
}

function formatDate(value: string): string {
  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? 'Unknown date'
    : date.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
}

function formatSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 KB'
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function isAdminRole(role: string | undefined): boolean {
  const normalized = (role || '').trim().toLowerCase()

  return (
    normalized === 'admin' ||
    normalized === 'super-admin' ||
    normalized === 'super_admin'
  )
}

export default function FolderManagement() {
  const navigate = useNavigate()
  const { userProfile } = useAuth()

  const userId = userProfile?.uid ?? ''
  const department = userProfile?.department ?? ''

  const [documents, setDocuments] = useState<
    InstitutionDocument[]
  >([])

  const [savedFolders, setSavedFolders] = useState<
    SavedFolder[]
  >([])

  const [uploaderRoles, setUploaderRoles] = useState<
    Record<string, string>
  >({})

  const [folderModal, setFolderModal] = useState<
    'create' | 'rename' | null
  >(null)

  const [folderName, setFolderName] = useState('')
  const [savingFolder, setSavingFolder] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState<
    string | null
  >(null)

  const [deletingFolder, setDeletingFolder] = useState(false)

  const [selectedFolder, setSelectedFolder] = useState<
    string | null
  >(null)

  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [busyDocumentId, setBusyDocumentId] = useState<
    string | null
  >(null)

  const normalizedDepartment = useMemo(
    () => normalizeDepartment(department),
    [department],
  )

  // ============================================================
  // LOAD USER-VISIBLE DOCUMENTS
  // ============================================================

  useEffect(() => {
    if (!userId) {
      setDocuments([])
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')

    const unsubscribe = subscribeToUserDocuments(
      userId,
      updated => {
        setDocuments(updated)
        setLoading(false)
        setError('')
      },
      department,
    )

    return unsubscribe
  }, [userId, department])

  // ============================================================
  // RESOLVE UPLOADER ROLES
  // ============================================================

  useEffect(() => {
    const uploaderIds = [
      ...new Set(
        documents
          .map(document => document.uploadedByUid)
          .filter(Boolean),
      ),
    ]

    if (!uploaderIds.length) {
      setUploaderRoles({})
      return
    }

    let cancelled = false

    const loadRoles = async () => {
      const { data, error: rolesError } = await supabase
        .from('profiles')
        .select('id, role')
        .in('id', uploaderIds)

      if (rolesError) {
        console.warn(
          '[FolderManagement] Uploader roles unavailable:',
          rolesError,
        )

        if (!cancelled) {
          setUploaderRoles({})
        }

        return
      }

      const roles: Record<string, string> = {}

      for (const profile of data ?? []) {
        roles[String(profile.id)] = String(
          profile.role ?? '',
        )
      }

      if (!cancelled) {
        setUploaderRoles(roles)
      }
    }

    void loadRoles()

    return () => {
      cancelled = true
    }
  }, [documents])

  // ============================================================
  // LOAD SAVED FOLDERS
  // ============================================================

  const loadSavedFolders = useCallback(async () => {
    if (!normalizedDepartment) {
      setSavedFolders([])
      return
    }

    const { data, error: folderError } = await supabase
      .from('document_folders')
      .select(
        'id, name, department_id, created_by, is_deleted',
      )
      .eq('department_id', normalizedDepartment)
      .order('name')

    if (folderError) {
      throw folderError
    }

    setSavedFolders(
      (data ?? []).map(folder => ({
        id: String(folder.id),
        name: String(folder.name),
        department_id: String(folder.department_id),
        created_by: String(folder.created_by),
        is_deleted: Boolean(folder.is_deleted),
      })),
    )
  }, [normalizedDepartment])

  useEffect(() => {
    if (!userId || !normalizedDepartment) {
      return
    }

    void loadSavedFolders().catch(cause => {
      console.error(
        '[FolderManagement] Folder load failed:',
        cause,
      )

      setError(
        'Unable to load saved folders. Check folder permissions.',
      )
    })

    const channel = supabase
      .channel(`staff-folders-${userId}-${Date.now()}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'document_folders',
        },
        () => {
          void loadSavedFolders().catch(cause => {
            console.error(
              '[FolderManagement] Folder refresh failed:',
              cause,
            )
          })
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [userId, normalizedDepartment, loadSavedFolders])

  // ============================================================
  // BUILD STAFF AND ADMIN FOLDERS
  // ============================================================

  const folders = useMemo<CategoryFolder[]>(() => {
    const groups = new Map<string, CategoryFolder>()

    const savedById = new Map(
      savedFolders.map(folder => [folder.id, folder]),
    )

    const addDocument = (
      key: string,
      name: string,
      ownership: FolderOwnership,
      document: InstitutionDocument,
      options?: {
        id?: string
        createdBy?: string
        isInTrash?: boolean
      },
    ) => {
      const existing = groups.get(key)

      if (existing) {
        if (
          !existing.documents.some(
            item => item.id === document.id,
          )
        ) {
          existing.documents.push(document)
        }

        return
      }

      groups.set(key, {
        key,
        id: options?.id,
        createdBy: options?.createdBy,
        name,
        ownership,
        documents: [document],
        isInTrash: Boolean(options?.isInTrash),
        isReadOnly:
          ownership !== 'Staff' ||
          Boolean(options?.isInTrash),
      })
    }

    for (const document of documents) {
      const trashed = isTrashedDocument(document)

      // Only verified documents and eligible Admin-owned
      // trashed documents belong in this folder view.
      if (document.status !== 'Verified' && !trashed) {
        continue
      }

      const trashFolderId = getTrashFolderId(document)

      if (trashed) {
        // A trashed document without an associated folder
        // does not belong in normal Staff Folder Management.
        if (!trashFolderId) {
          continue
        }

        const savedFolder = savedById.get(trashFolderId)

        // If the folder record is visible, require it to
        // actually be deleted and Admin-owned.
        if (savedFolder) {
          if (!savedFolder.is_deleted) {
            continue
          }

          if (savedFolder.created_by === userId) {
            continue
          }

          // Admin-owned folder documents must belong to
          // the Admin who created the folder.
          if (
            savedFolder.created_by !==
            document.uploadedByUid
          ) {
            continue
          }
        }

        // The Supabase RLS policy already checks Admin
        // ownership when returning trashed documents.
        // A folder record may not itself be visible to
        // Staff because of document_folders RLS.
        //
        // Use the document's trashFolderId as the stable
        // folder identity even in that situation.
        const name =
          savedFolder?.name || getCategory(document)

        addDocument(
          `AdminTrash::${trashFolderId}`,
          name,
          'Admin',
          document,
          {
            id: trashFolderId,
            createdBy: savedFolder?.created_by,
            isInTrash: true,
          },
        )

        continue
      }

      const category = getCategory(document)

      const matchingSavedFolder = savedFolders.find(
        folder =>
          !folder.is_deleted &&
          normalizeName(folder.name) ===
            normalizeName(category) &&
          folder.created_by === document.uploadedByUid,
      )

      const uploaderRole =
        uploaderRoles[document.uploadedByUid]

      let ownership: FolderOwnership = 'Unknown'

      if (document.uploadedByUid === userId) {
        ownership = 'Staff'
      } else if (
        matchingSavedFolder &&
        matchingSavedFolder.created_by !== userId
      ) {
        ownership = 'Admin'
      } else if (isAdminRole(uploaderRole)) {
        ownership = 'Admin'
      } else if (
        uploaderRole?.toLowerCase() === 'staff'
      ) {
        ownership = 'Staff'
      }

      const key =
        `${ownership}::${normalizeName(category)}`

      addDocument(
        key,
        category,
        ownership,
        document,
        {
          id: matchingSavedFolder?.id,
          createdBy: matchingSavedFolder?.created_by,
        },
      )
    }

    // Show manually created Staff folders even when empty.
    // Do not show Staff-owned folders that were deleted.
    for (const saved of savedFolders) {
      if (
        saved.created_by !== userId ||
        saved.is_deleted
      ) {
        continue
      }

      const name = saved.name.trim()
      const key = `Staff::${normalizeName(name)}`

      const existing = groups.get(key)

      if (existing) {
        existing.id = saved.id
        existing.createdBy = saved.created_by
      } else {
        groups.set(key, {
          key,
          id: saved.id,
          createdBy: saved.created_by,
          name,
          ownership: 'Staff',
          documents: [],
          isInTrash: false,
          isReadOnly: false,
        })
      }
    }

    return [...groups.values()]
      .map(folder => ({
        ...folder,
        documents: [...folder.documents].sort(
          (a, b) =>
            new Date(b.uploadedAt).getTime() -
            new Date(a.uploadedAt).getTime(),
        ),
      }))
      .sort(
        (a, b) =>
          a.name.localeCompare(b.name) ||
          a.ownership.localeCompare(b.ownership),
      )
  }, [documents, savedFolders, uploaderRoles, userId])

  // ============================================================
  // FOLDER PERMISSIONS
  // ============================================================

  const canManageFolder = (
    folder: CategoryFolder,
  ): boolean => {
    return (
      folder.ownership === 'Staff' &&
      !folder.isInTrash &&
      !folder.isReadOnly &&
      (!folder.id || folder.createdBy === userId) &&
      folder.documents.every(
        document =>
          document.uploadedByUid === userId &&
          document.status === 'Verified',
      )
    )
  }

  // ============================================================
  // CREATE OR RENAME STAFF FOLDER
  // ============================================================

  const saveFolder = async () => {
    const name = folderName.trim()

    if (!name || !userId || !department) {
      return
    }

    if (
      folders.some(
        folder =>
          folder.ownership === 'Staff' &&
          !folder.isInTrash &&
          normalizeName(folder.name) ===
            normalizeName(name) &&
          (folderModal === 'create' ||
            folder.key !== selectedFolder),
      )
    ) {
      setError('A folder with this name already exists.')
      return
    }

    setSavingFolder(true)
    setError('')

    try {
      if (folderModal === 'create') {
        const { error: insertError } = await supabase
          .from('document_folders')
          .insert({
            name,
            department_id: normalizedDepartment,
            created_by: userId,
          })

        if (insertError) {
          throw insertError
        }
      } else {
        const folder = folders.find(
          item => item.key === selectedFolder,
        )

        if (!folder) {
          throw new Error('Folder not found.')
        }

        if (!canManageFolder(folder)) {
          throw new Error(
            'You cannot rename this folder. Admin-owned and trashed folders are read-only.',
          )
        }

        for (const document of folder.documents) {
          await updateDocumentMetadata(
            document.id,
            { category: name },
            userId,
          )
        }

        if (folder.id) {
          const { data, error: renameError } =
            await supabase
              .from('document_folders')
              .update({
                name,
                updated_at: new Date().toISOString(),
              })
              .eq('id', folder.id)
              .eq('created_by', userId)
              .eq('is_deleted', false)
              .select('id')
              .maybeSingle()

          if (renameError) {
            throw renameError
          }

          if (!data) {
            throw new Error(
              'Folder rename was not permitted.',
            )
          }
        }

        setSelectedFolder(
          `Staff::${normalizeName(name)}`,
        )

        setDocuments(
          await getUserDocuments(userId, department),
        )
      }

      await loadSavedFolders()

      setFolderModal(null)
      setFolderName('')
    } catch (cause) {
      console.error(
        '[FolderManagement] Folder save failed:',
        cause,
      )

      setError(
        cause instanceof Error
          ? cause.message
          : 'Unable to save folder.',
      )
    } finally {
      setSavingFolder(false)
    }
  }

  // ============================================================
  // REFRESH
  // ============================================================

  const refresh = useCallback(async () => {
    if (!userId) {
      return
    }

    setLoading(true)
    setError('')

    try {
      const updated = await getUserDocuments(
        userId,
        department,
      )

      setDocuments(updated)
      await loadSavedFolders()
    } catch (cause) {
      console.error(
        '[FolderManagement] Refresh failed:',
        cause,
      )

      setError(
        'Unable to load folders. Check your connection and permissions.',
      )
    } finally {
      setLoading(false)
    }
  }, [userId, department, loadSavedFolders])

  const refreshAfterFailure = async () => {
    try {
      const updated = await getUserDocuments(
        userId,
        department,
      )

      setDocuments(updated)
      await loadSavedFolders()
    } catch (cause) {
      console.error(
        '[FolderManagement] Refresh after failure failed:',
        cause,
      )
    }
  }

  // ============================================================
  // DELETE STAFF FOLDER
  // ============================================================

  
  // ============================================================
  // MOVE STAFF FOLDER AND DOCUMENTS TO TRASH
  // ============================================================

  
  // ============================================================
  // MOVE STAFF FOLDER AND DOCUMENTS TO TRASH
  // ============================================================

  const deleteFolder = async () => {
    const folder = folders.find(
      item => item.key === deleteTarget,
    )

    if (!folder || !userId || !department) {
      return
    }

    if (!canManageFolder(folder)) {
      setError(
        'Only your active Staff folders can be moved to Trash. Admin-owned folders are read-only.',
      )
      setDeleteTarget(null)
      return
    }

    setDeletingFolder(true)
    setError('')

    let resolvedFolderId = folder.id || ''

    try {
      // Verify the Staff-owned documents before creating
      // or modifying the folder record.
      const { data: rows, error: lookupError } =
        await supabase
          .from('documents')
          .select(
            'id, file_name, status, metadata, uploaded_by_uid, department_id',
          )
          .eq('department_id', normalizedDepartment)
          .eq('uploaded_by_uid', userId)
          .in('status', ['Verified', 'deleted'])

      if (lookupError) {
        throw lookupError
      }

      const matching = (rows ?? []).filter(row => {
        const metadata =
          row.metadata !== null &&
          typeof row.metadata === 'object' &&
          !Array.isArray(row.metadata)
            ? row.metadata as Record<string, unknown>
            : {}

        const category =
          typeof metadata.category === 'string' &&
          metadata.category.trim()
            ? metadata.category.trim()
            : 'Uncategorized'

        const trashFolderId =
          typeof metadata.trashFolderId === 'string'
            ? metadata.trashFolderId.trim()
            : ''

        return (
          normalizeName(category) ===
            normalizeName(folder.name) &&
          !trashFolderId
        )
      })

      const verifiedDocuments = matching.filter(
        row => row.status === 'Verified',
      )

      if (
        verifiedDocuments.length !== folder.documents.length ||
        verifiedDocuments.some(
          row =>
            !folder.documents.some(
              document => document.id === row.id,
            ),
        )
      ) {
        throw new Error(
          'Folder contents changed. Refresh and review the documents before moving the folder to Trash.',
        )
      }

      // Resolve an existing Staff-owned folder record,
      // including folders generated from OCR categories.
      if (!resolvedFolderId) {
        const { data: existingFolders, error: existingError } =
          await supabase
            .from('document_folders')
            .select('id, name, created_by, is_deleted')
            .eq('created_by', userId)
            .eq('department_id', normalizedDepartment)

        if (existingError) {
          throw existingError
        }

        const existingActiveFolder = (
          existingFolders ?? []
        ).find(saved =>
          !saved.is_deleted &&
          normalizeName(saved.name) ===
            normalizeName(folder.name),
        )

        if (existingActiveFolder) {
          resolvedFolderId = String(existingActiveFolder.id)
        } else {
          // Virtual category folders have no database ID.
          // Create one so Staff Trash can restore them.
          const { data: createdFolder, error: createError } =
            await supabase
              .from('document_folders')
              .insert({
                name: folder.name,
                department_id: normalizedDepartment,
                created_by: userId,
              })
              .select('id')
              .single()

          if (createError) {
            throw createError
          }

          resolvedFolderId = String(createdFolder.id)
        }
      }

      // Confirm that the resolved folder belongs to
      // the authenticated Staff user and is active.
      const { data: savedFolder, error: folderLookupError } =
        await supabase
          .from('document_folders')
          .select('id, name, department_id, created_by, is_deleted')
          .eq('id', resolvedFolderId)
          .eq('created_by', userId)
          .eq('department_id', normalizedDepartment)
          .eq('is_deleted', false)
          .maybeSingle()

      if (folderLookupError) {
        throw folderLookupError
      }

      if (!savedFolder) {
        throw new Error(
          'The folder is unavailable or you do not have permission to move it to Trash.',
        )
      }

      if (
        normalizeName(savedFolder.name) !==
        normalizeName(folder.name)
      ) {
        throw new Error(
          'The saved folder name does not match the selected folder.',
        )
      }

      const { data: actorProfile, error: actorError } =
        await supabase
          .from('profiles')
          .select('full_name')
          .eq('id', userId)
          .maybeSingle()

      if (actorError) {
        throw actorError
      }

      const actor =
        actorProfile?.full_name?.trim() || userId

      const deletedAt = new Date().toISOString()
      const movedDocumentNames: string[] = []

      // Move Staff-owned verified documents to Trash.
      // Stored files are preserved.
      for (const row of verifiedDocuments) {
        await deleteDocument(
          row.id,
          userId,
          actor,
        )

        const { data: trashedDocument, error: readError } =
          await supabase
            .from('documents')
            .select('metadata, status, current_stage')
            .eq('id', row.id)
            .eq('uploaded_by_uid', userId)
            .maybeSingle()

        if (readError) {
          throw readError
        }

        if (
          !trashedDocument ||
          trashedDocument.status !== 'deleted' ||
          trashedDocument.current_stage !== 'in_trash'
        ) {
          throw new Error(
            `Document "${row.file_name}" was not successfully moved to Trash.`,
          )
        }

        const currentMetadata =
          trashedDocument.metadata !== null &&
          typeof trashedDocument.metadata === 'object' &&
          !Array.isArray(trashedDocument.metadata)
            ? trashedDocument.metadata as Record<string, unknown>
            : {}

        const { data: updatedDocument, error: metadataError } =
          await supabase
            .from('documents')
            .update({
              metadata: {
                ...currentMetadata,
                trashFolderId: resolvedFolderId,
                trashFolderName: folder.name,
              },
            })
            .eq('id', row.id)
            .eq('uploaded_by_uid', userId)
            .eq('status', 'deleted')
            .eq('current_stage', 'in_trash')
            .select('id')
            .maybeSingle()

        if (metadataError) {
          throw metadataError
        }

        if (!updatedDocument) {
          throw new Error(
            `Unable to associate "${row.file_name}" with the deleted folder.`,
          )
        }

        movedDocumentNames.push(row.file_name)
      }

      // Soft-delete the folder after its verified
      // documents have been associated with it.
      const { data: updatedFolder, error: folderError } =
        await supabase
          .from('document_folders')
          .update({
            is_deleted: true,
            deleted_at: deletedAt,
            deleted_by: userId,
            updated_at: deletedAt,
          })
          .eq('id', resolvedFolderId)
          .eq('created_by', userId)
          .eq('department_id', normalizedDepartment)
          .eq('is_deleted', false)
          .select('id')
          .maybeSingle()

      if (folderError) {
        throw folderError
      }

      if (!updatedFolder) {
        throw new Error(
          'Documents were moved to Trash, but the folder could not be updated.',
        )
      }

      const { error: auditError } = await supabase
        .from('audit_logs')
        .insert({
          action: 'Folder Moved to Trash',
          actor,
          target: folder.name,
          category: 'Folder Management',
          department: normalizedDepartment,
          timestamp: deletedAt,
          metadata: {
            actorUserId: userId,
            userRole: 'Staff',
            folderId: resolvedFolderId,
            folderName: folder.name,
            documentCount: movedDocumentNames.length,
            documentNames: movedDocumentNames,
            details:
              'Staff-owned folder and its verified documents moved to Trash.',
          },
        })

      if (auditError) {
        console.error(
          '[FolderManagement] Folder moved but audit logging failed:',
          auditError,
        )
      }

      setDeleteTarget(null)
      setSelectedFolder(null)
      setSearch('')

      await refresh()
    } catch (cause) {
      console.error(
        '[FolderManagement] Move folder to Trash failed:',
        cause,
      )

      const message =
        cause instanceof Error
          ? cause.message
          : 'Unable to move folder to Trash.'

      setError(
        `${message} The operation may have been partially completed. Refresh Folder Management and Staff Trash before retrying.`,
      )

      setDeleteTarget(null)
      await refreshAfterFailure()
    } finally {
      setDeletingFolder(false)
    }
  }


  // ============================================================
  // FILTERS AND COUNTS
  // ============================================================

  const activeFolder = folders.find(
    folder => folder.key === selectedFolder,
  )

  const query = normalizeName(search)

  const visibleFolders = folders.filter(
    folder =>
      !query ||
      normalizeName(folder.name).includes(query) ||
      folder.documents.some(document =>
        normalizeName(document.fileName).includes(query),
      ),
  )

  const visibleDocuments =
    activeFolder?.documents.filter(
      document =>
        !query ||
        normalizeName(document.fileName).includes(query) ||
        normalizeName(
          String(document.metadata?.title || ''),
        ).includes(query),
    ) ?? []

  const verifiedCount = folders.reduce(
    (total, folder) =>
      total +
      folder.documents.filter(
        document => document.status === 'Verified',
      ).length,
    0,
  )

  const trashedFolderCount = folders.filter(
    folder => folder.isInTrash,
  ).length

  // ============================================================
  // BADGES
  // ============================================================

  const ownershipBadge = (folder: CategoryFolder) => {
    const colors: Record<FolderOwnership, string> = {
      Staff:
        'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300',
      Admin:
        'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-300',
      Unknown:
        'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
    }

    return (
      <span
        className={`inline-flex w-fit rounded-full border px-2 py-0.5 text-[11px] font-semibold ${colors[folder.ownership]}`}
      >
        {folder.ownership}
      </span>
    )
  }

  const trashBadge = () => (
    <span className="inline-flex w-fit items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
      <Trash2 size={11} />
      In Trash
    </span>
  )

  // ============================================================
  // VIEW OR DOWNLOAD DOCUMENT
  // ============================================================

  const openDocument = async (
    document: InstitutionDocument,
    download: boolean,
  ) => {
    setBusyDocumentId(document.id)
    setError('')

    try {
      const path = document.storagePath

      if (!path) {
        throw new Error(
          'Document storage path is missing.',
        )
      }

      const { data, error: signedError } =
        await supabase.storage
          .from('documents')
          .createSignedUrl(path, 600)

      if (signedError || !data?.signedUrl) {
        throw (
          signedError ||
          new Error('Unable to create a document link.')
        )
      }

      if (download) {
        const response = await fetch(data.signedUrl)

        if (!response.ok) {
          throw new Error('Document download failed.')
        }

        const blob = await response.blob()
        const url = URL.createObjectURL(blob)

        const anchor =
          window.document.createElement('a')

        anchor.href = url
        anchor.download =
          document.fileName || 'document'

        window.document.body.appendChild(anchor)
        anchor.click()
        anchor.remove()

        URL.revokeObjectURL(url)
      } else {
        window.open(
          data.signedUrl,
          '_blank',
          'noopener,noreferrer',
        )
      }
    } catch (cause) {
      console.error(
        '[FolderManagement] Document access failed:',
        cause,
      )

      setError(
        cause instanceof Error
          ? cause.message
          : 'Unable to access the document.',
      )
    } finally {
      setBusyDocumentId(null)
    }
  }

  // ============================================================
  // USER INTERFACE
  // ============================================================

  return (
    <StaffLayout>
      <div className="space-y-6">
        {/* HEADER */}

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-600/10 p-3 text-blue-600 dark:text-blue-400">
              <FolderOpen size={26} />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                Folder Management
              </h1>

              <p className="text-sm text-slate-500 dark:text-slate-400">
                Verified documents organized by their final
                OCR Review category.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setFolderName('')
                setError('')
                setFolderModal('create')
              }}
              disabled={!userId || !department}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <FolderPlus size={16} />
              Create Folder
            </button>

            <button
              type="button"
              onClick={() => void refresh()}
              disabled={loading || !userId}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCw
                size={16}
                className={
                  loading ? 'animate-spin' : ''
                }
              />
              Refresh
            </button>
          </div>
        </div>

        {/* STATISTICS */}

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <Folder size={17} />
              Category Folders
            </div>

            <div className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
              {folders.length}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <ShieldCheck size={17} />
              Verified Documents
            </div>

            <div className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
              {verifiedCount}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <Trash2 size={17} />
              Admin Folders in Trash
            </div>

            <div className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
              {trashedFolderCount}
            </div>
          </div>
        </div>

        {/* FOLDER CONTENT */}

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {selectedFolder && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFolder(null)
                    setSearch('')
                  }}
                  aria-label="Back to folders"
                  className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <ArrowLeft size={19} />
                </button>
              )}

              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                {activeFolder
                  ? activeFolder.name
                  : 'Category Folders'}
              </h2>

              {activeFolder &&
                ownershipBadge(activeFolder)}

              {activeFolder?.isInTrash &&
                trashBadge()}

              {activeFolder &&
                canManageFolder(activeFolder) && (
                  <div className="flex gap-1">
                    <button
                      type="button"
                      title="Rename folder"
                      onClick={() => {
                        setFolderName(
                          activeFolder.name,
                        )
                        setError('')
                        setFolderModal('rename')
                      }}
                      className="rounded-lg p-2 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-slate-800"
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      type="button"
                      title="Delete folder and documents"
                      onClick={() => {
                        setFolderModal(null)
                        setError('')
                        setDeleteTarget(
                          activeFolder.key,
                        )
                      }}
                      className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-slate-800"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                )}
            </div>

            <div className="relative w-full sm:w-72">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={search}
                onChange={event =>
                  setSearch(event.target.value)
                }
                placeholder={
                  activeFolder
                    ? 'Search documents...'
                    : 'Search folders...'
                }
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          {/* READ-ONLY NOTICE */}

          {activeFolder?.isInTrash && (
            <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
              <AlertTriangle
                size={19}
                className="mt-0.5 shrink-0"
              />

              <div>
                <p className="font-semibold">
                  Admin Folder — In Trash
                </p>

                <p className="mt-1">
                  This folder was moved to Trash by
                  its Department Admin. You may still
                  view its available documents, but
                  the folder is read-only. Only the
                  Department Admin can restore or
                  permanently delete it.
                </p>
              </div>
            </div>
          )}

          {/* DELETE CONFIRMATION */}

          {deleteTarget &&
            (() => {
              const folder = folders.find(
                item => item.key === deleteTarget,
              )

              if (
                !folder ||
                !canManageFolder(folder)
              ) {
                return null
              }

              return (
                <div
                  className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
                  role="presentation"
                >
                  <div
                    role="alertdialog"
                    aria-modal="true"
                    aria-labelledby="delete-folder-title"
                    className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900"
                  >
                    <div className="mb-3 flex items-center gap-3 text-red-600 dark:text-red-400">
                      <AlertTriangle size={26} />

                      <h3
                        id="delete-folder-title"
                        className="text-lg font-bold"
                      >
                        Move Folder to Trash?
                      </h3>
                    </div>

                    <p className="text-sm text-slate-700 dark:text-slate-200">
                      Deleting{' '}
                      <strong>
                        {folder.name}
                      </strong>{' '}
                      will permanently delete its
                      Staff-owned documents and
                      stored files.
                    </p>

                    <p className="mt-3 text-sm font-semibold text-red-600 dark:text-red-400">
                      This action cannot be undone.
                    </p>

                    <div className="mt-6 flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        disabled={deletingFolder}
                        onClick={() =>
                          setDeleteTarget(null)
                        }
                        className="rounded-lg border border-slate-300 px-4 py-2 text-sm dark:border-slate-700 dark:text-white"
                      >
                        Cancel
                      </button>

                      <button
                        type="button"
                        disabled={deletingFolder}
                        onClick={() =>
                          void deleteFolder()
                        }
                        className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        {deletingFolder && (
                          <Loader2
                            size={16}
                            className="animate-spin"
                          />
                        )}

                        Move to Trash
                      </button>
                    </div>
                  </div>
                </div>
              )
            })()}

          {/* CREATE / RENAME */}

          {folderModal && (
            <form
              onSubmit={event => {
                event.preventDefault()
                void saveFolder()
              }}
              className="mb-5 rounded-xl border border-blue-200 bg-blue-50/60 p-4 dark:border-blue-900 dark:bg-blue-950/20"
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  {folderModal === 'create'
                    ? 'Create Folder'
                    : 'Rename Folder'}
                </h3>

                <button
                  type="button"
                  onClick={() =>
                    setFolderModal(null)
                  }
                  aria-label="Close"
                  className="text-slate-500"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                <input
                  autoFocus
                  required
                  maxLength={100}
                  value={folderName}
                  onChange={event =>
                    setFolderName(
                      event.target.value,
                    )
                  }
                  placeholder="Folder name"
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />

                <button
                  type="submit"
                  disabled={
                    savingFolder ||
                    !folderName.trim()
                  }
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                >
                  {savingFolder ? (
                    <Loader2
                      size={16}
                      className="animate-spin"
                    />
                  ) : (
                    <Check size={16} />
                  )}

                  Save
                </button>
              </div>
            </form>
          )}

          {/* ERROR */}

          {error && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"
            >
              <AlertCircle
                size={18}
                className="shrink-0"
              />

              {error}
            </div>
          )}

          {/* LOADING */}

          {loading ? (
            <div className="flex items-center justify-center gap-3 py-16 text-slate-500 dark:text-slate-400">
              <Loader2
                size={22}
                className="animate-spin"
              />

              Loading folders...
            </div>
          ) : !activeFolder && !selectedFolder ? (
            /* FOLDER GRID */

            visibleFolders.length ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {visibleFolders.map(folder => (
                  <div
                    key={folder.key}
                    className={`flex items-center gap-2 rounded-xl border p-3 ${
                      folder.isInTrash
                        ? 'border-amber-200 bg-amber-50/40 dark:border-amber-900 dark:bg-amber-950/10'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFolder(
                          folder.key,
                        )
                        setSearch('')
                      }}
                      className="flex min-w-0 flex-1 items-center gap-4 rounded-lg p-1 text-left hover:bg-blue-50/50 dark:hover:bg-slate-800"
                    >
                      <Folder
                        size={34}
                        className={`shrink-0 ${
                          folder.isInTrash
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-blue-600 dark:text-blue-400'
                        }`}
                      />

                      <span className="min-w-0">
                        <span
                          className="block truncate font-semibold text-slate-900 dark:text-white"
                          title={folder.name}
                        >
                          {folder.name}
                        </span>

                        <span className="mt-1 flex flex-wrap gap-1">
                          {ownershipBadge(folder)}

                          {folder.isInTrash &&
                            trashBadge()}
                        </span>

                        <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
                          {folder.documents.length}{' '}
                          {folder.isInTrash
                            ? 'document(s) in Trash'
                            : 'verified document(s)'}
                        </span>
                      </span>
                    </button>

                    {canManageFolder(folder) && (
                      <div className="flex shrink-0 flex-col gap-1">
                        <button
                          type="button"
                          title="Rename folder"
                          onClick={() => {
                            setSelectedFolder(
                              folder.key,
                            )
                            setFolderName(
                              folder.name,
                            )
                            setError('')
                            setFolderModal('rename')
                          }}
                          className="rounded-lg p-2 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-slate-800"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          title="Delete folder and documents"
                          onClick={() => {
                            setFolderModal(null)
                            setError('')
                            setDeleteTarget(
                              folder.key,
                            )
                          }}
                          className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-slate-800"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-16 text-center">
                <FolderOpen
                  size={42}
                  className="mx-auto mb-3 text-slate-400"
                />

                <p className="font-medium text-slate-700 dark:text-slate-200">
                  {query
                    ? 'No matching folders'
                    : 'No folders yet'}
                </p>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {query
                    ? 'Try a different search.'
                    : 'Create a folder or wait for verified documents to appear.'}
                </p>
              </div>
            )
          ) : activeFolder ? (
            /* DOCUMENT LIST */

            visibleDocuments.length ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {visibleDocuments.map(document => {
                  const documentInTrash =
                    isTrashedDocument(document)

                  return (
                    <div
                      key={document.id}
                      className="flex flex-wrap items-center gap-3 py-4"
                    >
                      <FileText
                        size={24}
                        className={`shrink-0 ${
                          documentInTrash
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-blue-600 dark:text-blue-400'
                        }`}
                      />

                      <div className="min-w-0 flex-1">
                        <p
                          className="truncate font-medium text-slate-900 dark:text-white"
                          title={document.fileName}
                        >
                          {document.fileName}
                        </p>

                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {formatDate(
                            document.uploadedAt,
                          )}{' '}
                          ·{' '}
                          {formatSize(
                            document.fileSize,
                          )}{' '}
                          ·{' '}
                          {documentInTrash
                            ? 'In Trash'
                            : 'Verified'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {documentInTrash &&
                          trashBadge()}

                        <button
                          type="button"
                          disabled={
                            busyDocumentId ===
                            document.id
                          }
                          onClick={() =>
                            void openDocument(
                              document,
                              false,
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <Eye size={15} />
                          View
                        </button>

                        {!documentInTrash &&
                          !activeFolder.isInTrash && (
                            <button
                              type="button"
                              onClick={() =>
                                navigate(
                                  `/staff/ocr-review?documentId=${encodeURIComponent(
                                    document.id,
                                  )}`,
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-blue-200 px-3 py-2 text-xs font-medium text-blue-700 hover:bg-blue-50 dark:border-blue-800 dark:text-blue-300 dark:hover:bg-slate-800"
                            >
                              <ClipboardList
                                size={15}
                              />
                              View OCR Review
                            </button>
                          )}

                        {!documentInTrash &&
                          !activeFolder.isInTrash && (
                            <button
                              type="button"
                              disabled={
                                busyDocumentId ===
                                document.id
                              }
                              onClick={() =>
                                void openDocument(
                                  document,
                                  true,
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                            >
                              <Download size={15} />
                              Download
                            </button>
                          )}
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="py-12 text-center text-sm text-slate-500">
                This folder is empty.
              </p>
            )
          ) : (
            <div className="py-12 text-center text-sm text-slate-500">
              This folder is no longer available.

              <button
                type="button"
                onClick={() => {
                  setSelectedFolder(null)
                  setSearch('')
                }}
                className="ml-2 font-medium text-blue-600"
              >
                Back to folders
              </button>
            </div>
          )}
        </div>
      </div>
    </StaffLayout>
  )
}