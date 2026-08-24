import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChevronRight, MoreVertical, Plus, Upload, FileText, Calendar,
  User, Tag, Eye, Download, Archive, Trash2, CheckCircle, XCircle,
  Loader2, Search, LayoutGrid, List, HardDrive, Clock, ScanSearch,
  AlertTriangle, Copy
} from 'lucide-react'
import AdminLayout from '../../layouts/AdminLayout'
import { useAdminDocuments } from '../../hooks/useAdminDocuments'
import { useAuthContext } from '../../context/AuthContext'
import {
  updateDocumentStatus, archiveDocument, deleteDocument,
  type InstitutionDocument,
} from '../../firebase/documents'
import { downloadFileWithFallback } from '../../utils/download'

type ViewMode  = 'grid' | 'list'
type StatusFilter = 'all' | 'pending_review' | 'approved' | 'rejected' | 'archived' | 'draft'

function safeMillis(ts: any): number {
  try { return ts?.toMillis ? ts.toMillis() : 0 } catch { return 0 }
}
function formatBytes(bytes: number): string {
  if (!bytes) return '0 B'
  const k = 1024, sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return (bytes / Math.pow(k, i)).toFixed(1) + ' ' + sizes[i]
}
function formatDate(ts: any): string {
  const ms = safeMillis(ts)
  if (!ms) return '—'
  return new Date(ms).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })
}
function statusColor(s: string) {
  switch (s) {
    case 'pending_review': return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
    case 'approved':  return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
    case 'rejected':  return 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
    case 'archived':  return 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300'
    default:          return 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
  }
}

interface Toast { id: string; type: 'success'|'error'|'info'; message: string }

