import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search, Download, Eye, Trash2, Archive, FileText, Calendar, User,
  FolderOpen, Tag, ShieldCheck, Clock, CheckCircle, XCircle, Loader2,
  AlertTriangle, Copy, Bell
} from 'lucide-react'
import AdminLayout from '../../layouts/AdminLayout'
import {
  updateDocumentStatus,
  archiveDocument,
  type InstitutionDocument,
} from '../../firebase/documents'
import { useAuthContext } from '../../context/AuthContext'
import { useAuditLog } from '../../context/AuditLogContext'
import {
  collection, query, where, onSnapshot,
  type Unsubscribe
} from 'firebase/firestore'
import { db } from '../../firebase/config'
import { supabase } from '../../supabase/config'
import { downloadFileWithFallback } from '../../utils/download'

type FilterStatus = 'all' | 'draft' | 'pending_review' | 'approved' | 'rejected' | 'archived'
type SortOption = 'date_desc' | 'date_asc' | 'name_asc' | 'name_desc' | 'size_desc' | 'size_asc'

interface Toast { id: string; type: 'success' | 'error' | 'info'; message: string }

// ── helpers ────────────────────────────────────────────────────────────────────

function safeMillis(ts: any): number {
  try { return ts?.toMillis ? ts.toMillis() : 0 } catch { return 0 }
}

function formatFileSize(bytes: number) {
  if (!bytes) return '0 B'
  const k = 1024, sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return (bytes / Math.pow(k, i)).toFixed(1) + ' ' + sizes[i]
}

function getStatusColor(status: string) {
  switch (status) {
    case 'draft':        return 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
    case 'pending_review': return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
    case 'approved':    return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
    case 'rejected':    return 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
    case 'archived':    return 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300'
    default:            return 'bg-slate-100 text-slate-700'
  }
}

// ── Supabase: copy file from staff path → admin path ──────────────────────────
async function copyToAdminStorage(doc: InstitutionDocument): Promise<string | null> {
  try {
    const srcPath = doc.storagePath
    if (!srcPath) return null

    // Download the original file bytes
    const { data: blob, error: dlErr } = await supabase.storage
      .from('documents')
      .download(srcPath)
    if (dlErr || !blob) {
      console.warn('Could not download original file for admin copy:', dlErr)
      return null
    }

    // Upload under admin-documents/ so admin has their own copy
    const ts = Date.now()
    const safeName = doc.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')
    const adminPath = `admin-documents/${doc.departmentId}/${ts}_${safeName}`

    const { error: upErr } = await supabase.storage
      .from('documents')
      .upload(adminPath, blob, { upsert: true })

    if (upErr) {
      console.warn('Could not upload admin copy:', upErr)
      return null
    }

    const { data: urlData } = supabase.storage.from('documents').getPublicUrl(adminPath)
    return urlData.publicUrl
  } catch (e) {
    console.error('copyToAdminStorage error:', e)
    return null
  }
}

