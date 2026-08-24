import { useState, useMemo, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search, ChevronRight, LayoutGrid, List, SlidersHorizontal,
  FileText, Calendar, Tag, Eye, Download, CheckCircle,
  Clock, XCircle, Archive, ScanSearch, Loader2, Zap, X
} from 'lucide-react'
import AdminLayout from '../../layouts/AdminLayout'
import { useAdminDocuments } from '../../hooks/useAdminDocuments'
import type { InstitutionDocument } from '../../firebase/documents'
import { downloadFileWithFallback } from '../../utils/download'

type ViewMode = 'list' | 'grid'
type StatusFilter = 'all' | 'pending_review' | 'approved' | 'rejected' | 'archived' | 'draft'

function safeMillis(ts: any): number {
  try { return ts?.toMillis ? ts.toMillis() : 0 } catch { return 0 }
}
function formatDate(ts: any): string {
  const ms = safeMillis(ts)
  if (!ms) return '—'
  return new Date(ms).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })
}
function formatBytes(bytes: number): string {
  if (!bytes) return '0 B'
  const k = 1024, sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return (bytes / Math.pow(k, i)).toFixed(1) + ' ' + sizes[i]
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
function statusIcon(s: string) {
  switch (s) {
    case 'approved':       return <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />
    case 'pending_review': return <Clock className="h-3.5 w-3.5 text-amber-500" />
    case 'rejected':       return <XCircle className="h-3.5 w-3.5 text-rose-500" />
    case 'archived':       return <Archive className="h-3.5 w-3.5 text-violet-500" />
    default:               return <FileText className="h-3.5 w-3.5 text-slate-400" />
  }
}

// Highlight matching text
function Highlight({ text, query }: { text: string; query: string }) {
  if (!query.trim() || !text) return <span>{text}</span>
  const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'))
  return (
    <span>
      {parts.map((part, i) =>
        part.toLowerCase() === query.toLowerCase()
          ? <mark key={i} className="bg-amber-200 text-amber-900 rounded px-0.5 dark:bg-amber-700 dark:text-white">{part}</mark>
          : <span key={i}>{part}</span>
      )}
    </span>
  )
}

// Compute a relevance score for sorting
function scoreDoc(doc: InstitutionDocument, query: string): number {
  if (!query.trim()) return safeMillis(doc.uploadedAt)
  const q = query.toLowerCase()
  let score = 0
  if (doc.metadata.title.toLowerCase().includes(q))    score += 100
  if (doc.fileName.toLowerCase().includes(q))          score += 80
  if (doc.metadata.tags.some(t => t.toLowerCase().includes(q))) score += 60
  if (doc.metadata.category.toLowerCase().includes(q)) score += 40
  if (doc.extractedText?.toLowerCase().includes(q))    score += 20
  return score
}

export default function SmartSearch() {
  const { docs, loading, connected } = useAdminDocuments()
  const [query, setQuery]           = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [viewMode, setViewMode]     = useState<ViewMode>('list')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [ocrOnly, setOcrOnly]       = useState(false)
  const [dateFrom, setDateFrom]     = useState('')
  const [dateTo, setDateTo]         = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [preview, setPreview]       = useState<InstitutionDocument | null>(null)
  const [cmdOpen, setCmdOpen]       = useState(false)
  const inputRef                    = useRef<HTMLInputElement>(null)

  // Debounce search input
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 250)
    return () => clearTimeout(t)
  }, [query])

  // Ctrl+K shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCmdOpen(true)
      }
      if (e.key === 'Escape') setCmdOpen(false)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  useEffect(() => { if (cmdOpen) inputRef.current?.focus() }, [cmdOpen])

  const results = useMemo(() => {
    let list = [...docs]
    if (statusFilter !== 'all') list = list.filter(d => d.tracking.status === statusFilter)
    if (ocrOnly) list = list.filter(d => d.ocrProcessed)
    if (debouncedQuery.trim()) {
      const q = debouncedQuery.toLowerCase()
      list = list.filter(d =>
        d.metadata.title.toLowerCase().includes(q) ||
        d.fileName.toLowerCase().includes(q) ||
        d.metadata.category.toLowerCase().includes(q) ||
        d.metadata.tags.some(t => t.toLowerCase().includes(q)) ||
        d.extractedText?.toLowerCase().includes(q)
      )
    }
    // Filter by date range
    if (dateFrom || dateTo) {
      list = list.filter(doc => {
        const docDate = safeMillis(doc.uploadedAt) ? new Date(safeMillis(doc.uploadedAt)) : new Date()
        
        if (dateFrom) {
          const fromDate = new Date(dateFrom)
          if (docDate < fromDate) return false
        }
        
        if (dateTo) {
          const toDate = new Date(dateTo)
          toDate.setHours(23, 59, 59, 999) // End of the day
          if (docDate > toDate) return false
        }
        
        return true
      })
    }
    // Sort by relevance then by date
    list.sort((a, b) => scoreDoc(b, debouncedQuery) - scoreDoc(a, debouncedQuery))
    return list
  }, [docs, debouncedQuery, statusFilter, ocrOnly, dateFrom, dateTo])

  // Suggestions from actual tags/categories in the dataset
  const suggestions = useMemo(() => {
    const tags = new Set<string>()
    docs.forEach(d => d.metadata.tags.forEach(t => tags.add(t)))
    return Array.from(tags).slice(0, 5)
  }, [docs])

  return (
    <AdminLayout>
      <div className="space-y-6">

        {/* Preview modal */}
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
                    <h3 className="font-semibold text-slate-900 dark:text-white">
                      {preview.metadata.title || preview.fileName}
                    </h3>
                    <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                      <span>{formatDate(preview.uploadedAt)}</span>
                      <span>{formatBytes(preview.fileSize)}</span>
                      <span className={`rounded-full px-2 py-0.5 ${statusColor(preview.tracking.status)} text-xs font-medium capitalize`}>
                        {preview.tracking.status.replace('_', ' ')}
                      </span>
                    </div>
                  </div>
                  <button onClick={() => setPreview(null)} className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800">
                    <X className="h-5 w-5 text-slate-500" />
                  </button>
                </div>
                {preview.metadata.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {preview.metadata.tags.map(t => (
                      <span key={t} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {t}
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex items-center gap-3 mb-3">
                  <button onClick={() => window.open(preview.fileUrl, '_blank')}
                    className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600">
                    <Eye className="h-4 w-4" /> View File
                  </button>
                  <button onClick={() => downloadFileWithFallback(preview.fileUrl, preview.fileName)}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300">
                    <Download className="h-4 w-4" /> Download
                  </button>
                </div>
                {preview.extractedText ? (
                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-4 text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto">
                    <Highlight text={preview.extractedText.substring(0, 2000)} query={debouncedQuery} />
                  </div>
                ) : (
                  <p className="text-sm text-slate-400 text-center py-4">No OCR text available</p>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Command Palette */}
        <AnimatePresence>
          {cmdOpen && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/40 px-4 pt-20 backdrop-blur-sm"
              onClick={() => setCmdOpen(false)}
            >
              <motion.div initial={{ y: -12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }}
                className="w-full max-w-2xl rounded-[28px] border border-slate-200 bg-white p-4 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 dark:border-slate-700 dark:bg-slate-800">
                  <Search className="h-5 w-5 text-slate-500" />
                  <input
                    ref={inputRef}
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    placeholder="Search files, tags, OCR text…"
                    className="w-full border-none bg-transparent text-sm outline-none dark:text-white"
                    onKeyDown={e => { if (e.key === 'Enter') setCmdOpen(false) }}
                  />
                  <kbd className="rounded-xl border border-slate-200 bg-white px-2 py-1 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-700 dark:text-slate-400">Esc</kbd>
                </div>
                {suggestions.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs text-slate-400 mb-2 px-1">Tags in your department</p>
                    <div className="flex flex-wrap gap-2">
                      {suggestions.map(s => (
                        <button key={s} onClick={() => { setQuery(s); setCmdOpen(false) }}
                          className="rounded-xl bg-amber-50 px-3 py-1.5 text-sm text-amber-700 hover:bg-amber-100 dark:bg-amber-900/20 dark:text-amber-300">
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Page header */}
        <div className="flex flex-col gap-2 border-b border-slate-200/70 pb-4 dark:border-slate-700">
          <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <span>Dashboard</span><ChevronRight className="h-4 w-4" /><span>Smart Search</span>
          </div>
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Smart Search</h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                Full-text search across documents, OCR content, tags, and metadata — live from Firestore
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                connected ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
              }`}>
                <span className={`h-1.5 w-1.5 rounded-full ${connected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
                {connected ? 'Live' : 'Connecting…'}
              </span>
              <button onClick={() => setCmdOpen(true)}
                className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <Zap className="h-3.5 w-3.5" /> ⌘K
              </button>
            </div>
          </div>
        </div>

        {/* Search bar */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search file name, tags, OCR text, category…"
            className="w-full rounded-2xl border border-slate-200 bg-white/90 py-3.5 pl-12 pr-4 text-sm outline-none focus:border-amber-400 shadow-sm dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-100"
          />
          {query && (
            <button onClick={() => setQuery('')}
              className="absolute right-4 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-600">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Tag suggestions */}
        {suggestions.length > 0 && !query && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500">Quick tags:</span>
            {suggestions.map(s => (
              <button key={s} onClick={() => setQuery(s)}
                className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700 hover:bg-amber-100 dark:bg-amber-900/20 dark:text-amber-300">
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/80 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
          <div>
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
            ) : (
              <>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {results.length} result{results.length !== 1 ? 's' : ''}
                  {debouncedQuery && <span className="ml-1 font-normal text-slate-500">for "{debouncedQuery}"</span>}
                </p>
                <p className="text-xs text-slate-500">Relevance-ranked · OCR text included</p>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setShowFilters(p => !p)}
              className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-sm transition ${
                showFilters ? 'border-amber-400 bg-amber-50 text-amber-700 dark:bg-amber-900/20' : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}>
              <SlidersHorizontal className="h-4 w-4" /> Filters
            </button>
            <div className="flex items-center rounded-2xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
              <button onClick={() => setViewMode('list')}
                className={`rounded-xl p-2 ${viewMode === 'list' ? 'bg-slate-900 text-white' : 'text-slate-500'}`}>
                <List className="h-4 w-4" />
              </button>
              <button onClick={() => setViewMode('grid')}
                className={`rounded-xl p-2 ${viewMode === 'grid' ? 'bg-slate-900 text-white' : 'text-slate-500'}`}>
                <LayoutGrid className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Filters panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
              className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/80"
            >
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Status:</span>
                {(['all','pending_review','approved','rejected','archived'] as StatusFilter[]).map(s => (
                  <button key={s} onClick={() => setStatusFilter(s)}
                    className={`rounded-xl px-3 py-1 text-xs font-medium transition ${
                      statusFilter === s ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                    }`}>
                    {s === 'all' ? 'All' : s.replace('_', ' ')}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Date Range:</span>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1 dark:border-slate-700 dark:bg-slate-800">
                    <Calendar className="h-3 w-3 text-slate-400" />
                    <input
                      type="date"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                      className="bg-transparent text-xs outline-none dark:text-white"
                    />
                  </div>
                  <span className="text-slate-400 text-xs">to</span>
                  <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1 dark:border-slate-700 dark:bg-slate-800">
                    <Calendar className="h-3 w-3 text-slate-400" />
                    <input
                      type="date"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                      className="bg-transparent text-xs outline-none dark:text-white"
                    />
                  </div>
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer ml-auto">
                <input type="checkbox" checked={ocrOnly} onChange={e => setOcrOnly(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-amber-500 focus:ring-amber-400" />
                <span className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1">
                  <ScanSearch className="h-3.5 w-3.5" /> OCR processed only
                </span>
              </label>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results */}
        {loading ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white/80 py-20 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
            <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
            <p className="mt-3 text-sm text-slate-500">Loading documents…</p>
          </div>
        ) : results.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white/80 py-20 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
            <Search className="h-12 w-12 text-slate-300" />
            <p className="mt-3 text-slate-500">No results found</p>
            {query && (
              <button onClick={() => setQuery('')} className="mt-2 text-sm text-amber-600 hover:underline">
                Clear search
              </button>
            )}
          </div>
        ) : (
          <div className={viewMode === 'grid' ? 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3' : 'space-y-3'}>
            <AnimatePresence initial={false}>
              {results.map(doc => (
                <motion.div key={doc.id}
                  initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  layout
                  className="rounded-2xl border border-slate-200 bg-white/90 p-4 shadow-sm hover:shadow-md transition cursor-pointer dark:border-slate-700 dark:bg-slate-900/80"
                  onClick={() => setPreview(doc)}
                >
                  <div className="flex items-start gap-3">
                    <div className="rounded-xl bg-amber-50 p-2 dark:bg-amber-900/20">
                      <FileText className="h-5 w-5 text-amber-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="truncate font-semibold text-slate-900 dark:text-slate-100 text-sm">
                          <Highlight text={doc.metadata.title || doc.fileName} query={debouncedQuery} />
                        </h3>
                        <div className="flex items-center gap-1 shrink-0">
                          {statusIcon(doc.tracking.status)}
                          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${statusColor(doc.tracking.status)}`}>
                            {doc.tracking.status.replace('_', ' ')}
                          </span>
                        </div>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
                        <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{formatDate(doc.uploadedAt)}</span>
                        <span>{formatBytes(doc.fileSize)}</span>
                        <span className="capitalize">{doc.metadata.category}</span>
                        {doc.ocrProcessed && <span className="text-emerald-600 font-medium flex items-center gap-0.5"><ScanSearch className="h-3 w-3" />OCR</span>}
                      </div>

                      {/* OCR snippet with highlight */}
                      {doc.extractedText && debouncedQuery && (
                        <p className="mt-1.5 line-clamp-2 text-xs text-slate-400 dark:text-slate-500">
                          <Highlight
                            text={doc.extractedText.substring(0, 200)}
                            query={debouncedQuery}
                          />
                        </p>
                      )}

                      {/* Tags */}
                      {doc.metadata.tags.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {doc.metadata.tags.slice(0, 4).map(tag => (
                            <button key={tag} onClick={e => { e.stopPropagation(); setQuery(tag) }}
                              className="flex items-center gap-0.5 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500 hover:bg-amber-100 hover:text-amber-700 dark:bg-slate-800 dark:text-slate-400">
                              <Tag className="h-2.5 w-2.5" />
                              <Highlight text={tag} query={debouncedQuery} />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-end gap-1 border-t border-slate-100 pt-2.5 dark:border-slate-800"
                    onClick={e => e.stopPropagation()}>
                    <button onClick={() => setPreview(doc)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800">
                      <Eye className="h-4 w-4" />
                    </button>
                    <button onClick={() => downloadFileWithFallback(doc.fileUrl, doc.fileName)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800">
                      <Download className="h-4 w-4" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
