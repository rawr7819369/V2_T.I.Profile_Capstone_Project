
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Download,
  Eye,
  ClipboardList,
  FileText,
  Folder,
  FolderOpen,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  AlertCircle,
  FolderPlus,
  Pencil,
  X,
  Check,
  Trash2,
  AlertTriangle,
  Lock,
} from 'lucide-react'

import AdminLayout from '../../layouts/AdminLayout'
import { useAuth } from '../../hooks/useAuth'
import { supabase } from '../../supabase/config'
import {
  getDepartmentDocuments,
  getAssignedDocuments,
  type InstitutionDocument,
} from '../../supabase/documents'

type FolderOwnership = 'Staff' | 'Admin' | 'Unknown'

interface SavedFolder {
  id: string
  name: string
  department_id: string
  created_by: string
  folder_ownership: string | null
  is_deleted: boolean
}

interface CategoryFolder {
  id?: string
  createdBy?: string
  key: string
  name: string
  ownership: FolderOwnership
  documents: InstitutionDocument[]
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

function getOwnership(role: string | undefined): FolderOwnership {
  const normalized = role?.trim().toLowerCase()

  if (normalized === 'staff') return 'Staff'

  if (
    normalized === 'admin' ||
    normalized === 'super-admin' ||
    normalized === 'super_admin'
  ) {
    return 'Admin'
  }

  return 'Unknown'
}

function makeFolderKey(
  ownership: FolderOwnership,
  name: string,
  creatorId?: string,
): string {
  const category = normalizeName(name)

  if (ownership === 'Admin') {
    return `Admin::${creatorId || 'unknown'}::${category}`
  }

  return `${ownership}::${category}`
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
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB'

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function FolderManagement() {
  const navigate = useNavigate()
  const { userProfile } = useAuth()

  const userId = userProfile?.uid ?? ''
  const department = userProfile?.department ?? ''
  const departmentId = normalizeDepartment(department)

  const [documents, setDocuments] = useState<InstitutionDocument[]>([])
  const [savedFolders, setSavedFolders] = useState<SavedFolder[]>([])
  const [uploaderRoles, setUploaderRoles] = useState<Record<string, string>>({})

  const [folderModal, setFolderModal] = useState<'create' | 'rename' | null>(
    null,
  )
  const [folderName, setFolderName] = useState('')
  const [savingFolder, setSavingFolder] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)
  const [deletingFolder, setDeletingFolder] = useState(false)

  const [selectedFolder, setSelectedFolder] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyDocumentId, setBusyDocumentId] = useState<string | null>(null)

  const loadDocuments = useCallback(async (): Promise<
    InstitutionDocument[]
  > => {
    if (!userId || !departmentId) return []

    const [departmentDocs, assignedDocs] = await Promise.all([
      getDepartmentDocuments(departmentId),
      getAssignedDocuments(userId),
    ])

    const merged = new Map<string, InstitutionDocument>()

    for (const doc of [...departmentDocs, ...assignedDocs]) {
      if (normalizeDepartment(doc.departmentId || '') !== departmentId) {
        continue
      }

      if (doc.status === 'deleted') continue

      merged.set(doc.id, doc)
    }

    return [...merged.values()]
  }, [userId, departmentId])

  const loadSavedFolders = useCallback(async () => {
    if (!departmentId || !userId) {
      setSavedFolders([])
      return
    }

    const { data, error: folderError } = await supabase
      .from('document_folders')
      .select(
        'id, name, department_id, created_by, folder_ownership, is_deleted',
      )
      .eq('department_id', departmentId)
      .eq('is_deleted', false)
      .order('name')

    if (folderError) throw folderError

    setSavedFolders((data ?? []) as SavedFolder[])
  }, [departmentId, userId])

