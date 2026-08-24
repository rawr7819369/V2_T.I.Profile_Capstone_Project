import { motion } from 'framer-motion'
import { FileText, Clock, CheckCircle2, AlertTriangle, Archive, RefreshCw, Eye, X, Upload } from 'lucide-react'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import StaffLayout from '../../layouts/StaffLayout'
import FilePreviewDrawer from '../../modules/files/FilePreviewDrawer'
import type { FileItem } from '../../types/fileManagement'
import { subscribeToUserDocuments } from '../../firebase/documents'
import { useAuthContext } from '../../context/AuthContext'
import type { InstitutionDocument } from '../../firebase/documents'
import { downloadFileWithFallback } from '../../utils/download'

interface SubmittedDoc {
  id: string
  name: string
  uploadedDate: string
  documentType: string
  status: 'Pending Verification' | 'Returned for Correction' | 'Verified' | 'Archived'
  feedback?: string
  ocrStatus: string
  department: string
  fileUrl: string
  rejectionInfo?: {
    reason: string
    adminName: string
    rejectedAt: string
  }
}

export default function StaffSubmitted() {
  const { userProfile } = useAuthContext()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<'All' | 'Pending Verification' | 'Returned for Correction' | 'Verified' | 'Archived'>('All')
  const [selectedFileForPreview, setSelectedFileForPreview] = useState<FileItem | null>(null)
  const [selectedRejection, setSelectedRejection] = useState<SubmittedDoc | null>(null)
  const [showRejectionModal, setShowRejectionModal] = useState(false)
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

  const convertToSubmittedDoc = (doc: InstitutionDocument): SubmittedDoc => {
    let status: SubmittedDoc['status'] = 'Pending Verification'
    if (doc.tracking.status === 'approved') status = 'Verified'
    if (doc.tracking.status === 'rejected') status = 'Returned for Correction'
    if (doc.tracking.status === 'archived') status = 'Archived'

    const uploadedDate = new Date(doc.uploadedAt.toMillis())
    const now = new Date()
    const diffMs = now.getTime() - uploadedDate.getTime()
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

    let uploadedDateStr = 'Just now'
    if (diffHours < 24) uploadedDateStr = `${diffHours} hours ago`
    else if (diffDays < 7) uploadedDateStr = `${diffDays} days ago`
    else uploadedDateStr = uploadedDate.toLocaleDateString()

    // Extract rejection information from tracking history
    let rejectionInfo: SubmittedDoc['rejectionInfo'] | undefined
    if (doc.tracking.status === 'rejected' && doc.tracking.history) {
      const rejectionEntry = doc.tracking.history.find(
        (entry) => entry.action === 'status_changed_to_rejected' || entry.action === 'rejected' || entry.action === 'Rejected'
      )
      if (rejectionEntry) {
        const rejectedDate = new Date(rejectionEntry.performedAt.toMillis())
        const rejectedDateStr = rejectedDate.toLocaleString()
        rejectionInfo = {
          reason: rejectionEntry.details || 'No reason provided',
          adminName: rejectionEntry.performedBy,
          rejectedAt: rejectedDateStr,
        }
      }
    }

    return {
      id: doc.id,
      name: doc.metadata.title,
      uploadedDate: uploadedDateStr,
      documentType: doc.metadata.category,
      status,
      ocrStatus: doc.ocrProcessed ? 'Processed' : 'Not Processed',
      department: doc.departmentId,
      fileUrl: doc.fileUrl,
      rejectionInfo,
    }
  }

  const submittedDocs = documents.map(convertToSubmittedDoc)

  const filteredDocs = submittedDocs.filter((doc) => {
    if (activeTab === 'All') return true
    return doc.status === activeTab
  })

  const getStatusBadge = (status: SubmittedDoc['status']) => {
    switch (status) {
      case 'Pending Verification':
        return (
          <span className="flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-400/15 dark:text-amber-300">
            <Clock className="h-3.5 w-3.5" /> Pending Verification
          </span>
        )
      case 'Returned for Correction':
        return (
          <span className="flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-800 dark:bg-red-400/15 dark:text-red-300">
            <AlertTriangle className="h-3.5 w-3.5" /> Returned for Correction
          </span>
        )
      case 'Verified':
        return (
          <span className="flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" /> Verified
          </span>
        )
      case 'Archived':
        return (
          <span className="flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800 dark:bg-blue-400/15 dark:text-blue-300">
            <Archive className="h-3.5 w-3.5" /> Archived
          </span>
        )
    }
  }

  return (
    <StaffLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Submitted Documents</h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            Track the verification lifecycle of your uploaded and scanned documents submitted to Department Admin.
          </p>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex flex-wrap gap-2 rounded-[24px] border border-slate-200/80 bg-white/70 p-2 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
          {(['All', 'Pending Verification', 'Returned for Correction', 'Verified', 'Archived'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`rounded-2xl px-4 py-2 text-sm font-semibold transition ${activeTab === tab ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Documents List */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-slate-500">Loading documents...</div>
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white/80 py-12 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
            <FileText className="h-12 w-12 text-slate-300" />
            <p className="mt-4 text-slate-500">No submitted documents found</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredDocs.map((doc) => (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-[28px] border border-slate-200/80 bg-white/70 p-5 shadow-sm transition hover:shadow-md dark:border-slate-700 dark:bg-slate-900/70"
              >
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                  <div className="flex items-start gap-4">
                    <div className="rounded-2xl bg-yellow-400/15 p-3 text-yellow-600 dark:bg-yellow-400/15 dark:text-yellow-300">
                      <FileText className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white">{doc.name}</h3>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {doc.documentType} • Submitted {doc.uploadedDate} • Scope: {doc.department}
                      </p>

                      {/* Admin Feedback for returned items */}
                      {doc.rejectionInfo && (
                        <div className="mt-3 rounded-2xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <p className="font-semibold">Admin Feedback / Correction Required:</p>
                              <p className="mt-1">{doc.rejectionInfo.reason}</p>
                              <div className="mt-2 flex items-center gap-2 text-xs text-red-700 dark:text-red-400">
                                <span className="font-medium">Rejected by:</span>
                                <span>{doc.rejectionInfo.adminName}</span>
                                <span className="text-slate-400">•</span>
                                <span className="font-medium">Time:</span>
                                <span>{doc.rejectionInfo.rejectedAt}</span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedRejection(doc)
                                setShowRejectionModal(true)
                              }}
                              className="ml-2 mt-1 rounded-xl bg-red-200 px-2 py-1 text-xs font-semibold text-red-800 hover:bg-red-300 dark:bg-red-400/20 dark:text-red-300"
                            >
                              View Details
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-3">
                    {getStatusBadge(doc.status)}
                    <div className="flex items-center gap-2">
                      {doc.status === 'Returned for Correction' && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedRejection(doc)
                            setShowRejectionModal(true)
                          }}
                          className="flex items-center gap-1.5 rounded-2xl bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-red-500"
                        >
                          <RefreshCw className="h-3.5 w-3.5" /> View Correction
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => window.open(doc.fileUrl, '_blank')}
                        className="flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <Eye className="h-3.5 w-3.5" /> View Details
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Rejection Detail Modal */}
        {showRejectionModal && selectedRejection && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-lg rounded-3xl border border-red-200 bg-white p-6 shadow-2xl dark:border-red-500/20 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-2xl bg-red-100 p-3 text-red-600 dark:bg-red-400/15 dark:text-red-300">
                    <AlertTriangle className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">Document Rejected</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{selectedRejection.name}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowRejectionModal(false)
                    setSelectedRejection(null)
                  }}
                  className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-6 space-y-4">
                {/* Rejection Reason */}
                <div className="rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-500/20 dark:bg-red-500/10">
                  <p className="mb-2 text-sm font-semibold text-red-900 dark:text-red-300">Rejection Reason:</p>
                  <p className="text-sm text-red-800 dark:text-red-200">{selectedRejection.rejectionInfo?.reason || 'No reason provided'}</p>
                </div>

                {/* Admin Information */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
                  <p className="mb-2 text-sm font-semibold text-slate-900 dark:text-white">Rejection Details:</p>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-600 dark:text-slate-400">Rejected by:</span>
                      <span className="font-medium text-slate-900 dark:text-white">{selectedRejection.rejectionInfo?.adminName || 'Unknown'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600 dark:text-slate-400">Time:</span>
                      <span className="font-medium text-slate-900 dark:text-white">{selectedRejection.rejectionInfo?.rejectedAt || 'Unknown'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600 dark:text-slate-400">Document Type:</span>
                      <span className="font-medium text-slate-900 dark:text-white">{selectedRejection.documentType}</span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      navigate('/staff/upload')
                      setShowRejectionModal(false)
                      setSelectedRejection(null)
                    }}
                    className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-500"
                  >
                    <Upload className="h-4 w-4" /> Re-upload Corrected File
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowRejectionModal(false)
                      setSelectedRejection(null)
                    }}
                    className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        <FilePreviewDrawer file={selectedFileForPreview} onClose={() => setSelectedFileForPreview(null)} />
      </motion.div>
    </StaffLayout>
  )
}
