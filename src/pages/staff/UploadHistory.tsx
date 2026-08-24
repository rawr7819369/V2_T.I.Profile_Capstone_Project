import { motion } from 'framer-motion'
import { History, FileText, Calendar, Building, CheckCircle2, Clock } from 'lucide-react'
import { useState, useEffect } from 'react'
import StaffLayout from '../../layouts/StaffLayout'
import { subscribeToUserDocuments } from '../../firebase/documents'
import { useAuthContext } from '../../context/AuthContext'
import type { InstitutionDocument } from '../../firebase/documents'

interface UploadRecord {
  id: string
  fileName: string
  uploadedAt: string
  fileSize: string
  category: string
  detectedType: string
  status: 'Pending Verification' | 'Verified' | 'Archived'
}

export default function StaffUploadHistory() {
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

  const convertToUploadRecord = (doc: InstitutionDocument): UploadRecord => {
    let status: UploadRecord['status'] = 'Pending Verification'
    if (doc.tracking.status === 'approved') status = 'Verified'
    if (doc.tracking.status === 'archived') status = 'Archived'

    const uploadedDate = new Date(doc.uploadedAt.toMillis())
    const uploadedAtStr = uploadedDate.toLocaleString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })

    return {
      id: doc.id,
      fileName: doc.metadata.title,
      uploadedAt: uploadedAtStr,
      fileSize: formatFileSize(doc.fileSize),
      category: doc.departmentId,
      detectedType: doc.metadata.category,
      status,
    }
  }

  const uploadRecords = documents.map(convertToUploadRecord)

  return (
    <StaffLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Upload History</h1>
            <p className="mt-1 text-slate-600 dark:text-slate-300">
              Audit log of all physical documents scanned and files uploaded by your staff account.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white/70 px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-200">
            Total Uploads: <span className="text-yellow-600 dark:text-yellow-400 font-bold">{uploadRecords.length}</span>
          </div>
        </div>

        {/* History Table */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-slate-500">Loading upload history...</div>
          </div>
        ) : uploadRecords.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white/80 py-12 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
            <FileText className="h-12 w-12 text-slate-300" />
            <p className="mt-4 text-slate-500">No upload history found</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-[28px] border border-slate-200/80 bg-white/70 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600 dark:text-slate-300">
                <thead className="border-b border-slate-200/80 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-400">
                  <tr>
                    <th className="px-6 py-4">Document Name</th>
                    <th className="px-6 py-4">Upload Date</th>
                    <th className="px-6 py-4">Detected Category</th>
                    <th className="px-6 py-4">File Size</th>
                    <th className="px-6 py-4">Current Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-slate-700/70">
                  {uploadRecords.map((record) => (
                    <tr key={record.id} className="transition hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="rounded-xl bg-yellow-400/15 p-2 text-yellow-600 dark:bg-yellow-400/15 dark:text-yellow-300">
                            <FileText className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-white">{record.fileName}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{record.detectedType}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs font-medium text-slate-700 dark:text-slate-300">
                        <Calendar className="inline h-3.5 w-3.5 mr-1" /> {record.uploadedAt}
                      </td>
                      <td className="px-6 py-4 text-xs font-medium text-slate-700 dark:text-slate-300">
                        <Building className="inline h-3.5 w-3.5 mr-1" /> {record.category}
                      </td>
                      <td className="px-6 py-4 text-xs font-medium text-slate-500">{record.fileSize}</td>
                      <td className="px-6 py-4">
                        {record.status === 'Pending Verification' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-400/15 dark:text-amber-300">
                            <Clock className="h-3 w-3" /> Pending
                          </span>
                        )}
                        {record.status === 'Verified' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" /> Verified
                          </span>
                        )}
                        {record.status === 'Archived' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-800 dark:bg-blue-400/15 dark:text-blue-300">
                            <History className="h-3 w-3" /> Archived
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </motion.div>
    </StaffLayout>
  )
}
