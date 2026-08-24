import { motion } from 'framer-motion'
import { CheckCircle2, AlertCircle, Edit3, Send, Sparkles, FileText } from 'lucide-react'
import { useState, useEffect } from 'react'
import StaffLayout from '../../layouts/StaffLayout'
import { subscribeToUserDocuments, updateDocumentMetadata } from '../../firebase/documents'
import { useAuthContext } from '../../context/AuthContext'
import type { InstitutionDocument } from '../../firebase/documents'

interface OCRMetadata {
  title: string
  sender: string
  sourceOffice: string
  documentType: string
  dateIssued: string
  referenceNumber: string
  keywords: string
  extractedText: string
}

export default function StaffOCRReview() {
  const { userProfile } = useAuthContext()
  const [documents, setDocuments] = useState<InstitutionDocument[]>([])
  const [selectedDoc, setSelectedDoc] = useState<InstitutionDocument | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitted, setSubmitted] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [metadata, setMetadata] = useState<OCRMetadata>({
    title: '',
    sender: '',
    sourceOffice: '',
    documentType: '',
    dateIssued: '',
    referenceNumber: '',
    keywords: '',
    extractedText: '',
  })

  useEffect(() => {
    if (!userProfile) return

    setLoading(true)
    const unsubscribe = subscribeToUserDocuments(
      userProfile.uid,
      (docs) => {
        // Filter to only show OCR processed documents
        const ocrDocs = docs.filter((doc) => doc.ocrProcessed)
        setDocuments(ocrDocs)
        if (ocrDocs.length > 0 && !selectedDoc) {
          setSelectedDoc(ocrDocs[0])
          setMetadataFromDoc(ocrDocs[0])
        }
        setLoading(false)
      },
      userProfile.department?.toLowerCase()
    )

    return () => unsubscribe()
  }, [userProfile?.uid])

  const setMetadataFromDoc = (doc: InstitutionDocument) => {
    setMetadata({
      title: doc.metadata.title,
      sender: doc.metadata.author || '',
      sourceOffice: doc.metadata.sourceOffice || doc.departmentId,
      documentType: doc.metadata.documentType,
      dateIssued: doc.metadata.dateIssued || new Date(doc.uploadedAt.toMillis()).toISOString().split('T')[0],
      referenceNumber: doc.metadata.referenceNumber || '',
      keywords: doc.metadata.tags.join(', '),
      extractedText: doc.extractedText || '',
    })
  }

  const handleDocumentSelect = (doc: InstitutionDocument) => {
    setSelectedDoc(doc)
    setMetadataFromDoc(doc)
    setIsEditing(false)
    setSubmitted(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedDoc) return

    try {
      await updateDocumentMetadata(
        selectedDoc.id,
        {
          title: metadata.title,
          author: metadata.sender,
          sourceOffice: metadata.sourceOffice,
          documentType: metadata.documentType,
          dateIssued: metadata.dateIssued,
          referenceNumber: metadata.referenceNumber,
          tags: metadata.keywords.split(',').map((tag) => tag.trim()),
        },
        userProfile.uid
      )
      setSubmitted(true)
      setTimeout(() => {
        setSubmitted(false)
      }, 4000)
    } catch (error) {
      console.error('Error updating metadata:', error)
    }
  }

  return (
    <StaffLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">OCR Metadata Review</h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            Review OCR-extracted text and detected metadata. Verify accuracy and make corrections before submitting for Admin Verification.
          </p>
        </div>

        {submitted && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="rounded-[24px] border border-emerald-200 bg-emerald-50 p-4 text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <div>
                <p className="font-semibold">Metadata verified and submitted!</p>
                <p className="text-xs text-emerald-700 dark:text-emerald-400">Document has been queued for Department Admin verification.</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Document Selection */}
        <div className="rounded-[28px] border border-slate-200/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Select OCR-Processed Document</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {loading ? (
              <div className="text-slate-500">Loading...</div>
            ) : documents.length === 0 ? (
              <div className="text-slate-500">No OCR-processed documents found</div>
            ) : (
              documents.map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => handleDocumentSelect(doc)}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                    selectedDoc?.id === doc.id
                      ? 'bg-yellow-400 text-slate-950'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {doc.metadata.title}
                </button>
              ))
            )}
          </div>
        </div>

        {selectedDoc ? (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left: OCR Extracted Text Preview */}
            <div className="lg:col-span-6 space-y-4">
              <div className="rounded-[28px] border border-slate-200/80 bg-slate-950 p-5 text-slate-100 shadow-sm dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-yellow-400" />
                    <h3 className="text-lg font-semibold">Extracted Raw Text</h3>
                  </div>
                  <span className="rounded-full bg-yellow-400/20 px-3 py-1 text-xs font-semibold text-yellow-300">
                    {Math.round(selectedDoc.ocrConfidence)}% OCR Accuracy
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-400">OCR engine scanned document content</p>

                <div className="mt-4 max-h-[500px] overflow-y-auto rounded-2xl border border-white/10 bg-black/40 p-4 font-mono text-xs leading-relaxed text-slate-300">
                  <pre className="whitespace-pre-wrap">{metadata.extractedText}</pre>
                </div>
              </div>
            </div>

          {/* Right: Metadata Form for Staff Review & Correction */}
          <div className="lg:col-span-6 space-y-4">
            <form onSubmit={handleSubmit} className="rounded-[28px] border border-slate-200/80 bg-white/70 p-6 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
              <div className="flex items-center justify-between border-b border-slate-200/80 pb-4 dark:border-slate-700">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Detected Metadata</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Staff review and verification form</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditing(!isEditing)}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  {isEditing ? 'Done Editing' : 'Edit Fields'}
                </button>
              </div>

              <div className="mt-5 space-y-4 text-sm">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Document Title</label>
                  <input
                    type="text"
                    disabled={!isEditing}
                    value={metadata.title}
                    onChange={(e) => setMetadata({ ...metadata, title: e.target.value })}
                    className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-slate-900 focus:border-yellow-400 focus:outline-none disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:disabled:bg-slate-800/50"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Document Type</label>
                    <select
                      disabled={!isEditing}
                      value={metadata.documentType}
                      onChange={(e) => setMetadata({ ...metadata, documentType: e.target.value })}
                      className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-slate-900 focus:border-yellow-400 focus:outline-none disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:disabled:bg-slate-800/50"
                    >
                      <option>Institutional Memorandum</option>
                      <option>Policy & Guidelines</option>
                      <option>Financial Report</option>
                      <option>Curriculum Guide</option>
                      <option>Official Minutes</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Reference Number</label>
                    <input
                      type="text"
                      disabled={!isEditing}
                      value={metadata.referenceNumber}
                      onChange={(e) => setMetadata({ ...metadata, referenceNumber: e.target.value })}
                      className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-slate-900 focus:border-yellow-400 focus:outline-none disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:disabled:bg-slate-800/50"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Sender / Author</label>
                    <input
                      type="text"
                      disabled={!isEditing}
                      value={metadata.sender}
                      onChange={(e) => setMetadata({ ...metadata, sender: e.target.value })}
                      className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-slate-900 focus:border-yellow-400 focus:outline-none disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:disabled:bg-slate-800/50"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Source Office / Department</label>
                    <input
                      type="text"
                      disabled={!isEditing}
                      value={metadata.sourceOffice}
                      onChange={(e) => setMetadata({ ...metadata, sourceOffice: e.target.value })}
                      className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-slate-900 focus:border-yellow-400 focus:outline-none disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:disabled:bg-slate-800/50"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Date Issued</label>
                    <input
                      type="date"
                      disabled={!isEditing}
                      value={metadata.dateIssued}
                      onChange={(e) => setMetadata({ ...metadata, dateIssued: e.target.value })}
                      className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-slate-900 focus:border-yellow-400 focus:outline-none disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:disabled:bg-slate-800/50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Target Archive Status</label>
                    <div className="mt-1.5 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-300">
                      Pending Verification
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Keywords & Tags</label>
                  <input
                    type="text"
                    disabled={!isEditing}
                    value={metadata.keywords}
                    onChange={(e) => setMetadata({ ...metadata, keywords: e.target.value })}
                    className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-slate-900 focus:border-yellow-400 focus:outline-none disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:disabled:bg-slate-800/50"
                  />
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-slate-200/80 pt-4 dark:border-slate-700">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <AlertCircle className="h-4 w-4 text-amber-500" />
                  Will be submitted for Admin approval
                </div>
                <button
                  type="submit"
                  className="flex items-center gap-2 rounded-full bg-yellow-400 px-6 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-yellow-300"
                >
                  <Send className="h-4 w-4" />
                  Submit Metadata
                </button>
              </div>
            </form>
          </div>
        </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white/80 py-12 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
            <FileText className="h-12 w-12 text-slate-300" />
            <p className="mt-4 text-slate-500">Select a document to review its OCR metadata</p>
          </div>
        )}
      </motion.div>
    </StaffLayout>
  )
}
