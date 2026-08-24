import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Trash2, RotateCcw, AlertTriangle, CheckCircle } from 'lucide-react'
import { useAuthContext } from '../../context/AuthContext'
import { collection, query, where, onSnapshot, doc, deleteDoc } from 'firebase/firestore'
import { db } from '../../firebase/config'
import type { InstitutionDocument } from '../../firebase/documents'
import { updateDocumentStatus } from '../../firebase/documents'

interface TrashDocument {
  id: string
  name: string
  owner: string
  department: string
  type: string
  size: string
  folder: string
  deletedDate: string
  deletedBy: string
  daysRemaining: number
  originalStatus: string
}

export default function TrashFiles() {
  const { userProfile } = useAuthContext()
  const [trashFiles, setTrashFiles] = useState<TrashDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [restoreModal, setRestoreModal] = useState<{ open: boolean; docId: string; docName: string }>({ open: false, docId: '', docName: '' })
  const [permanentDeleteModal, setPermanentDeleteModal] = useState<{ open: boolean; docId: string; docName: string }>({ open: false, docId: '', docName: '' })
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({})
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  useEffect(() => {
    if (!userProfile) return

    const deptId = (userProfile.department || 'general').toLowerCase().trim()
    
    const q = query(
      collection(db, 'documents'),
      where('departmentId', '==', deptId),
      where('tracking.status', '==', 'deleted')
    )

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const files: TrashDocument[] = snapshot.docs.map(doc => {
        const data = doc.data() as InstitutionDocument
        const now = Date.now()
        const deletedAt = data.tracking.history?.find(h => h.action === 'deleted')?.performedAt?.toMillis() || now
        const deletedDate = new Date(deletedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        const daysRemaining = 30 - Math.floor((now - deletedAt) / (1000 * 60 * 60 * 24))

        return {
          id: doc.id,
          name: data.metadata.title || data.fileName,
          owner: data.uploadedBy,
          department: data.metadata.department,
          type: data.fileType.toUpperCase(),
          size: formatFileSize(data.fileSize),
          folder: data.metadata.category || 'General',
          deletedDate: deletedDate,
          deletedBy: data.uploadedBy,
          daysRemaining: daysRemaining > 0 ? daysRemaining : 0,
          originalStatus: data.tracking.history?.find(h => h.action !== 'deleted')?.action || 'draft'
        }
      })
      setTrashFiles(files)
      setLoading(false)
    }, (error) => {
      console.error('Error loading trash files:', error)
      setLoading(false)
    })

    return () => unsubscribe()
  }, [userProfile])

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message })
    setTimeout(() => setToast(null), 3000)
  }

  const openRestoreModal = (docId: string, docName: string) => {
    setRestoreModal({ open: true, docId, docName })
  }

  const handleRestore = async () => {
    if (!userProfile || !restoreModal.docId) return
    const { docId } = restoreModal
    setRestoreModal(prev => ({ ...prev, open: false }))
    setActionLoading(prev => ({ ...prev, [docId]: true }))
    try {
      await updateDocumentStatus(docId, 'draft', 'restore', userProfile.uid, userProfile.fullName, 'Document restored from trash')
      showToast('success', 'Document restored successfully.')
    } catch (error) {
      console.error('Restore error:', error)
      showToast('error', 'Failed to restore document.')
    } finally {
      setActionLoading(prev => ({ ...prev, [docId]: false }))
    }
  }

  const openPermanentDeleteModal = (docId: string, docName: string) => {
    setPermanentDeleteModal({ open: true, docId, docName })
  }

  const handlePermanentDelete = async () => {
    if (!userProfile || !permanentDeleteModal.docId) return
    const { docId } = permanentDeleteModal
    setPermanentDeleteModal(prev => ({ ...prev, open: false }))
    setActionLoading(prev => ({ ...prev, [docId]: true }))
    try {
      await deleteDoc(doc(db, 'documents', docId))
      showToast('success', 'Document permanently deleted.')
    } catch (error) {
      console.error('Permanent delete error:', error)
      showToast('error', 'Failed to permanently delete document.')
    } finally {
      setActionLoading(prev => ({ ...prev, [docId]: false }))
    }
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-slate-200 rounded w-1/4"></div>
          <div className="h-4 bg-slate-200 rounded w-1/2"></div>
          <div className="space-y-2 mt-8">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-16 bg-slate-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Trash</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Review deleted items with restore and permanent-delete actions before retention cleanup.
        </p>
      </div>

      {/* Stats */}
      <div className="mb-6 flex items-center gap-4">
        <div className="rounded-xl bg-slate-100 px-4 py-2 dark:bg-slate-800">
          <span className="text-sm text-slate-600 dark:text-slate-400">Items in Trash: </span>
          <span className="font-semibold text-slate-900 dark:text-white">{trashFiles.length}</span>
        </div>
      </div>

      {/* Files List */}
      {trashFiles.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-12 text-center dark:border-slate-700 dark:bg-slate-800">
          <Trash2 className="mx-auto h-12 w-12 text-slate-400" />
          <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">Trash is empty</h3>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Deleted documents will remain here temporarily with retention countdown details before automatic cleanup.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {trashFiles.map((file) => (
            <motion.div
              key={file.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-slate-900 dark:text-white truncate">{file.name}</h3>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span>{file.size}</span>
                    <span>•</span>
                    <span>{file.folder}</span>
                    <span>•</span>
                    <span>Deleted {file.deletedDate}</span>
                    <span>•</span>
                    <span className={file.daysRemaining <= 7 ? 'text-rose-600' : ''}>
                      {file.daysRemaining} days remaining
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 ml-4">
                  <button
                    onClick={() => openRestoreModal(file.id, file.name)}
                    disabled={actionLoading[file.id]}
                    className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 dark:bg-emerald-900/20 dark:text-emerald-400 dark:hover:bg-emerald-900/30"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Restore
                  </button>
                  <button
                    onClick={() => openPermanentDeleteModal(file.id, file.name)}
                    disabled={actionLoading[file.id]}
                    className="flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:bg-rose-900/20 dark:text-rose-400 dark:hover:bg-rose-900/30"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete Forever
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Restore Confirmation Modal */}
      <AnimatePresence>
        {restoreModal.open && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
            onClick={() => setRestoreModal({ open: false, docId: '', docName: '' })}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="rounded-full bg-emerald-100 p-2 dark:bg-emerald-900/30">
                  <RotateCcw className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Restore Document</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400">This will restore the document to your active files</p>
                </div>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-4 mb-4">
                <p className="text-sm text-slate-700 dark:text-slate-300">
                  Are you sure you want to restore <span className="font-semibold">"{restoreModal.docName}"</span>? The document will be moved back to your active documents.
                </p>
              </div>
              <div className="mt-4 flex items-center justify-end gap-2">
                <button
                  onClick={() => setRestoreModal({ open: false, docId: '', docName: '' })}
                  className="rounded-xl px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                >Cancel</button>
                <button
                  onClick={handleRestore}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >Restore</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Permanent Delete Confirmation Modal */}
      <AnimatePresence>
        {permanentDeleteModal.open && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
            onClick={() => setPermanentDeleteModal({ open: false, docId: '', docName: '' })}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="rounded-full bg-rose-100 p-2 dark:bg-rose-900/30">
                  <AlertTriangle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Permanent Delete</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400">This action cannot be undone</p>
                </div>
              </div>
              <div className="bg-rose-50 dark:bg-rose-900/20 rounded-xl p-4 mb-4 border border-rose-200 dark:border-rose-800">
                <p className="text-sm text-rose-800 dark:text-rose-300">
                  Are you sure you want to permanently delete <span className="font-semibold">"{permanentDeleteModal.docName}"</span>? This action cannot be undone and the document will be completely removed from the system.
                </p>
              </div>
              <div className="mt-4 flex items-center justify-end gap-2">
                <button
                  onClick={() => setPermanentDeleteModal({ open: false, docId: '', docName: '' })}
                  className="rounded-xl px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                >Cancel</button>
                <button
                  onClick={handlePermanentDelete}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
                >Delete Forever</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }}
            className={`fixed bottom-4 right-4 flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium shadow-lg ${
              toast.type === 'success' ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
            }`}
          >
            {toast.type === 'success' ? <CheckCircle className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function formatFileSize(bytes: number): string {
  if (!bytes) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return (bytes / Math.pow(k, i)).toFixed(1) + ' ' + sizes[i]
}
