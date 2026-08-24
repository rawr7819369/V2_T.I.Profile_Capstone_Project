import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ScanSearch, ChevronRight, FileText, CheckCircle, Clock,
  AlertTriangle, Loader2, Eye, Search, RefreshCw
} from 'lucide-react'
import AdminLayout from '../../layouts/AdminLayout'
import { useAdminDocuments } from '../../hooks/useAdminDocuments'
import type { InstitutionDocument } from '../../firebase/documents'

function safeMillis(ts: any): number {
  try { return ts?.toMillis ? ts.toMillis() : 0 } catch { return 0 }
}
function formatDate(ts: any): string {
  const ms = safeMillis(ts)
  if (!ms) return '—'
  return new Date(ms).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })
}
function confColor(conf: number): string {
  if (conf >= 0.85) return 'text-emerald-600 dark:text-emerald-400'
  if (conf >= 0.6)  return 'text-amber-600 dark:text-amber-400'
  return 'text-rose-600 dark:text-rose-400'
}

type OCRTab = 'queue' | 'processed' | 'all'

export default function OCRCenter() {
  const { docs, stats, loading, connected } = useAdminDocuments()
  const [tab, setTab]       = useState<OCRTab>('queue')
  const [search, setSearch] = useState('')
  const [preview, setPreview] = useState<InstitutionDocument | null>(null)

  const { pending, processed, all } = useMemo(() => {
    const q = search.toLowerCase().trim()
    const filter = (list: InstitutionDocument[]) =>
      q ? list.filter(d =>
        d.metadata.title.toLowerCase().includes(q) ||
        d.fileName.toLowerCase().includes(q) ||
        d.extractedText?.toLowerCase().includes(q)
      ) : list
    return {
      pending:   filter(docs.filter(d => !d.ocrProcessed)),
      processed: filter(docs.filter(d => d.ocrProcessed)),
      all:       filter(docs),
    }
  }, [docs, search])

  const displayed = tab === 'queue' ? pending : tab === 'processed' ? processed : all

  const ocrRate = stats.total ? Math.round((stats.ocrProcessed / stats.total) * 100) : 0

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">

        {/* Header */}
        <div className="flex flex-col gap-2 border-b border-slate-200/70 pb-4 dark:border-slate-700">
          <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <span>Dashboard</span><ChevronRight className="h-4 w-4" /><span>OCR Center</span>
          </div>
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 dark:text-white">OCR Center</h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Optical character recognition status for your department documents
              </p>
            </div>
            <span className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
              connected ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
            }`}>
              <span className={`h-1.5 w-1.5 rounded-full ${connected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
              {connected ? 'Live' : 'Connecting…'}
            </span>
          </div>
        </div>

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { label: 'Total Files',   value: loading ? '—' : stats.total, icon: FileText,     color: 'bg-slate-100 text-slate-600' },
            { label: 'OCR Processed', value: loading ? '—' : stats.ocrProcessed, icon: CheckCircle, color: 'bg-emerald-100 text-emerald-700' },
            { label: 'Pending OCR',   value: loading ? '—' : stats.total - stats.ocrProcessed, icon: Clock, color: 'bg-amber-100 text-amber-700' },
          ].map(s => (
            <motion.div key={s.label}
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/80"
            >
              <div className="flex items-center gap-3">
                <div className={`rounded-xl p-2 ${s.color}`}><s.icon className="h-5 w-5" /></div>
                <div>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">{s.value}</p>
                  <p className="text-xs text-slate-500">{s.label}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* OCR completion bar */}
        <div className="rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">OCR Completion Rate</p>
            <p className="text-sm font-bold text-emerald-600">{ocrRate}%</p>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-500"
              initial={{ width: 0 }}
              animate={{ width: `${ocrRate}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            {stats.ocrProcessed} of {stats.total} documents processed
          </p>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search file names or OCR text…"
            className="w-full rounded-2xl border border-slate-200 bg-white/80 py-3 pl-10 pr-4 text-sm outline-none focus:border-amber-400 shadow-sm dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-100"
          />
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 rounded-2xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800 w-fit">
          {([
            { key: 'queue',     label: `Pending (${pending.length})` },
            { key: 'processed', label: `Processed (${processed.length})` },
            { key: 'all',       label: `All (${all.length})` },
          ] as const).map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`rounded-xl px-4 py-1.5 text-sm font-medium transition ${
                tab === t.key
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >{t.label}</button>
          ))}
        </div>

        {/* Document list */}
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-7 w-7 animate-spin text-amber-400" />
          </div>
        ) : displayed.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white/80 py-16 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
            <ScanSearch className="h-12 w-12 text-slate-300" />
            <p className="mt-3 text-slate-500">No documents in this view</p>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {displayed.map(doc => (
                <motion.div key={doc.id}
                  initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  layout
                  className="rounded-2xl border border-slate-200 bg-white/90 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/80"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className={`mt-0.5 rounded-xl p-2 ${doc.ocrProcessed ? 'bg-emerald-50 dark:bg-emerald-900/20' : 'bg-amber-50 dark:bg-amber-900/20'}`}>
                        <ScanSearch className={`h-4 w-4 ${doc.ocrProcessed ? 'text-emerald-600' : 'text-amber-600'}`} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate font-semibold text-slate-900 dark:text-slate-100 text-sm">
                          {doc.metadata.title || doc.fileName}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
                          <span>{formatDate(doc.uploadedAt)}</span>
                          {doc.ocrProcessed && (
                            <span className={`font-semibold ${confColor(doc.ocrConfidence || 0)}`}>
                              {Math.round(doc.ocrConfidence || 0)}% confidence
                            </span>
                          )}
                          <span className="capitalize">{doc.metadata.category}</span>
                        </div>
                        {doc.ocrProcessed && doc.extractedText && (
                          <p className="mt-1 line-clamp-2 text-xs text-slate-400 dark:text-slate-500">
                            {doc.extractedText.substring(0, 180)}…
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        doc.ocrProcessed ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                      }`}>
                        {doc.ocrProcessed ? 'Processed' : 'Pending'}
                      </span>
                      <button onClick={() => setPreview(doc)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
                        <Eye className="h-4 w-4" />
                      </button>
                      <button onClick={() => window.open(doc.fileUrl, '_blank')}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
                        <FileText className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* OCR Text Preview Modal */}
        <AnimatePresence>
          {preview && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
              onClick={() => setPreview(null)}
            >
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                className="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900 max-h-[80vh] overflow-y-auto"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">{preview.metadata.title || preview.fileName}</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      OCR Confidence: <span className={`font-semibold ${confColor(preview.ocrConfidence || 0)}`}>
                        {Math.round(preview.ocrConfidence || 0)}%
                      </span>
                    </p>
                  </div>
                  <button onClick={() => setPreview(null)} className="text-slate-400 hover:text-slate-600 text-xl">×</button>
                </div>
                {preview.extractedText ? (
                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-4 text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed max-h-96 overflow-y-auto">
                    {preview.extractedText}
                  </div>
                ) : (
                  <div className="flex flex-col items-center py-8 text-slate-400">
                    <AlertTriangle className="h-8 w-8 mb-2" />
                    <p>No OCR text available</p>
                  </div>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </AdminLayout>
  )
}
