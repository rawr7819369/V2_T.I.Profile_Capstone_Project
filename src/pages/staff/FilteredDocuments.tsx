import { motion } from 'framer-motion'
import { FolderOpen, ShieldCheck, Download, Eye } from 'lucide-react'
import { useState, useEffect } from 'react'
import StaffLayout from '../../layouts/StaffLayout'
import FilePreviewDrawer from '../../modules/files/FilePreviewDrawer'
import type { FileItem } from '../../types/fileManagement'
import { subscribeToUserDocuments } from '../../firebase/documents'
import { useAuthContext } from '../../context/AuthContext'
import type { InstitutionDocument } from '../../firebase/documents'
import { downloadFileWithFallback } from '../../utils/download'

interface FilteredDoc {
  id: string
  title: string
  scope: 'Department-Specific' | 'General Institutional'
  department: string
  fileType: string
  fileSize: string
  lastUpdated: string
  summaryText: string
  fileUrl: string
}

export default function StaffFilteredDocuments() {
  const { userProfile } = useAuthContext()
  const [filterCategory, setFilterCategory] = useState<'All' | 'Department-Specific' | 'General Institutional'>('All')
  const [previewFile, setPreviewFile] = useState<FileItem | null>(null)
  const [documents, setDocuments] = useState<InstitutionDocument[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userProfile) return

    setLoading(true)
    const unsubscribe = subscribeToUserDocuments(
      userProfile.uid,
      (docs) => {
        setDocuments(docs)
        setLoading(false)
      },
      userProfile.department?.toLowerCase()
    )

    return () => unsubscribe()
  }, [userProfile?.uid])

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
  }

  const convertToFilteredDoc = (doc: InstitutionDocument): FilteredDoc => {
    const userDept = userProfile?.department?.toLowerCase() || ''
    const isDepartmentSpecific = doc.departmentId === userDept
    const scope: FilteredDoc['scope'] = isDepartmentSpecific ? 'Department-Specific' : 'General Institutional'

    const lastUpdated = new Date(doc.updatedAt.toMillis())
    const now = new Date()
    const diffMs = now.getTime() - lastUpdated.getTime()
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

    let lastUpdatedStr = 'Just now'
    if (diffHours < 24) lastUpdatedStr = `${diffHours} hours ago`
    else if (diffDays < 7) lastUpdatedStr = `${diffDays} days ago`
    else lastUpdatedStr = lastUpdated.toLocaleDateString()

    return {
      id: doc.id,
      title: doc.metadata.title,
      scope,
      department: isDepartmentSpecific ? doc.departmentId : 'All Authorized Staff',
      fileType: doc.fileType.split('/')[1].toUpperCase(),
      fileSize: formatFileSize(doc.fileSize),
      lastUpdated: lastUpdatedStr,
      summaryText: doc.extractedText?.substring(0, 150) + '...' || 'No text extracted',
      fileUrl: doc.fileUrl,
    }
  }

  const filteredDocs = documents.map(convertToFilteredDoc)

  const displayedDocs = filteredDocs.filter((doc) => {
    if (filterCategory === 'All') return true
    return doc.scope === filterCategory
  })

  return (
    <StaffLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Filtered Documents</h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            Categorized document repository based on access rules. Department-specific files are scoped to your assigned department, while general institutional documents are available campus-wide.
          </p>
        </div>

        {/* Category Toggle Tabs */}
        <div className="flex flex-wrap gap-2 rounded-[24px] border border-slate-200/80 bg-white/70 p-2 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
          {(['All', 'Department-Specific', 'General Institutional'] as const).map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setFilterCategory(category)}
              className={`rounded-2xl px-4 py-2.5 text-sm font-semibold transition ${filterCategory === category ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Document Cards */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-slate-500">Loading documents...</div>
          </div>
        ) : displayedDocs.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white/80 py-12 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
            <FolderOpen className="h-12 w-12 text-slate-300" />
            <p className="mt-4 text-slate-500">No filtered documents found</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {displayedDocs.map((doc) => (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col justify-between rounded-[28px] border border-slate-200/80 bg-white/70 p-5 shadow-sm transition hover:shadow-md dark:border-slate-700 dark:bg-slate-900/70"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="rounded-2xl bg-yellow-400/15 p-3 text-yellow-600 dark:bg-yellow-400/15 dark:text-yellow-300">
                      <FolderOpen className="h-6 w-6" />
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${doc.scope === 'Department-Specific' ? 'bg-purple-100 text-purple-800 dark:bg-purple-400/15 dark:text-purple-300' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300'}`}
                    >
                      {doc.scope}
                    </span>
                  </div>

                  <h3 className="mt-4 font-semibold text-slate-900 dark:text-white">{doc.title}</h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Target: {doc.department} • Format: {doc.fileType} ({doc.fileSize})
                  </p>

                  <div className="mt-3 rounded-2xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Abstract: </span>
                    {doc.summaryText}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-200/80 pt-3 dark:border-slate-700">
                  <span className="flex items-center gap-1 text-xs text-slate-500">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Permitted Access
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => window.open(doc.fileUrl, '_blank')}
                      className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <Eye className="h-3.5 w-3.5" /> View
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadFileWithFallback(doc.fileUrl, doc.title)}
                      className="flex items-center gap-1 rounded-xl bg-yellow-400 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-yellow-300"
                    >
                      <Download className="h-3.5 w-3.5" /> Download
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        <FilePreviewDrawer file={previewFile} onClose={() => setPreviewFile(null)} />
      </motion.div>
    </StaffLayout>
  )
}