export default function FileManagement() {
  const { userProfile } = useAuthContext()
  const { docs, stats, loading, connected } = useAdminDocuments()

  const [viewMode, setViewMode]         = useState<ViewMode>('list')
  const [search, setSearch]             = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [actionLoading, setActionLoading] = useState<Record<string,boolean>>({})
  const [toasts, setToasts]             = useState<Toast[]>([])
  const [rejectModal, setRejectModal]   = useState<{open:boolean; docId:string; reason:string}>({ open:false, docId:'', reason:'' })
  const [previewDoc, setPreviewDoc]     = useState<InstitutionDocument | null>(null)

  const addToast = (type: Toast['type'], message: string) => {
    const id = Math.random().toString(36).slice(2)
    setToasts(p => [...p, {id, type, message}])
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 4000)
  }

  const filtered = useMemo(() => {
    let list = [...docs]
    if (statusFilter !== 'all') list = list.filter(d => d.tracking.status === statusFilter)
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(d =>
        d.metadata.title.toLowerCase().includes(q) ||
        d.fileName.toLowerCase().includes(q) ||
        d.metadata.category.toLowerCase().includes(q) ||
        d.metadata.tags.some(t => t.toLowerCase().includes(q)) ||
        d.extractedText?.toLowerCase().includes(q)
      )
    }
    return list
  }, [docs, statusFilter, search])

  const handleApprove = async (doc: InstitutionDocument) => {
    if (!userProfile) return
    setActionLoading(p => ({ ...p, [doc.id]: true }))
    try {
      await updateDocumentStatus(doc.id, 'approved', 'admin_approval', userProfile.uid, userProfile.fullName, 'Approved via File Management')
      addToast('success', `"${doc.metadata.title}" approved.`)
    } catch { addToast('error', 'Failed to approve.') }
    finally { setActionLoading(p => ({ ...p, [doc.id]: false })) }
  }

  const handleRejectConfirm = async () => {
    if (!userProfile || !rejectModal.docId) return
    const { docId, reason } = rejectModal
    setRejectModal({ open: false, docId: '', reason: '' })
    setActionLoading(p => ({ ...p, [docId]: true }))
    try {
      await updateDocumentStatus(docId, 'rejected', 'admin_rejection', userProfile.uid, userProfile.fullName, reason || 'Rejected via File Management')
      addToast('info', 'Document rejected.')
    } catch { addToast('error', 'Failed to reject.') }
    finally { setActionLoading(p => ({ ...p, [docId]: false })) }
  }

  const handleArchive = async (docId: string) => {
    if (!userProfile) return
    setActionLoading(p => ({ ...p, [docId]: true }))
    try {
      await archiveDocument(docId, 5, userProfile.uid)
      addToast('success', 'Archived (5-year retention).')
    } catch { addToast('error', 'Failed to archive.') }
    finally { setActionLoading(p => ({ ...p, [docId]: false })) }
  }

  const handleDelete = async (docId: string, title: string) => {
    if (!confirm(`Delete "${title}"?`)) return
    if (!userProfile) return
    setActionLoading(p => ({ ...p, [docId]: true }))
    try {
      await deleteDocument(docId, userProfile.uid)
      addToast('success', 'Document deleted.')
    } catch { addToast('error', 'Failed to delete.') }
    finally { setActionLoading(p => ({ ...p, [docId]: false })) }
  }

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">

        {/* Toasts */}
        <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
          <AnimatePresence>
            {toasts.map(t => (
              <motion.div key={t.id}
                initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }}
                className={`pointer-events-auto flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium shadow-lg ${
                  t.type === 'success' ? 'bg-emerald-500 text-white' :
                  t.type === 'error'   ? 'bg-rose-500 text-white'    : 'bg-slate-800 text-white'
                }`}
              >
                {t.message}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Reject modal */}
        <AnimatePresence>
          {rejectModal.open && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
            >
              <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
                className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900"
              >
                <h3 className="font-semibold text-slate-900 dark:text-white mb-3">Reject Document</h3>
                <textarea
                  value={rejectModal.reason}
                  onChange={e => setRejectModal(p => ({ ...p, reason: e.target.value }))}
                  placeholder="Optional rejection reason…"
                  rows={3}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none resize-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <div className="mt-4 flex justify-end gap-2">
                  <button onClick={() => setRejectModal({ open: false, docId: '', reason: '' })}
                    className="rounded-xl px-4 py-2 text-sm text-slate-600 hover:bg-slate-100">Cancel</button>
                  <button onClick={handleRejectConfirm}
                    className="flex items-center gap-2 rounded-xl bg-rose-500 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-600">
                    <XCircle className="h-4 w-4" /> Reject
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 mb-1">
              <span>Dashboard</span><ChevronRight className="h-4 w-4" /><span>File Management</span>
            </div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">File Management</h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 flex items-center gap-2">
              <span className={`inline-flex h-2 w-2 rounded-full ${connected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
              {connected ? 'Live' : 'Connecting…'} · {stats.total} file{stats.total !== 1 ? 's' : ''} · {formatBytes(stats.totalSizeBytes)} used
            </p>
          </div>
        </div>

        {/* Stats strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Total', value: stats.total, icon: FileText, color: 'text-slate-600' },
            { label: 'Pending', value: stats.pending, icon: Clock, color: 'text-amber-600' },
            { label: 'Approved', value: stats.approved, icon: CheckCircle, color: 'text-emerald-600' },
            { label: 'OCR Done', value: stats.ocrProcessed, icon: ScanSearch, color: 'text-blue-600' },
          ].map(s => (
            <div key={s.label} className="rounded-2xl border border-slate-200 bg-white/80 p-3 shadow-sm dark:border-slate-700 dark:bg-slate-900/80 flex items-center gap-3">
              <s.icon className={`h-5 w-5 ${s.color}`} />
              <div>
                <p className="text-xl font-bold text-slate-900 dark:text-white">{loading ? '—' : s.value}</p>
                <p className="text-xs text-slate-500">{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Search + Filter + View toolbar */}
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search files, tags, OCR text…"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm outline-none focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as StatusFilter)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
            <option value="all">All Status</option>
            <option value="pending_review">Pending Review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="archived">Archived</option>
            <option value="draft">Draft</option>
          </select>

          <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
            <button onClick={() => setViewMode('list')}
              className={`rounded-lg p-2 ${viewMode === 'list' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-700'}`}>
              <List className="h-4 w-4" />
            </button>
            <button onClick={() => setViewMode('grid')}
              className={`rounded-lg p-2 ${viewMode === 'grid' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-700'}`}>
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>

          <span className="text-xs text-slate-400 ml-auto">{filtered.length} result{filtered.length !== 1 ? 's' : ''}</span>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white/80 py-20 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
            <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
            <p className="mt-3 text-sm text-slate-500">Loading files…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white/80 py-20 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
            <FileText className="h-12 w-12 text-slate-300" />
            <p className="mt-3 text-slate-500">No files found</p>
          </div>
        ) : (
          <div className={viewMode === 'grid' ? 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3' : 'space-y-3'}>
            <AnimatePresence initial={false}>
              {filtered.map(doc => {
                const busy = actionLoading[doc.id]
                const adminUrl = (doc as any).adminFileUrl
                return (
                  <motion.div key={doc.id}
                    initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }}
                    layout
                    className="rounded-2xl border border-slate-200 bg-white/90 p-4 shadow-sm hover:shadow-md transition dark:border-slate-700 dark:bg-slate-900/80"
                  >
                    <div className="flex items-start gap-3">
                      <div className="rounded-xl bg-amber-50 p-2.5 dark:bg-amber-900/20">
                        <FileText className="h-5 w-5 text-amber-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="truncate font-semibold text-slate-900 dark:text-slate-100 text-sm">
                            {doc.metadata.title || doc.fileName}
                          </h3>
                          <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${statusColor(doc.tracking.status)}`}>
                            {doc.tracking.status.replace('_', ' ')}
                          </span>
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                          <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{formatDate(doc.uploadedAt)}</span>
                          <span>{formatBytes(doc.fileSize)}</span>
                          {doc.ocrProcessed && <span className="text-emerald-600 font-medium">OCR ✓</span>}
                        </div>

                        {doc.metadata.tags.length > 0 && (
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {doc.metadata.tags.slice(0,3).map(tag => (
                              <span key={tag} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}

                        {adminUrl && (
                          <p className="mt-1 flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                            <Copy className="h-3 w-3" /> Admin copy stored
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                      {doc.tracking.status === 'pending_review' && !busy ? (
                        <div className="flex items-center gap-1.5">
                          <button onClick={() => handleApprove(doc)}
                            className="flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600">
                            <CheckCircle className="h-3.5 w-3.5" /> Approve
                          </button>
                          <button onClick={() => setRejectModal({ open: true, docId: doc.id, reason: '' })}
                            className="flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100">
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        </div>
                      ) : busy ? (
                        <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                      ) : (
                        <span className="text-xs text-slate-400 capitalize">{doc.tracking.status.replace('_', ' ')}</span>
                      )}

                      <div className="flex items-center gap-1">
                        <button onClick={() => window.open(doc.fileUrl, '_blank')} title="View"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
                          <Eye className="h-4 w-4" />
                        </button>
                        <button onClick={() => downloadFileWithFallback(adminUrl || doc.fileUrl, doc.fileName)} title="Download"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
                          <Download className="h-4 w-4" />
                        </button>
                        {doc.tracking.status !== 'archived' && (
                          <button onClick={() => handleArchive(doc.id)} disabled={busy} title="Archive"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-40 dark:hover:bg-slate-800">
                            <Archive className="h-4 w-4" />
                          </button>
                        )}
                        <button onClick={() => handleDelete(doc.id, doc.metadata.title)} disabled={busy} title="Delete"
                          className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 disabled:opacity-40 dark:hover:bg-rose-900/20">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>
        )}
      </motion.div>
    </AdminLayout>
  )
}
