import { motion } from 'framer-motion'
import { Clock3, FileText, Download, Eye } from 'lucide-react'
import { useState, useEffect } from 'react'
import StaffLayout from '../../layouts/StaffLayout'
import { subscribeToUserDocuments } from '../../firebase/documents'
import { useAuthContext } from '../../context/AuthContext'
import type { InstitutionDocument } from '../../firebase/documents'
import { downloadFileWithFallback } from '../../utils/download'

export default function StaffRecent() {
  const { userProfile } = useAuthContext()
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
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Recent Documents</h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            Quick access to documents recently viewed, uploaded, or edited by your staff account.
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-slate-500">Loading recent documents...</div>
          </div>
        ) : documents.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white/80 py-12 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
            <FileText className="h-12 w-12 text-slate-300" />
            <p className="mt-4 text-slate-500">No recent documents found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {documents.map((doc) => (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center justify-between rounded-[24px] border border-slate-200/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-2xl bg-yellow-400/15 p-2.5 text-yellow-600 dark:bg-yellow-400/15 dark:text-yellow-300">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">{doc.metadata.title}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      <Clock3 className="inline h-3 w-3 mr-1" /> Uploaded {getRelativeTime(doc.uploadedAt)} • {doc.departmentId} • {formatFileSize(doc.fileSize)}
                    </p>
                  </div>
                </div>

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
                    onClick={() => downloadFileWithFallback(doc.fileUrl, doc.fileName)}
                    className="flex items-center gap-1 rounded-xl bg-yellow-400 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-yellow-300"
                  >
                    <Download className="h-3.5 w-3.5" /> Download
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </StaffLayout>
  )
}