  useEffect(() => {
    if (!userId || !departmentId) {
      setDocuments([])
      setLoading(false)
      return
    }

    let cancelled = false

    const reload = async () => {
      try {
        const updated = await loadDocuments()

        if (!cancelled) {
          setDocuments(updated)
          setError('')
          setLoading(false)
        }
      } catch (cause) {
        console.error(
          '[AdminFolderManagement] Document load failed:',
          cause,
        )

        if (!cancelled) {
          setError('Unable to load department documents.')
          setLoading(false)
        }
      }
    }

    setLoading(true)
    void reload()

    const channel = supabase
      .channel(`admin-folder-documents-${userId}-${Date.now()}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'documents',
        },
        () => {
          void reload()
        },
      )
      .subscribe()

    return () => {
      cancelled = true
      void supabase.removeChannel(channel)
    }
  }, [userId, departmentId, loadDocuments])

  useEffect(() => {
    const uploaderIds = [
      ...new Set([
        ...documents
          .filter(doc => doc.status === 'Verified')
          .map(doc => doc.uploadedByUid)
          .filter(Boolean),
        ...savedFolders.map(folder => folder.created_by).filter(Boolean),
      ]),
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
        if (!cancelled) setUploaderRoles({})
        return
      }

      const roles: Record<string, string> = {}

      for (const profile of data ?? []) {
        roles[String(profile.id)] = String(profile.role ?? '')
      }

      if (!cancelled) setUploaderRoles(roles)
    }

    void loadRoles()

    return () => {
      cancelled = true
    }
  }, [documents, savedFolders])

  useEffect(() => {
    if (!userId || !departmentId) return

    void loadSavedFolders().catch(cause => {
      console.error('[FolderManagement] Folder load failed:', cause)
      setError('Unable to load saved folders. Check folder permissions.')
    })

    const channel = supabase
      .channel(`admin-folders-${userId}-${Date.now()}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'document_folders',
        },
        () => {
          void loadSavedFolders().catch(console.error)
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [userId, departmentId, loadSavedFolders])

  const folders = useMemo<CategoryFolder[]>(() => {
    const groups = new Map<string, CategoryFolder>()

    for (const document of documents) {
      if (document.status !== 'Verified') continue

      const name = getCategory(document)
      const uploaderId = document.uploadedByUid

      const ownership =
        uploaderId === userId
          ? 'Admin'
          : getOwnership(uploaderRoles[uploaderId])

      const creatorId =
        ownership === 'Admin' ? uploaderId : undefined

      const key = makeFolderKey(ownership, name, creatorId)
      const existing = groups.get(key)

      if (existing) {
        existing.documents.push(document)
      } else {
        groups.set(key, {
          key,
          name,
          ownership,
          createdBy: creatorId,
          documents: [document],
        })
      }
    }

    for (const saved of savedFolders) {
      const ownership =
        saved.folder_ownership?.toLowerCase() === 'staff'
          ? 'Staff'
          : saved.folder_ownership?.toLowerCase() === 'admin'
            ? 'Admin'
            : getOwnership(uploaderRoles[saved.created_by])

      const name = saved.name.trim()
      const creatorId =
        ownership === 'Admin' ? saved.created_by : undefined

      const key = makeFolderKey(ownership, name, creatorId)
      const existing = groups.get(key)

      if (existing) {
        existing.id = saved.id
        existing.createdBy =
          ownership === 'Admin'
            ? saved.created_by
            : existing.createdBy ?? saved.created_by
      } else {
        groups.set(key, {
          key,
          name,
          ownership,
          id: saved.id,
          createdBy: saved.created_by,
          documents: [],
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
          a.ownership.localeCompare(b.ownership) ||
          (a.createdBy ?? '').localeCompare(b.createdBy ?? ''),
      )
  }, [documents, savedFolders, uploaderRoles, userId])

  const canManageFolder = useCallback(
    (folder: CategoryFolder): boolean => {
      if (!userId || !departmentId) return false

      if (folder.ownership === 'Staff') return true

      if (folder.ownership === 'Admin') {
        return folder.createdBy === userId
      }

      return false
    },
    [userId, departmentId],
  )

  const refreshAfterFailure = async () => {
    try {
      const [updated] = await Promise.all([
        loadDocuments(),
        loadSavedFolders(),
      ])

      setDocuments(updated)
    } catch (cause) {
      console.error(
        '[FolderManagement] Refresh after failure failed:',
        cause,
      )
    }
  }

  const saveFolder = async () => {
    const name = folderName.trim()

    if (!name || !userId || !departmentId || !folderModal) return

    setSavingFolder(true)
    setError('')

    try {
      if (folderModal === 'create') {
        const duplicate = folders.some(
          folder =>
            folder.ownership === 'Admin' &&
            folder.createdBy === userId &&
            normalizeName(folder.name) === normalizeName(name),
        )

        if (duplicate) {
          throw new Error('You already have an Admin folder with this name.')
        }

        const { error: insertError } = await supabase
          .from('document_folders')
          .insert({
            name,
            department_id: departmentId,
            created_by: userId,
            folder_ownership: 'admin',
            is_deleted: false,
          })

        if (insertError) throw insertError
      } else {
        const folder = folders.find(item => item.key === selectedFolder)

        if (!folder) throw new Error('Folder not found.')

        if (!canManageFolder(folder)) {
          throw new Error(
            'You cannot rename a folder belonging to another Admin.',
          )
        }

        const duplicate = folders.some(
          item =>
            item.key !== folder.key &&
            item.ownership === folder.ownership &&
            (folder.ownership === 'Staff' ||
              item.createdBy === folder.createdBy) &&
            normalizeName(item.name) === normalizeName(name),
        )

        if (duplicate) {
          throw new Error('A folder with this name already exists.')
        }

        if (
          folder.ownership === 'Admin' &&
          folder.createdBy !== userId
        ) {
          throw new Error('You cannot rename another Admin folder.')
        }

        const { data: renamedId, error: renameError } =
          await supabase.rpc('rename_admin_folder', {
            p_folder_name: folder.name,
            p_new_name: name,
            p_department_id: departmentId,
            p_user_id: userId,
            p_folder_ownership: folder.ownership.toLowerCase(),
            p_folder_creator_id:
              folder.ownership === 'Admin'
                ? folder.createdBy
                : folder.createdBy ?? userId,
          })

        if (renameError) throw renameError

        if (!renamedId) {
          throw new Error('Supabase did not confirm the folder rename.')
        }

        setSelectedFolder(
          makeFolderKey(folder.ownership, name, folder.createdBy),
        )
      }

      const [updated] = await Promise.all([
        loadDocuments(),
        loadSavedFolders(),
      ])

      setDocuments(updated)
      setFolderModal(null)
      setFolderName('')
    } catch (cause) {
      console.error('[FolderManagement] Folder save failed:', cause)
      setError(
        cause instanceof Error ? cause.message : 'Unable to save folder.',
      )
      await refreshAfterFailure()
    } finally {
      setSavingFolder(false)
    }
  }

  const deleteFolder = async () => {
    const folder = folders.find(item => item.key === deleteTarget)

    if (!folder || !userId || !departmentId) return

    if (!canManageFolder(folder)) {
      setError('You cannot move another Admin folder to Trash.')
      setDeleteTarget(null)
      return
    }

    setDeletingFolder(true)
    setError('')

    try {
      const { data: folderId, error: moveError } = await supabase.rpc(
        'move_admin_folder_to_trash',
        {
          p_folder_name: folder.name,
          p_department_id: departmentId,
          p_user_id: userId,
          p_folder_ownership: folder.ownership.toLowerCase(),
          p_folder_creator_id:
            folder.ownership === 'Admin'
              ? folder.createdBy
              : folder.createdBy ?? userId,
        },
      )

      if (moveError) throw moveError

      if (!folderId) {
        throw new Error(
          'Supabase did not confirm that the folder was moved to Trash.',
        )
      }

      setDeleteTarget(null)
      setSelectedFolder(null)
      setSearch('')

      const [updated] = await Promise.all([
        loadDocuments(),
        loadSavedFolders(),
      ])

      setDocuments(updated)
    } catch (cause) {
      console.error('[FolderManagement] Move to Trash failed:', cause)

      setError(
        cause instanceof Error
          ? cause.message
          : 'Unable to move folder to Trash.',
      )

      setDeleteTarget(null)
      await refreshAfterFailure()
    } finally {
      setDeletingFolder(false)
    }
  }

  const refresh = useCallback(async () => {
    if (!userId) return

    setLoading(true)
    setError('')

    try {
      const updated = await loadDocuments()
      setDocuments(updated)
      await loadSavedFolders()
    } catch (cause) {
      console.error('[FolderManagement] Failed to load documents:', cause)
      setError(
        'Unable to load folders. Check your connection and document permissions.',
      )
    } finally {
      setLoading(false)
    }
  }, [userId, loadSavedFolders, loadDocuments])

  const ownershipBadge = (folder: CategoryFolder) => {
    const colors = {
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

  const activeFolder = folders.find(
    folder => folder.key === selectedFolder,
  )

  const query = search.trim().toLocaleLowerCase()

  const visibleFolders = folders.filter(
    folder =>
      !query ||
      folder.name.toLocaleLowerCase().includes(query) ||
      folder.documents.some(doc =>
        doc.fileName.toLocaleLowerCase().includes(query),
      ),
  )

  const visibleDocuments =
    activeFolder?.documents.filter(
      doc =>
        !query ||
        doc.fileName.toLocaleLowerCase().includes(query) ||
        (doc.metadata?.title || '')
          .toLocaleLowerCase()
          .includes(query),
    ) ?? []

  const verifiedCount = folders.reduce(
    (total, folder) => total + folder.documents.length,
    0,
  )

  const openDocument = async (
    document: InstitutionDocument,
    download: boolean,
  ) => {
    if (busyDocumentId === document.id) return

    const tab = download ? null : window.open('about:blank', '_blank')

    if (tab) {
      tab.opener = null
      tab.document.title = 'Opening document…'
      tab.document.body.textContent = 'Opening document…'
    }

    setBusyDocumentId(document.id)
    setError('')

    try {
      if (!download && !tab) {
        throw new Error(
          'Your browser blocked the document tab. Please allow pop-ups and try again.',
        )
      }

      const path = document.storagePath?.trim()

      if (!path || /^(https?:|blob:)/i.test(path)) {
        throw new Error('Document storage path is missing or invalid.')
      }

      const { data: blob, error: storageError } =
        await supabase.storage.from('documents').download(path)

      if (storageError || !blob) {
        throw (
          storageError ||
          new Error('Unable to retrieve the document from Storage.')
        )
      }

      const objectUrl = URL.createObjectURL(blob)

      if (download) {
        const anchor = window.document.createElement('a')

        anchor.href = objectUrl
        anchor.download = document.fileName || 'document'
        anchor.style.display = 'none'

        window.document.body.appendChild(anchor)
        anchor.click()
        anchor.remove()

        window.setTimeout(() => {
          URL.revokeObjectURL(objectUrl)
        }, 60_000)
      } else if (tab && !tab.closed) {
        tab.location.replace(objectUrl)
      } else {
        URL.revokeObjectURL(objectUrl)
        throw new Error(
          'The document tab was closed before it could open.',
        )
      }
    } catch (cause) {
      if (tab && !tab.closed) tab.close()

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

  return (
    <AdminLayout>
      <div className="space-y-6">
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
                Verified documents organized by their final OCR Review category.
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
                className={loading ? 'animate-spin' : ''}
              />
              Refresh
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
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
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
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
                {activeFolder ? activeFolder.name : 'Category Folders'}
              </h2>

              {activeFolder && ownershipBadge(activeFolder)}

              {activeFolder && !canManageFolder(activeFolder) && (
                <span
                  title="View only"
                  className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400"
                >
                  <Lock size={13} />
                  View only
                </span>
              )}

              {activeFolder && canManageFolder(activeFolder) && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    title="Rename folder"
                    onClick={() => {
                      setFolderName(activeFolder.name)
                      setError('')
                      setFolderModal('rename')
                    }}
                    className="rounded-lg p-2 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-slate-800"
                  >
                    <Pencil size={17} />
                  </button>

                  <button
                    type="button"
                    title="Move folder and documents to Trash"
                    onClick={() => {
                      setFolderModal(null)
                      setError('')
                      setDeleteTarget(activeFolder.key)
                    }}
                    className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-slate-800"
                  >
                    <Trash2 size={17} />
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
                onChange={event => setSearch(event.target.value)}
                placeholder={
                  activeFolder
                    ? 'Search documents...'
                    : 'Search folders or documents...'
                }
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-3 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          {deleteTarget && (() => {
            const folder = folders.find(
              item => item.key === deleteTarget,
            )

            return folder ? (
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
                  <div className="mb-3 flex items-center gap-3 text-amber-600 dark:text-amber-400">
                    <AlertTriangle size={26} />
                    <h3
                      id="delete-folder-title"
                      className="text-lg font-bold"
                    >
                      Move Folder to Trash?
                    </h3>
                  </div>

                  <p className="text-sm text-slate-700 dark:text-slate-200">
                    Move <strong>{folder.name}</strong> and its{' '}
                    <strong>
                      {folder.documents.length} verified document(s)
                    </strong>{' '}
                    to Trash?
                  </p>

                  <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                    The folder and its documents will be removed from
                    Folder Management, but their files will not be
                    permanently deleted. Folder restoration requires
                    the Trash module to support these folder records.
                  </p>

                  <div className="mt-6 flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      disabled={deletingFolder}
                      onClick={() => setDeleteTarget(null)}
                      className="rounded-lg border border-slate-300 px-4 py-2 text-sm dark:border-slate-700 dark:text-white"
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      disabled={deletingFolder}
                      onClick={() => void deleteFolder()}
                      className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                    >
                      {deletingFolder && (
                        <Loader2
                          size={16}
                          className="animate-spin"
                        />
                      )}
                      <Trash2 size={16} />
                      Move to Trash
                    </button>
                  </div>
                </div>
              </div>
            ) : null
          })()}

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
                  onClick={() => setFolderModal(null)}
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
                  onChange={event => setFolderName(event.target.value)}
                  placeholder="Folder name"
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />

                <button
                  type="submit"
                  disabled={savingFolder || !folderName.trim()}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                >
                  {savingFolder ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Check size={16} />
                  )}
                  Save
                </button>
              </div>
            </form>
          )}

          {error && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"
            >
              <AlertCircle size={18} className="shrink-0" />
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center gap-3 py-16 text-slate-500 dark:text-slate-400">
              <Loader2 size={22} className="animate-spin" />
              Loading folders...
            </div>
          ) : !activeFolder && !selectedFolder ? (
            visibleFolders.length ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {visibleFolders.map(folder => (
                  <div
                    key={folder.key}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFolder(folder.key)
                        setSearch('')
                      }}
                      className="flex min-w-0 flex-1 items-center gap-4 rounded-lg p-1 text-left hover:bg-blue-50/50 dark:hover:bg-slate-800"
                    >
                      <Folder
                        size={34}
                        className="shrink-0 text-blue-600 dark:text-blue-400"
                      />

                      <span className="min-w-0">
                        <span
                          className="block truncate font-semibold text-slate-900 dark:text-white"
                          title={folder.name}
                        >
                          {folder.name}
                        </span>

                        <span className="mt-1 flex flex-wrap items-center gap-2">
                          {ownershipBadge(folder)}

                          {!canManageFolder(folder) && (
                            <span
                              title="View only"
                              className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400"
                            >
                              <Lock size={12} />
                              View only
                            </span>
                          )}
                        </span>

                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {folder.documents.length} verified{' '}
                          {folder.documents.length === 1
                            ? 'document'
                            : 'documents'}
                        </span>
                      </span>
                    </button>

                    {canManageFolder(folder) && (
                      <div className="flex shrink-0 flex-col gap-1">
                        <button
                          type="button"
                          title="Rename folder"
                          onClick={() => {
                            setSelectedFolder(folder.key)
                            setFolderName(folder.name)
                            setError('')
                            setFolderModal('rename')
                          }}
                          className="rounded-lg p-2 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-slate-800"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          title="Move folder and documents to Trash"
                          onClick={() => {
                            setFolderModal(null)
                            setError('')
                            setDeleteTarget(folder.key)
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
                  {query ? 'No matching folders' : 'No folders yet'}
                </p>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {query
                    ? 'Try a different search.'
                    : 'Create a folder or wait for verified documents to appear automatically.'}
                </p>
              </div>
            )
          ) : activeFolder ? (
            visibleDocuments.length ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {visibleDocuments.map(document => (
                  <div
                    key={document.id}
                    className="flex flex-wrap items-center gap-3 py-4"
                  >
                    <FileText
                      size={24}
                      className="shrink-0 text-blue-600 dark:text-blue-400"
                    />

                    <div className="min-w-0 flex-1">
                      <p
                        className="truncate font-medium text-slate-900 dark:text-white"
                        title={document.fileName}
                      >
                        {document.fileName}
                      </p>

                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {formatDate(document.uploadedAt)}
                        {' · '}
                        {formatSize(document.fileSize)}
                        {' · Verified'}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busyDocumentId === document.id}
                        onClick={() =>
                          void openDocument(document, false)
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Eye size={15} />
                        View
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            `/admin/ocr?documentId=${encodeURIComponent(document.id)}`,
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-violet-200 px-3 py-2 text-xs font-medium text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300 dark:hover:bg-slate-800"
                      >
                        <ClipboardList size={15} />
                        View OCR Review
                      </button>

                      <button
                        type="button"
                        disabled={busyDocumentId === document.id}
                        onClick={() =>
                          void openDocument(document, true)
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                      >
                        <Download size={15} />
                        Download
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-12 text-center text-sm text-slate-500">
                This folder is empty.
              </p>
            )
          ) : (
            <div className="py-12 text-center text-sm text-slate-500">
              This folder no longer has verified documents.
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
    </AdminLayout>
  )
}