// ── Main component ─────────────────────────────────────────────────────────────
export default function DocumentManagement() {
  const { userProfile } = useAuthContext()
  const { logAction } = useAuditLog()

  // documents state
  const [allDocs, setAllDocs]             = useState<InstitutionDocument[]>([])
  const [pendingDocs, setPendingDocs]     = useState<InstitutionDocument[]>([])
  const [filteredDocs, setFilteredDocs]   = useState<InstitutionDocument[]>([])
  const [stats, setStats]                 = useState<any>(null)
  const [loading, setLoading]             = useState(true)
  const [connected, setConnected]         = useState(false)

  // filter / sort
  const [searchQuery, setSearchQuery]     = useState('')
  const [statusFilter, setStatusFilter]   = useState<FilterStatus>('all')
  const [sortBy, setSortBy]               = useState<SortOption>('date_desc')
  const [activeTab, setActiveTab]         = useState<'active' | 'archived'>('active')

  // action states
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({})
  const [toasts, setToasts]               = useState<Toast[]>([])

  // reject modal
  const [rejectModal, setRejectModal]     = useState<{ open: boolean; docId: string; reason: string }>({ open: false, docId: '', reason: '' })

  // delete confirmation modal
  const [deleteModal, setDeleteModal]     = useState<{ open: boolean; docId: string; docName: string }>({ open: false, docId: '', docName: '' })

  const unsubAll    = useRef<Unsubscribe | null>(null)
  const unsubPending = useRef<Unsubscribe | null>(null)

  // ── Toast helpers ────────────────────────────────────────────────────────────
  const addToast = useCallback((type: Toast['type'], message: string) => {
    const id = Math.random().toString(36).slice(2)
    setToasts(prev => [...prev, { id, type, message }])
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000)
  }, [])

  // ── Real-time listeners ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!userProfile) return
    const deptId = (userProfile.department || 'general').toLowerCase().trim()

    setLoading(true)

    // ── listener 1: ALL documents for this department ────────────────────────
    // Note: no orderBy here to avoid composite index requirement; sorted client-side
    const allQ = query(
      collection(db, 'documents'),
      where('departmentId', '==', deptId)
    )
    unsubAll.current = onSnapshot(
      allQ,
      (snap) => {
        const docs = snap.docs.map(d => d.data() as InstitutionDocument)
        setAllDocs(docs)
        setLoading(false)
        setConnected(true)
        // Recompute stats client-side from live data
        setStats({
          total: docs.length,
          byStatus: {
            draft:          docs.filter(d => d.tracking.status === 'draft').length,
            pending_review: docs.filter(d => d.tracking.status === 'pending_review').length,
            approved:       docs.filter(d => d.tracking.status === 'approved').length,
            rejected:       docs.filter(d => d.tracking.status === 'rejected').length,
            archived:       docs.filter(d => d.tracking.status === 'archived').length,
          },
        })
      },
      (err) => {
        console.error('Real-time all-docs error:', err)
        setLoading(false)
        setConnected(false)
        addToast('error', 'Real-time connection lost. Reconnecting…')
      }
    )

    // ── listener 2: PENDING docs assigned to this admin ──────────────────────
    // Note: no orderBy to avoid composite index requirement; sorted client-side
    const pendingQ = query(
      collection(db, 'documents'),
      where('departmentId', '==', deptId),
      where('tracking.status', '==', 'pending_review')
    )
    unsubPending.current = onSnapshot(
      pendingQ,
      (snap) => {
        const docs = snap.docs.map(d => d.data() as InstitutionDocument)
        // sort client-side
        docs.sort((a, b) => safeMillis(b.uploadedAt) - safeMillis(a.uploadedAt))
        setPendingDocs(docs)
        if (snap.docChanges().some(c => c.type === 'added') && docs.length > 0) {
          // notify only when a new doc arrives
        }
      },
      (err) => console.error('Real-time pending error:', err)
    )

    return () => {
      unsubAll.current?.()
      unsubPending.current?.()
    }
  }, [userProfile, addToast])

  // ── Filter and sort documents ───────────────────────────────────────────────
  useEffect(() => {
    let result = [...allDocs]

    // Filter by tab (active vs archived)
    if (activeTab === 'active') {
      result = result.filter(doc => doc.tracking.status !== 'archived' && doc.tracking.status !== 'deleted')
    } else {
      result = result.filter(doc => doc.tracking.status === 'archived')
    }

    // Filter by status (only for active tab)
    if (activeTab === 'active' && statusFilter !== 'all') {
      result = result.filter(doc => doc.tracking.status === statusFilter)
    }

    // Filter by search
    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      result = result.filter(doc =>
        doc.metadata.title.toLowerCase().includes(q) ||
        doc.fileName.toLowerCase().includes(q) ||
        doc.uploadedBy?.toLowerCase().includes(q)
      )
    }

    // Sort
    result.sort((a, b) => {
      const aTime = safeMillis(a.uploadedAt)
      const bTime = safeMillis(b.uploadedAt)
      switch (sortBy) {
        case 'date_asc':  return aTime - bTime
        case 'date_desc': return bTime - aTime
        case 'name_asc':  return a.metadata.title.localeCompare(b.metadata.title)
        case 'name_desc': return b.metadata.title.localeCompare(a.metadata.title)
        case 'size_asc':  return (a.fileSize || 0) - (b.fileSize || 0)
        case 'size_desc': return (b.fileSize || 0) - (a.fileSize || 0)
        default: return 0
      }
    })

    setFilteredDocs(result)
  }, [allDocs, statusFilter, searchQuery, sortBy, activeTab])

  // ── Approve ──────────────────────────────────────────────────────────────────
  const handleApprove = async (doc: InstitutionDocument) => {
    if (!userProfile) return
    setActionLoading(prev => ({ ...prev, [doc.id]: true }))
    try {
      // 1. Copy file to admin-documents in Supabase
      const adminUrl = await copyToAdminStorage(doc)

      // 2. Update Firestore status
      await updateDocumentStatus(
        doc.id,
        'approved',
        'admin_approval',
        userProfile.uid,
        userProfile.fullName,
        adminUrl
          ? `Approved by admin. Admin copy stored at: ${adminUrl}`
          : 'Document approved by department admin'
      )

      // 3. If we got an admin copy URL, persist it back to the doc
      if (adminUrl) {
        const { updateDoc, doc: fsDoc } = await import('firebase/firestore')
        await updateDoc(fsDoc(db, 'documents', doc.id), { adminFileUrl: adminUrl })
      }

      addToast('success', `"${doc.metadata.title}" approved & admin copy saved.`)
      
      // Log the approval action
      await logAction(
        'Document Approved',
        `Approved document "${doc.metadata.title}" submitted by ${doc.uploadedBy}`,
        'document',
        { documentId: doc.id, documentName: doc.metadata.title, targetUserId: doc.uploadedByUid, targetUserName: doc.uploadedBy }
      )
    } catch (error) {
      console.error('Approve error:', error)
      addToast('error', 'Failed to approve document. Try again.')
    } finally {
      setActionLoading(prev => ({ ...prev, [doc.id]: false }))
    }
  }

  // ── Reject (with reason modal) ───────────────────────────────────────────────
  const openRejectModal = (docId: string) => setRejectModal({ open: true, docId, reason: '' })

  const handleRejectConfirm = async () => {
    if (!userProfile || !rejectModal.docId) return
    const { docId, reason } = rejectModal
    const doc = allDocs.find(d => d.id === docId)
    setRejectModal(prev => ({ ...prev, open: false }))
    setActionLoading(prev => ({ ...prev, [docId]: true }))
    try {
      await updateDocumentStatus(
        docId,
        'rejected',
        'admin_rejection',
        userProfile.uid,
        userProfile.fullName,
        reason.trim() || 'Document rejected by department admin'
      )
      addToast('info', 'Document rejected.')
      
      // Log the rejection action
      await logAction(
        'Document Rejected',
        `Rejected document "${doc?.metadata.title || 'Unknown'}" with reason: ${reason.trim() || 'No reason provided'}`,
        'document',
        { documentId: docId, documentName: doc?.metadata.title, targetUserId: doc?.uploadedByUid, targetUserName: doc?.uploadedBy }
      )
    } catch (error) {
      console.error('Reject error:', error)
      addToast('error', 'Failed to reject document. Try again.')
    } finally {
      setActionLoading(prev => ({ ...prev, [docId]: false }))
    }
  }

  // ── Status change from dropdown ──────────────────────────────────────────────
  const handleStatusChange = async (docId: string, newStatus: FilterStatus) => {
    if (!userProfile) return
    setActionLoading(prev => ({ ...prev, [docId]: true }))
    try {
      await updateDocumentStatus(docId, newStatus as any, 'admin_review', userProfile.uid, userProfile.fullName, `Status changed to ${newStatus}`)
      addToast('success', `Status updated to "${newStatus.replace('_', ' ')}".`)
    } catch (error) {
      console.error('Status change error:', error)
      addToast('error', 'Failed to update status.')
    } finally {
      setActionLoading(prev => ({ ...prev, [docId]: false }))
    }
  }

  // ── Archive ──────────────────────────────────────────────────────────────────
  const handleArchive = async (docId: string) => {
    if (!userProfile) return
    const doc = allDocs.find(d => d.id === docId)
    setActionLoading(prev => ({ ...prev, [docId]: true }))
    try {
      await archiveDocument(docId, 5, userProfile.uid)
      addToast('success', 'Document archived (5-year retention).')
      
      // Log the archive action
      await logAction(
        'Document Archived',
        `Archived document "${doc?.metadata.title || 'Unknown'}" for 5-year retention`,
        'document',
        { documentId: docId, documentName: doc?.metadata.title }
      )
    } catch (error) {
      console.error('Archive error:', error)
      addToast('error', 'Failed to archive document.')
    } finally {
      setActionLoading(prev => ({ ...prev, [docId]: false }))
    }
  }

  // ── Delete (move to trash) ────────────────────────────────────────────────────
  const openDeleteModal = (docId: string, docName: string) => {
    setDeleteModal({ open: true, docId, docName })
  }

  const handleDeleteConfirm = async () => {
    if (!userProfile || !deleteModal.docId) return
    const { docId, docName } = deleteModal
    const doc = allDocs.find(d => d.id === docId)
    setDeleteModal(prev => ({ ...prev, open: false }))
    setActionLoading(prev => ({ ...prev, [docId]: true }))
    try {
      await updateDocumentStatus(docId, 'deleted', 'delete', userProfile.uid, 'Document moved to trash')
      addToast('success', 'Document moved to trash.')
      
      // Log the delete action
      await logAction(
        'Document Deleted',
        `Moved document "${docName || doc?.metadata.title || 'Unknown'}" to trash`,
        'document',
        { documentId: docId, documentName: docName || doc?.metadata.title }
      )
    } catch (error) {
      console.error('Delete error:', error)
      addToast('error', 'Failed to move document to trash.')
    } finally {
      setActionLoading(prev => ({ ...prev, [docId]: false }))
    }
  }

  // ── Download ─────────────────────────────────────────────────────────────────
  const handleDownload = async (doc: InstitutionDocument) => {
    const url = (doc as any).adminFileUrl || doc.fileUrl
    if (!url) return addToast('error', 'No file URL available.')
    try {
      await downloadFileWithFallback(url, doc.fileName)
      addToast('success', 'Download started successfully.')
    } catch (error) {
      console.error('Download error:', error)
      addToast('error', 'Failed to download file. Please try again.')
    }
  }

  const formatDate = (ts: any) => {
    const ms = safeMillis(ts)
    if (!ms) return '—'
    return new Date(ms).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' })
  }

  // ────────────────────────────────────────────────────────────────────────────
  return (
    <AdminLayout>
      <div className="space-y-6">

        {/* ── Toast Notifications ──────────────────────────────────────────── */}
        <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
          <AnimatePresence>
            {toasts.map(t => (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 40 }}
                className={`pointer-events-auto flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium shadow-lg ${
                  t.type === 'success' ? 'bg-emerald-500 text-white' :
                  t.type === 'error'   ? 'bg-rose-500 text-white' :
                                         'bg-slate-800 text-white'
                }`}
              >
                {t.type === 'success' && <CheckCircle className="h-4 w-4 shrink-0" />}
                {t.type === 'error'   && <AlertTriangle className="h-4 w-4 shrink-0" />}
                {t.type === 'info'    && <Bell className="h-4 w-4 shrink-0" />}
                {t.message}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* ── Reject Reason Modal ──────────────────────────────────────────── */}
        <AnimatePresence>
          {rejectModal.open && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="rounded-xl bg-rose-100 p-2 dark:bg-rose-900/30">
                    <XCircle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">Reject Document</h3>
                    <p className="text-xs text-slate-500">Provide a reason for rejection (optional)</p>
                  </div>
                </div>
                <textarea
                  value={rejectModal.reason}
                  onChange={e => setRejectModal(prev => ({ ...prev, reason: e.target.value }))}
                  placeholder="Rejection reason…"
                  rows={3}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-rose-400 resize-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <div className="mt-4 flex items-center justify-end gap-2">
                  <button
                    onClick={() => setRejectModal({ open: false, docId: '', reason: '' })}
                    className="rounded-xl px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                  >Cancel</button>
                  <button
                    onClick={handleRejectConfirm}
                    className="flex items-center gap-2 rounded-xl bg-rose-500 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-600"
                  >
                    <XCircle className="h-4 w-4" /> Confirm Reject
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Delete Confirmation Modal ──────────────────────────────────────── */}
        <AnimatePresence>
          {deleteModal.open && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
              onClick={() => setDeleteModal({ open: false, docId: '', docName: '' })}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="rounded-xl bg-rose-100 p-2 dark:bg-rose-900/30">
                    <Trash2 className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">Move to Trash</h3>
                    <p className="text-xs text-slate-500">This action can be undone from the Trash section</p>
                  </div>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-4 mb-4">
                  <p className="text-sm text-slate-700 dark:text-slate-300">
                    Are you sure you want to delete <span className="font-semibold">"{deleteModal.docName}"</span>? The document will be moved to trash and can be restored within 30 days.
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-end gap-2">
                  <button
                    onClick={() => setDeleteModal({ open: false, docId: '', docName: '' })}
                    className="rounded-xl px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                  >Cancel</button>
                  <button
                    onClick={handleDeleteConfirm}
                    className="flex items-center gap-2 rounded-xl bg-rose-500 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-600"
                  >
                    <Trash2 className="h-4 w-4" /> Move to Trash
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Document Management</h1>
            <p className="text-slate-600 dark:text-slate-400">Manage and track institutional documents</p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
              connected ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
            }`}>
              <span className={`h-1.5 w-1.5 rounded-full ${connected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
              {connected ? 'Live' : 'Connecting…'}
            </span>
          </div>
        </div>

        {/* ── Archive Tabs ──────────────────────────────────────────────────── */}
        <div className="flex gap-2 border-b border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setActiveTab('active')}
            className={`px-4 py-2 text-sm font-medium transition ${
              activeTab === 'active'
                ? 'border-b-2 border-amber-400 text-amber-600 dark:text-amber-400'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Active Documents
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('archived')}
            className={`px-4 py-2 text-sm font-medium transition ${
              activeTab === 'archived'
                ? 'border-b-2 border-amber-400 text-amber-600 dark:text-amber-400'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Archive
          </button>
        </div>

        {/* ── Stats Cards ──────────────────────────────────────────────────── */}
        {stats && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: 'Total',    value: stats.total,                    icon: FileText,    color: 'bg-amber-100 text-amber-700' },
              { label: 'Draft',    value: stats.byStatus.draft,           icon: Clock,       color: 'bg-slate-100 text-slate-700' },
              { label: 'Pending',  value: stats.byStatus.pending_review,  icon: ShieldCheck, color: 'bg-amber-100 text-amber-700' },
              { label: 'Approved', value: stats.byStatus.approved,        icon: CheckCircle, color: 'bg-emerald-100 text-emerald-700' },
              { label: 'Archived', value: stats.byStatus.archived,        icon: Archive,     color: 'bg-violet-100 text-violet-700' },
            ].map((stat) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/80"
              >
                <div className="flex items-center gap-3">
                  <div className={`rounded-xl p-2 ${stat.color}`}>
                    <stat.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-semibold text-slate-900 dark:text-slate-100">{stat.value}</p>
                    <p className="text-xs text-slate-500">{stat.label}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* ── Pending Confirmations ─────────────────────────────────────────── */}
        <AnimatePresence>
          {pendingDocs.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="rounded-2xl border border-amber-200 bg-amber-50/60 p-6 dark:border-amber-800 dark:bg-amber-900/20"
            >
              <div className="mb-4 flex items-center gap-3">
                <div className="relative">
                  <ShieldCheck className="h-6 w-6 text-amber-600" />
                  {pendingDocs.length > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-[10px] font-bold text-white">
                      {pendingDocs.length}
                    </span>
                  )}
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Pending Confirmations
                    <span className="ml-2 inline-flex h-5 w-5 animate-pulse items-center justify-center rounded-full bg-amber-400 text-[10px] font-bold text-slate-900">
                      {pendingDocs.length}
                    </span>
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {pendingDocs.length} document{pendingDocs.length !== 1 ? 's' : ''} awaiting your review — updates in real time
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {pendingDocs.map((doc) => {
                  const busy = actionLoading[doc.id]
                  return (
                    <motion.div
                      key={doc.id}
                      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                      layout
                      className="rounded-xl border border-amber-200 bg-white p-4 shadow-sm dark:border-amber-800 dark:bg-slate-900"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold text-slate-900 dark:text-slate-100 truncate">{doc.metadata.title}</h4>
                          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                            <span className="flex items-center gap-1">
                              <FolderOpen className="h-3.5 w-3.5" /> {doc.metadata.category}
                            </span>
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5" /> {formatDate(doc.uploadedAt)}
                            </span>
                            <span className="flex items-center gap-1">
                              <User className="h-3.5 w-3.5" /> Staff upload
                            </span>
                            <span className="font-medium text-amber-600">{formatFileSize(doc.fileSize)}</span>
                          </div>
                          {doc.extractedText && (
                            <p className="mt-2 line-clamp-1 text-xs text-slate-400 dark:text-slate-500">
                              OCR: {doc.extractedText}
                            </p>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {/* View */}
                          <button
                            onClick={() => window.open(doc.fileUrl, '_blank')}
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
                            title="View file"
                          >
                            <Eye className="h-4 w-4" />
                          </button>

                          {/* Approve */}
                          <button
                            onClick={() => handleApprove(doc)}
                            disabled={busy}
                            className="flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:opacity-60"
                          >
                            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
                            {busy ? 'Saving…' : 'Approve'}
                          </button>

                          {/* Reject */}
                          <button
                            onClick={() => openRejectModal(doc.id)}
                            disabled={busy}
                            className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60 dark:border-rose-800 dark:bg-rose-900/20 dark:text-rose-400"
                          >
                            <XCircle className="h-4 w-4" /> Reject
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Filters ──────────────────────────────────────────────────────── */}
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800/70">
            <Search size={18} className="text-slate-400" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search documents..."
              className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400 dark:text-white"
            />
          </div>

          {activeTab === 'active' && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as FilterStatus)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="all">All Status</option>
              <option value="draft">Draft</option>
              <option value="pending_review">Pending Review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          )}

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="date_desc">Newest First</option>
            <option value="date_asc">Oldest First</option>
            <option value="name_asc">Name A–Z</option>
            <option value="name_desc">Name Z–A</option>
            <option value="size_desc">Largest First</option>
            <option value="size_asc">Smallest First</option>
          </select>

          <span className="ml-auto text-xs text-slate-400">{filteredDocs.length} document{filteredDocs.length !== 1 ? 's' : ''}</span>
        </div>

        {/* ── Documents List ────────────────────────────────────────────────── */}
        {loading ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white/80 py-16 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
            <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
            <p className="mt-3 text-sm text-slate-500">Connecting to real-time stream…</p>
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white/80 py-16 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
            <FileText className="h-12 w-12 text-slate-300" />
            <p className="mt-3 text-slate-500">No documents found</p>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {filteredDocs.map((doc) => {
                const busy = actionLoading[doc.id]
                const adminUrl = (doc as any).adminFileUrl
                return (
                  <motion.div
                    key={doc.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    layout
                    className="rounded-2xl border border-slate-200 bg-white/80 p-4 transition hover:shadow-md dark:border-slate-700 dark:bg-slate-900/80"
                  >
                    <div className="flex items-start gap-4">

                      <div className="flex-1 min-w-0">
                        {/* Title + status badge */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <h3 className="truncate font-semibold text-slate-900 dark:text-slate-100">{doc.metadata.title}</h3>
                            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                              <span className="flex items-center gap-1">
                                <FolderOpen className="h-3.5 w-3.5" /> {doc.metadata.category}
                              </span>
                              <span className="flex items-center gap-1">
                                <User className="h-3.5 w-3.5" /> {doc.metadata.department}
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5" /> {formatDate(doc.uploadedAt)}
                              </span>
                              <span>{formatFileSize(doc.fileSize)}</span>
                            </div>

                            {/* Tags */}
                            {doc.metadata.tags.length > 0 && (
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {doc.metadata.tags.map((tag) => (
                                  <span key={tag} className="flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                    <Tag className="h-3 w-3" /> {tag}
                                  </span>
                                ))}
                              </div>
                            )}

                            {/* Admin copy indicator */}
                            {adminUrl && (
                              <div className="mt-2 flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                                <Copy className="h-3 w-3" />
                                Admin copy stored in Supabase
                              </div>
                            )}
                          </div>

                          <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusColor(doc.tracking.status)}`}>
                            {doc.tracking.status.replace('_', ' ')}
                          </span>
                        </div>

                        {/* Action row */}
                        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                          {/* Status dropdown */}
                          <div className="flex items-center gap-2">
                            {busy ? (
                              <span className="flex items-center gap-1.5 text-xs text-slate-500">
                                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving…
                              </span>
                            ) : (
                              <select
                                value={doc.tracking.status}
                                onChange={(e) => handleStatusChange(doc.id, e.target.value as FilterStatus)}
                                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs outline-none focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                              >
                                <option value="draft">Draft</option>
                                <option value="pending_review">Pending Review</option>
                                <option value="approved">Approved</option>
                                <option value="rejected">Rejected</option>
                                <option value="archived">Archived</option>
                              </select>
                            )}

                            {/* Quick Approve/Reject for pending */}
                            {doc.tracking.status === 'pending_review' && !busy && (
                              <>
                                <button
                                  onClick={() => handleApprove(doc)}
                                  className="flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600"
                                >
                                  <CheckCircle className="h-3.5 w-3.5" /> Approve
                                </button>
                                <button
                                  onClick={() => openRejectModal(doc.id)}
                                  className="flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-900/20 dark:text-rose-400"
                                >
                                  <XCircle className="h-3.5 w-3.5" /> Reject
                                </button>
                              </>
                            )}
                          </div>

                          {/* Icon actions */}
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => window.open(doc.fileUrl, '_blank')}
                              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                              title="View staff copy"
                            >
                              <Eye className="h-4 w-4" />
                            </button>

                            {adminUrl && (
                              <button
                                onClick={() => window.open(adminUrl, '_blank')}
                                className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20"
                                title="View admin copy"
                              >
                                <Copy className="h-4 w-4" />
                              </button>
                            )}

                            <button
                              onClick={() => handleDownload(doc)}
                              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                              title="Download"
                            >
                              <Download className="h-4 w-4" />
                            </button>

                            {doc.tracking.status !== 'archived' && (
                              <button
                                onClick={() => handleArchive(doc.id)}
                                disabled={busy}
                                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-40 dark:hover:bg-slate-800"
                                title="Archive"
                              >
                                <Archive className="h-4 w-4" />
                              </button>
                            )}

                            <button
                              onClick={() => openDeleteModal(doc.id, doc.metadata.title || doc.fileName)}
                              disabled={busy}
                              className="rounded-lg p-2 text-rose-500 hover:bg-rose-50 disabled:opacity-40 dark:hover:bg-rose-900/20"
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
