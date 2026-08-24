import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Search, Download, Eye, FileText, Calendar, FolderOpen, Tag, Upload, Clock, CheckCircle } from 'lucide-react'
import StaffLayout from '../../layouts/StaffLayout'
import {
  getUserDocuments,
  searchDocuments,
  updateDocumentStatus,
  type InstitutionDocument,
} from '../../firebase/documents'
import { useAuthContext } from '../../context/AuthContext'
import { downloadFileWithFallback } from '../../utils/download'

type FilterStatus = 'all' | 'draft' | 'pending_review' | 'approved' | 'rejected'

export default function StaffDocumentManagement() {
  const { userProfile } = useAuthContext()
  const [documents, setDocuments] = useState<InstitutionDocument[]>([])
  const [filteredDocs, setFilteredDocs] = useState<InstitutionDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all')

  useEffect(() => {
    loadDocuments()
    // Set up periodic refresh for real-time updates
    const interval = setInterval(() => {
      loadDocuments()
    }, 10000) // Refresh every 10 seconds

    return () => clearInterval(interval)
  }, [userProfile])

  useEffect(() => {
    applyFilters()
  }, [documents, searchQuery, statusFilter])

  const loadDocuments = async () => {
    if (!userProfile) return
    setLoading(true)
    try {
      const docs = await getUserDocuments(userProfile.uid, userProfile.department?.toLowerCase())
      setDocuments(docs)
    } catch (error) {
      console.error('Error loading documents:', error)
    } finally {
      setLoading(false)
    }
  }

  const applyFilters = async () => {
    let filtered = [...documents]

    // Apply status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter((doc) => doc.tracking.status === statusFilter)
    }

    // Apply search using the searchDocuments function for better results
    if (searchQuery) {
      try {
        const searchResults = await searchDocuments(searchQuery)
        // Filter search results to only include user's documents from their department
        filtered = searchResults.filter((doc) => 
          doc.uploadedByUid === userProfile?.uid &&
          doc.departmentId === (userProfile?.department?.toLowerCase() || 'general') &&
          (statusFilter === 'all' || doc.tracking.status === statusFilter)
        )
      } catch (error) {
        console.error('Error searching documents:', error)
        // Fallback to client-side search
        const query = searchQuery.toLowerCase()
        filtered = filtered.filter((doc) =>
          doc.metadata.title.toLowerCase().includes(query) ||
          doc.extractedText.toLowerCase().includes(query) ||
          doc.metadata.tags.some((tag) => tag.toLowerCase().includes(query))
        )
      }
    }

    // Sort by date (newest first)
    filtered.sort((a, b) => b.uploadedAt.toMillis() - a.uploadedAt.toMillis())

    setFilteredDocs(filtered)
  }

  const handleStatusChange = async (docId: string, newStatus: FilterStatus) => {
    try {
      await updateDocumentStatus(docId, newStatus as any, 'staff_review', userProfile?.uid || '', userProfile?.fullName, `Status changed to ${newStatus}`)
      await loadDocuments()
    } catch (error) {
      console.error('Error updating status:', error)
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft':
        return 'bg-slate-100 text-slate-700'
      case 'pending_review':
        return 'bg-amber-100 text-amber-700'
      case 'approved':
        return 'bg-emerald-100 text-emerald-700'
      case 'rejected':
        return 'bg-rose-100 text-rose-700'
      default:
        return 'bg-slate-100 text-slate-700'
    }
  }

  const handleDownload = async (doc: InstitutionDocument) => {
    const url = doc.fileUrl
    if (!url) return
    try {
      await downloadFileWithFallback(url, doc.fileName)
    } catch (error) {
      console.error('Download error:', error)
    }
  }

  return (
    <StaffLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">My Documents</h1>
            <p className="text-slate-600 dark:text-slate-400">Manage and track your uploaded documents</p>
          </div>
          <button
            onClick={() => window.location.href = '/staff/upload'}
            className="flex items-center gap-2 rounded-full bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-300"
          >
            <Upload className="h-4 w-4" />
            Upload New
          </button>
        </div>

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Total', value: documents.length, icon: FileText, color: 'bg-amber-100 text-amber-700' },
            { label: 'Draft', value: documents.filter((d) => d.tracking.status === 'draft').length, icon: Clock, color: 'bg-slate-100 text-slate-700' },
            { label: 'Pending', value: documents.filter((d) => d.tracking.status === 'pending_review').length, icon: CheckCircle, color: 'bg-amber-100 text-amber-700' },
            { label: 'Approved', value: documents.filter((d) => d.tracking.status === 'approved').length, icon: CheckCircle, color: 'bg-emerald-100 text-emerald-700' },
          ].map((stat) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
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

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search your documents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm outline-none focus:border-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as FilterStatus)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm outline-none focus:border-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="all">All Status</option>
            <option value="draft">Draft</option>
            <option value="pending_review">Pending Review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {/* Documents List */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-slate-500">Loading documents...</div>
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white/80 py-12 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
            <FileText className="h-12 w-12 text-slate-300" />
            <p className="mt-4 text-slate-500">No documents found</p>
            <button
              onClick={() => window.location.href = '/staff/upload'}
              className="mt-4 flex items-center gap-2 rounded-full bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-300"
            >
              <Upload className="h-4 w-4" />
              Upload Your First Document
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredDocs.map((doc) => (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm transition hover:shadow-md dark:border-slate-700 dark:bg-slate-900/80"
              >
                <div className="flex items-start gap-4">
                  <div className="flex-1">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <h3 className="font-semibold text-slate-900 dark:text-slate-100">{doc.metadata.title}</h3>
                        <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-500">
                          <span className="flex items-center gap-1">
                            <FolderOpen className="h-4 w-4" />
                            {doc.metadata.category}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            {new Date(doc.uploadedAt.toMillis()).toLocaleDateString()}
                          </span>
                          <span>{formatFileSize(doc.fileSize)}</span>
                          {doc.ocrProcessed && (
                            <span className="flex items-center gap-1 text-emerald-600">
                              <CheckCircle className="h-4 w-4" />
                              OCR Processed
                            </span>
                          )}
                        </div>
                        {doc.metadata.tags.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-2">
                            {doc.metadata.tags.map((tag) => (
                              <span
                                key={tag}
                                className="flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                              >
                                <Tag className="h-3 w-3" />
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusColor(doc.tracking.status)}`}>
                          {doc.tracking.status.replace('_', ' ')}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-700">
                      <div className="flex items-center gap-2">
                        {doc.tracking.status === 'draft' && (
                          <button
                            onClick={() => handleStatusChange(doc.id, 'pending_review')}
                            className="rounded-lg border border-amber-400 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 transition hover:bg-amber-100 dark:border-amber-600 dark:bg-amber-900/20 dark:text-amber-400"
                          >
                            Submit for Review
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => window.open(doc.fileUrl, '_blank')}
                          className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                          title="View"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDownload(doc)}
                          className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                          title="Download"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </StaffLayout>
  )
}
