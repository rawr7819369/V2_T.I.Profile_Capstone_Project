import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChevronRight,
  FileText,
  Calendar,
  Download,
  Archive,
  Trash2,
  CheckCircle,
  XCircle,
  Loader2,
  Search,
  LayoutGrid,
  List,
  Clock,
  ScanSearch,
  Copy,
} from 'lucide-react'

import AdminLayout from '../../layouts/AdminLayout'
import { useAdminDocuments } from '../../hooks/useAdminDocuments'
import { useAuthContext } from '../../context/AuthContext'
import OpenDocumentButton from '../../components/files/OpenDocumentButton'
import { getDisplayName, getSecondaryTitle } from '../../utils/fileNames'

import {
  searchDocuments,
  updateDocumentStatus,
  archiveDocument,
  deleteDocument,
  type InstitutionDocument,
} from '../../supabase/documents'

import { downloadStoredDocument } from '../../utils/openStoredDocument'

type ViewMode = 'grid' | 'list'

type StatusFilter =
  | 'all'
  | 'Pending Verification'
  | 'Verified'
  | 'Returned for Correction'
  | 'Archived'
  | 'draft'

interface Toast {
  id: string
  type: 'success' | 'error' | 'info'
  message: string
}

function safeMillis(value: string | null | undefined): number {
  if (!value) return 0

  const timestamp = new Date(value).getTime()

  return Number.isNaN(timestamp) ? 0 : timestamp
}

function formatBytes(bytes: number): string {
  if (!bytes) return '0 B'

  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return (bytes / Math.pow(k, i)).toFixed(1) + ' ' + sizes[i]
}

