import { motion } from 'framer-motion'
import { Search, Filter, FileText, Download, Eye, Calendar, Building, Sparkles } from 'lucide-react'
import { useState, useEffect } from 'react'
import StaffLayout from '../../layouts/StaffLayout'
import { searchDocuments, subscribeToUserDocuments } from '../../firebase/documents'
import { useAuthContext } from '../../context/AuthContext'
import type { InstitutionDocument } from '../../firebase/documents'
import { downloadFileWithFallback } from '../../utils/download'

export default function StaffSearch() {
  const { userProfile } = useAuthContext()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedDept, setSelectedDept] = useState('All')
  const [selectedDocType, setSelectedDocType] = useState('All')
  const [documents, setDocuments] = useState<InstitutionDocument[]>([])
  const [filteredDocs, setFilteredDocs] = useState<InstitutionDocument[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userProfile) return

    setLoading(true)
    const unsubscribe = subscribeToUserDocuments(
      userProfile.uid,
      (docs) => {
        setDocuments(docs)
        setFilteredDocs(docs)
        setLoading(false)
      },
      userProfile.department?.toLowerCase()
    )

    return () => unsubscribe()
  }, [userProfile?.uid])

  useEffect(() => {
    applyFilters()
  }, [searchQuery, selectedDept, selectedDocType, documents])

  const applyFilters = () => {
    let filtered = [...documents]

    // Apply department filter
    if (selectedDept !== 'All') {
      filtered = filtered.filter((doc) => doc.departmentId === selectedDept.toLowerCase())
    }

    // Apply document type filter
    if (selectedDocType !== 'All') {
      filtered = filtered.filter((doc) => doc.fileType.includes(selectedDocType.toLowerCase()))
    }

    // Apply search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter((doc) =>
        doc.metadata.title.toLowerCase().includes(query) ||
        doc.extractedText.toLowerCase().includes(query) ||
        doc.metadata.tags.some((tag) => tag.toLowerCase().includes(query))
      )
    }

    setFilteredDocs(filtered)
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
  }

  const getRelativeTime = (timestamp: any) => {
    const date = new Date(timestamp.toMillis())
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

    if (diffHours < 1) return 'Just now'
    if (diffHours < 24) return `${diffHours} hours ago`
    if (diffDays < 7) return `${diffDays} days ago`
    return date.toLocaleDateString()
  }

  return (
    <StaffLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Search & Filter Documents</h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            Search across OCR-extracted text, titles, departments, serial numbers, and tags for staff-accessible documents.
          </p>
        </div>

        {/* Search Bar & Filters */}
        <div className="rounded-[28px] border border-slate-200/80 bg-white/70 p-6 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by keyword, OCR text, memo number, title, or tags..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-12 pr-4 text-sm text-slate-900 outline-none transition focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:ring-yellow-400/20"
              />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-slate-500" />
                <select
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  className="rounded-2xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <option value="All">All Scope</option>
                  <option value="Registrar Office">Registrar Office</option>
                  <option value="General Campus">General Campus</option>
                </select>
              </div>

              <select
                value={selectedDocType}
                onChange={(e) => setSelectedDocType(e.target.value)}
                className="rounded-2xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="All">All Formats</option>
                <option value="PDF">PDF Documents</option>
                <option value="Excel">Excel Spreadsheets</option>
                <option value="Word">Word Documents</option>
              </select>
            </div>
          </div>
        </div>

        {/* Results List */}
        <div className="space-y-4">
          <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
            <span>Found <strong className="text-slate-900 dark:text-white">{filteredDocs.length}</strong> matching documents</span>
            <span className="text-xs">Showing accessible staff files</span>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-slate-500">Loading documents...</div>
            </div>
          ) : filteredDocs.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white/80 py-12 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
              <FileText className="h-12 w-12 text-slate-300" />
              <p className="mt-4 text-slate-500">No documents found</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredDocs.map((doc) => (
                <motion.div
                  key={doc.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-[24px] border border-slate-200/80 bg-white/70 p-5 shadow-sm transition hover:shadow-md dark:border-slate-700 dark:bg-slate-900/70"
                >
                  <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                    <div className="flex items-start gap-4">
                      <div className="rounded-2xl bg-yellow-400/15 p-3 text-yellow-600 dark:bg-yellow-400/15 dark:text-yellow-300">
                        <FileText className="h-6 w-6" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-slate-900 dark:text-white">{doc.metadata.title}</h3>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {doc.fileType.split('/')[1].toUpperCase()}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          <Building className="inline h-3.5 w-3.5 mr-1" /> {doc.departmentId} • <Calendar className="inline h-3.5 w-3.5 mr-1" /> {getRelativeTime(doc.uploadedAt)} • Size: {formatFileSize(doc.fileSize)}
                        </p>

                        <div className="mt-3 flex items-start gap-2 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/60">
                          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-yellow-500" />
                         <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                            <span className="font-medium text-slate-800 dark:text-slate-200">OCR Extract: </span>
                            {doc.extractedText?.substring(0, 150) || 'No text extracted'}...
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end md:self-center">
                      <button
                        type="button"
                        onClick={() => window.open(doc.fileUrl, '_blank')}
                        className="flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <Eye className="h-4 w-4" />
                        View Details
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadFileWithFallback(doc.fileUrl, doc.fileName)}
                        className="flex items-center gap-1.5 rounded-2xl bg-yellow-400 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-yellow-300"
                      >
                        <Download className="h-4 w-4" />
                        Download
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </StaffLayout>
  )
}