function formatDate(value: string | null | undefined): string {
  const ms = safeMillis(value)

  if (!ms) return '—'

  return new Date(ms).toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function statusColor(status: string): string {
  switch (status) {
    case 'Pending Verification':
      return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'

    case 'Verified':
      return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'

    case 'Returned for Correction':
      return 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'

    case 'Archived':
      return 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300'

    case 'draft':
      return 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'

    default:
      return 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
  }
}

export default function FileManagement() {
  const { userProfile } = useAuthContext()
  const { docs, stats, loading, connected } = useAdminDocuments({
    searchProjection: true,
  })

  const [viewMode, setViewMode] = useState<ViewMode>('list')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>('all')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [searchResults, setSearchResults] = useState<InstitutionDocument[]>([])
  const [totalResults, setTotalResults] = useState(0)
  const [searchLoading, setSearchLoading] = useState(true)
  const [searchError, setSearchError] = useState('')

  const [actionLoading, setActionLoading] =
    useState<Record<string, boolean>>({})

  const [toasts, setToasts] = useState<Toast[]>([])

  const [rejectModal, setRejectModal] = useState<{
    open: boolean
    docId: string
    reason: string
  }>({
    open: false,
    docId: '',
    reason: '',
  })

  const addToast = (
    type: Toast['type'],
    message: string
  ) => {
    const id = Math.random().toString(36).slice(2)

    setToasts((previous) => [
      ...previous,
      {
        id,
        type,
        message,
      },
    ])

    setTimeout(() => {
      setToasts((previous) =>
        previous.filter((toast) => toast.id !== id)
      )
    }, 4000)
  }

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedSearch(search),
      250,
    )
    return () => window.clearTimeout(timer)
  }, [search])

  useEffect(() => {
    let active = true
    void Promise.resolve().then(async () => {
      if (!active) return
      setSearchLoading(true)
      setSearchError('')

      try {
        const result = await searchDocuments(debouncedSearch, {
          page: currentPage,
          pageSize: 10,
          matchAllTerms: true,
          status: statusFilter,
        })
        if (!active) return
        const pages = Math.max(1, Math.ceil(result.total / 10))
        if (currentPage > pages) {
          setCurrentPage(pages)
          return
        }
        setSearchResults(result.documents)
        setTotalResults(result.total)
      } catch (error) {
        if (!active) return
        console.error('[FileManagement] Search failed:', error)
        setSearchResults([])
        setTotalResults(0)
        setSearchError(
          error instanceof Error
            ? error.message
            : 'Unable to search files. Please try again.',
        )
      } finally {
        if (active) setSearchLoading(false)
      }
    })
    return () => {
      active = false
    }
  }, [debouncedSearch, statusFilter, currentPage, docs])

  const filtered = searchResults
  const totalPages = Math.max(1, Math.ceil(totalResults / 10))

  const updateSearch = (value: string) => {
    setCurrentPage(1)
    setSearchLoading(true)
    setSearch(value)
  }

  const updateStatus = (value: StatusFilter) => {
    setCurrentPage(1)
    setSearchLoading(true)
    setStatusFilter(value)
  }

  const changePage = (page: number) => {
    setSearchLoading(true)
    setCurrentPage(page)
  }

  const handleApprove = async (
    doc: InstitutionDocument
  ) => {
    if (!userProfile) return

    setActionLoading((previous) => ({
      ...previous,
      [doc.id]: true,
    }))

    try {
      await updateDocumentStatus(
        doc.id,
        'Verified',
        'admin_approval',
        userProfile.uid,
        userProfile.fullName,
        'Approved via File Management'
      )

      addToast(
        'success',
        `"${getDisplayName(doc)}" approved.`
      )
    } catch (error) {
      console.error(
        '[FileManagement] Failed to approve document:',
        error
      )

      addToast(
        'error',
        'Failed to approve document.'
      )
    } finally {
      setActionLoading((previous) => ({
        ...previous,
        [doc.id]: false,
      }))
    }
  }

  const handleRejectConfirm = async () => {
    if (!userProfile || !rejectModal.docId) return

    const { docId, reason } = rejectModal

    setRejectModal({
      open: false,
      docId: '',
      reason: '',
    })

    setActionLoading((previous) => ({
      ...previous,
      [docId]: true,
    }))

    try {
      await updateDocumentStatus(
        docId,
        'Returned for Correction',
        'admin_rejection',
        userProfile.uid,
        userProfile.fullName,
        reason ||
          'Rejected via File Management'
      )

      addToast(
        'info',
        'Document returned for correction.'
      )
    } catch (error) {
      console.error(
        '[FileManagement] Failed to reject document:',
        error
      )

      addToast(
        'error',
        'Failed to reject document.'
      )
    } finally {
      setActionLoading((previous) => ({
        ...previous,
        [docId]: false,
      }))
    }
  }

  const handleArchive = async (
    docId: string
  ) => {
    if (!userProfile) return

    setActionLoading((previous) => ({
      ...previous,
      [docId]: true,
    }))

    try {
      await archiveDocument(
        docId,
        userProfile.uid
      )

      addToast(
        'success',
        'Document archived.'
      )
    } catch (error) {
      console.error(
        '[FileManagement] Failed to archive document:',
        error
      )

      addToast(
        'error',
        'Failed to archive document.'
      )
    } finally {
      setActionLoading((previous) => ({
        ...previous,
        [docId]: false,
      }))
    }
  }

  const handleDelete = async (
    docId: string,
    title: string
  ) => {
    if (!confirm(`Delete "${title}"?`)) return

    if (!userProfile) return

    setActionLoading((previous) => ({
      ...previous,
      [docId]: true,
    }))

    try {
      await deleteDocument(
        docId,
        userProfile.uid
      )

      addToast(
        'success',
        'Document deleted.'
      )
    } catch (error) {
      console.error(
        '[FileManagement] Failed to delete document:',
        error
      )

      addToast(
        'error',
        'Failed to delete document.'
      )
    } finally {
      setActionLoading((previous) => ({
        ...previous,
        [docId]: false,
      }))
    }
  }

  return (
    <AdminLayout>
      <motion.div
        initial={{
          opacity: 0,
          y: 12,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        className="space-y-6"
      >
        {/* Toasts */}
        <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
          <AnimatePresence>
            {toasts.map((toast) => (
              <motion.div
                key={toast.id}
                initial={{
                  opacity: 0,
                  x: 40,
                }}
                animate={{
                  opacity: 1,
                  x: 0,
                }}
                exit={{
                  opacity: 0,
                  x: 40,
                }}
                className={`pointer-events-auto flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium shadow-lg ${
                  toast.type === 'success'
                    ? 'bg-emerald-500 text-white'
                    : toast.type === 'error'
                    ? 'bg-rose-500 text-white'
                    : 'bg-slate-800 text-white'
                }`}
              >
                {toast.type === 'success' && (
                  <CheckCircle className="h-4 w-4" />
                )}

                {toast.type === 'error' && (
                  <XCircle className="h-4 w-4" />
                )}

                {toast.type === 'info' && (
                  <Clock className="h-4 w-4" />
                )}

                <span>{toast.message}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Reject modal */}
        <AnimatePresence>
          {rejectModal.open && (
            <motion.div
              initial={{
                opacity: 0,
              }}
              animate={{
                opacity: 1,
              }}
              exit={{
                opacity: 0,
              }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
            >
              <motion.div
                initial={{
                  scale: 0.9,
                }}
                animate={{
                  scale: 1,
                }}
                exit={{
                  scale: 0.9,
                }}
                className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900"
              >
                <div className="mb-4 flex items-center gap-3">
                  <div className="rounded-xl bg-rose-100 p-2 dark:bg-rose-900/30">
                    <XCircle className="h-5 w-5 text-rose-600" />
                  </div>

                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">
                      Reject Document
                    </h3>

                    <p className="text-xs text-slate-500">
                      Return this document to the staff member for correction.
                    </p>
                  </div>
                </div>

                <textarea
                  value={rejectModal.reason}
                  onChange={(event) =>
                    setRejectModal((previous) => ({
                      ...previous,
                      reason: event.target.value,
                    }))
                  }
                  placeholder="Optional rejection reason…"
                  rows={4}
                  className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-rose-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />

                <div className="mt-4 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setRejectModal({
                        open: false,
                        docId: '',
                        reason: '',
                      })
                    }
                    className="rounded-xl px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    onClick={handleRejectConfirm}
                    className="flex items-center gap-2 rounded-xl bg-rose-500 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-600"
                  >
                    <XCircle className="h-4 w-4" />
                    Reject
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="mb-1 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <span>Dashboard</span>

              <ChevronRight className="h-4 w-4" />

              <span>File Management</span>
            </div>

            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
              File Management
            </h1>

            <p className="mt-1 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
              <span
                className={`inline-flex h-2 w-2 rounded-full ${
                  connected
                    ? 'animate-pulse bg-emerald-400'
                    : 'bg-amber-400'
                }`}
              />

              {connected
                ? 'Live'
                : 'Connecting…'}{' '}
              · {stats.total} file
              {stats.total !== 1 ? 's' : ''} ·{' '}
              {formatBytes(stats.totalSizeBytes)} used
            </p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            {
              label: 'Total',
              value: stats.total,
              icon: FileText,
              color: 'text-slate-600',
            },
            {
              label: 'Pending',
              value: stats.pending,
              icon: Clock,
              color: 'text-amber-600',
            },
            {
              label: 'Approved',
              value: stats.approved,
              icon: CheckCircle,
              color: 'text-emerald-600',
            },
            {
              label: 'OCR Done',
              value: stats.ocrProcessed,
              icon: ScanSearch,
              color: 'text-blue-600',
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/80 p-3 shadow-sm dark:border-slate-700 dark:bg-slate-900/80"
            >
              <stat.icon
                className={`h-5 w-5 ${stat.color}`}
              />

              <div>
                <p className="text-xl font-bold text-slate-900 dark:text-white">
                  {loading ? '—' : stat.value}
                </p>

                <p className="text-xs text-slate-500">
                  {stat.label}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
          <div className="relative min-w-[180px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

            <input
              value={search}
              onChange={(event) => updateSearch(event.target.value)}
              placeholder="Search files, tags, OCR text…"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm outline-none focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) =>
              updateStatus(event.target.value as StatusFilter)
            }
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="all">
              All Status
            </option>

            <option value="Pending Verification">
              Pending Verification
            </option>

            <option value="Verified">
              Verified
            </option>

            <option value="Returned for Correction">
              Returned for Correction
            </option>

            <option value="Archived">
              Archived
            </option>

            <option value="draft">
              Draft
            </option>
          </select>

          <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() =>
                setViewMode('list')
              }
              title="List view"
              className={`rounded-lg p-2 ${
                viewMode === 'list'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <List className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() =>
                setViewMode('grid')
              }
              title="Grid view"
              className={`rounded-lg p-2 ${
                viewMode === 'grid'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>

          <span className="ml-auto text-xs text-slate-400">
            {totalResults} result
            {totalResults !== 1 ? 's' : ''}
          </span>
        </div>

        {/* Content */}
        {searchLoading ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white/80 py-20 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
            <Loader2 className="h-8 w-8 animate-spin text-amber-400" />

            <p className="mt-3 text-sm text-slate-500">
              Loading files…
            </p>
          </div>
        ) : searchError ? (
          <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            Search failed: {searchError}
          </div>
        ) : totalResults === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white/80 py-20 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
            <FileText className="h-12 w-12 text-slate-300" />

            <p className="mt-3 text-slate-500">
              No files found
            </p>
          </div>
        ) : (
          <div
            className={
              viewMode === 'grid'
                ? 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3'
                : 'space-y-3'
            }
          >
            <AnimatePresence initial={false}>
              {filtered.map((doc) => {
                const busy =
                  actionLoading[doc.id]

                const hasAdminCopy = doc.hasAdminFile

                const currentStatus =
                  doc.status

                const title = getDisplayName(doc)
                const secondaryTitle = getSecondaryTitle(doc)

                return (
                  <motion.div
                    key={doc.id}
                    initial={{
                      opacity: 0,
                      y: 8,
                    }}
                    animate={{
                      opacity: 1,
                      y: 0,
                    }}
                    exit={{
                      opacity: 0,
                      scale: 0.98,
                    }}
                    layout
                    className="rounded-2xl border border-slate-200 bg-white/90 p-4 shadow-sm transition hover:shadow-md dark:border-slate-700 dark:bg-slate-900/80"
                  >
                    <div className="flex items-start gap-3">
                      <div className="rounded-xl bg-amber-50 p-2.5 dark:bg-amber-900/20">
                        <FileText className="h-5 w-5 text-amber-600" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {title}
                          </h3>

                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusColor(
                              currentStatus
                            )}`}
                          >
                            {currentStatus}
                          </span>
                        </div>

                        {secondaryTitle && (
                          <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                            {secondaryTitle}
                          </p>
                        )}

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />

                            {formatDate(
                              doc.uploadedAt
                            )}
                          </span>

                          <span>
                            {formatBytes(
                              doc.fileSize
                            )}
                          </span>

                          {doc.ocrProcessed && (
                            <span className="flex items-center gap-1 font-medium text-emerald-600">
                              <ScanSearch className="h-3 w-3" />
                              OCR ✓
                            </span>
                          )}
                        </div>

                        {Array.isArray(
                          doc.metadata?.tags
                        ) &&
                          doc.metadata.tags.length >
                            0 && (
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {doc.metadata.tags
                                .slice(0, 3)
                                .map((tag) => (
                                  <span
                                    key={tag}
                                    className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                                  >
                                    {tag}
                                  </span>
                                ))}
                            </div>
                          )}
                          {!searchLoading && !searchError && totalPages > 1 && (
                            <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white/80 p-4 text-sm dark:border-slate-700 dark:bg-slate-900/80">
                              <span className="text-slate-500">
                                Showing {(currentPage - 1) * 10 + 1}–
                                {Math.min(currentPage * 10, totalResults)} of {totalResults}
                              </span>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={currentPage === 1}
                                  onClick={() => changePage(currentPage - 1)}
                                  className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-40 dark:border-slate-700"
                                >
                                  Previous
                                </button>
                                <span>
                                  Page {currentPage} of {totalPages}
                                </span>
                                <button
                                  type="button"
                                  disabled={currentPage === totalPages}
                                  onClick={() => changePage(currentPage + 1)}
                                  className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-40 dark:border-slate-700"
                                >
                                  Next
                                </button>
                              </div>
                            </div>
                          )}

                        {hasAdminCopy && (
                          <p className="mt-1 flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                            <Copy className="h-3 w-3" />
                            Admin copy stored
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                      {currentStatus ===
                        'Pending Verification' &&
                      !busy ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleApprove(doc)
                            }
                            className="flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600"
                          >
                            <CheckCircle className="h-3.5 w-3.5" />
                            Approve
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setRejectModal({
                                open: true,
                                docId: doc.id,
                                reason: '',
                              })
                            }
                            className="flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-900/20 dark:text-rose-300"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Reject
                          </button>
                        </div>
                      ) : busy ? (
                        <div className="flex items-center gap-2 text-xs text-slate-400">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Processing…
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">
                          {currentStatus}
                        </span>
                      )}

                      <div className="flex items-center gap-1">
                        <OpenDocumentButton
                          documentId={doc.id}
                          label="View"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                        />

                        <button
                          type="button"
                          onClick={() => {
                            void downloadStoredDocument(doc.id, getDisplayName(doc)).catch(error => {
                              console.error('[AdminFileManagement] Download failed:', error)
                              addToast(
                                'error',
                                error instanceof Error
                                  ? error.message
                                  : 'Unable to download this document. Please try again.',
                              )
                            })
                          }}
                          title="Download"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Download className="h-4 w-4" />
                        </button>

                        {currentStatus !==
                          'Archived' && (
                          <button
                            type="button"
                            onClick={() =>
                              handleArchive(
                                doc.id
                              )
                            }
                            disabled={busy}
                            title="Archive"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-40 dark:hover:bg-slate-800"
                          >
                            <Archive className="h-4 w-4" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            handleDelete(
                              doc.id,
                              title
                            )
                          }
                          disabled={busy}
                          title="Delete"
                          className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 disabled:opacity-40 dark:hover:bg-rose-900/20"
                        >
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