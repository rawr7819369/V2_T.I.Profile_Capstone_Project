import { motion, AnimatePresence } from 'framer-motion'
import { Upload, FileText, AlertCircle, Loader2, ScanLine, X, CheckCircle, Send } from 'lucide-react'
import { useState, useCallback } from 'react'
import StaffLayout from '../../layouts/StaffLayout'
import OCRResultPanel from '../../components/ocr/OCRResultPanel'
import OCRVerificationPanel from '../../components/ocr/OCRVerificationPanel'
import { recognizeImage } from '../../lib/tesseract'
import { classifyDocument } from '../../lib/documentClassifier'
import type { OCRResult, OCRProgress } from '../../lib/tesseract'
import { createDocument, approveOCRClassification, rejectOCRClassification, updateDocumentWithOCRMetadata } from '../../firebase/documents'
import { useAuthContext } from '../../context/AuthContext'
import { useAuditLog } from '../../context/AuditLogContext'
import { supabase } from '../../supabase/config'

interface FileState {
  file: File
  status: 'queued' | 'processing' | 'done' | 'error' | 'uploaded'
  progress: OCRProgress
  result: OCRResult | null
  classification: any | null
  error: string | null
  runOcr: boolean
  uploaded: boolean
  docId?: string
}

const SUPPORTED_OCR = ['image/png', 'image/jpeg', 'image/tiff', 'image/bmp', 'image/webp', 'application/pdf']
const SUPPORTED_DOCUMENTS = ['application/vnd.openxmlformats-officedocument.wordprocessingml.document']

export default function StaffUpload() {
  const { userProfile } = useAuthContext()
  const { logAction } = useAuditLog()
  const [fileStates, setFileStates] = useState<FileState[]>([])
  const [dragging, setDragging] = useState(false)

  const updateState = useCallback((index: number, update: Partial<FileState>) => {
    setFileStates((prev) => prev.map((item, i) => i === index ? { ...item, ...update } : item))
  }, [])

  const addFiles = useCallback((files: File[]) => {
    const newStates: FileState[] = files.map((file) => ({
      file,
      status: 'queued',
      progress: { status: 'Queued', progress: 0 },
      result: null,
      classification: null,
      error: null,
      runOcr: SUPPORTED_OCR.includes(file.type) && !SUPPORTED_DOCUMENTS.includes(file.type),
      uploaded: false,
    }))
    setFileStates((prev) => [...prev, ...newStates])
  }, [])

  const startOCR = useCallback(async (index: number) => {
    const item = fileStates[index]
    if (!item || item.status === 'processing') return

    updateState(index, { status: 'processing', progress: { status: 'Starting...', progress: 0 } })
    try {
      console.log('Starting OCR for file:', item.file.name, 'Type:', item.file.type)
      const result = await recognizeImage(item.file, (progress) => updateState(index, { progress }))
      
      console.log('OCR completed for file:', item.file.name, 'Text length:', result.text.length)
      
      // Classify the document
      const classification = classifyDocument(result, userProfile?.department)
      console.log('Classification completed for file:', item.file.name, 'Category:', classification.metadata.category)
      
      updateState(index, { 
        status: 'done', 
        result, 
        classification,
        progress: { status: 'Complete', progress: 1 } 
      })
    } catch (err) {
      console.error('OCR Error for file:', item.file.name, err)
      updateState(index, {
        status: 'error',
        error: err instanceof Error ? err.message : 'OCR failed',
        progress: { status: 'Failed', progress: 0 },
      })
    }
  }, [fileStates, updateState, userProfile])

  const removeFile = (index: number) => {
    setFileStates((prev) => prev.filter((_, i) => i !== index))
  }

  const handleAcceptOCR = async (index: number) => {
    const item = fileStates[index]
    if (!item.docId || !userProfile) return

    try {
      await approveOCRClassification(
        item.docId,
        userProfile.uid,
        userProfile.fullName
      )
      updateState(index, { classification: null })
    } catch (error) {
      console.error('Error accepting OCR:', error)
    }
  }

  const handleEditOCR = async (index: number, editedData: any) => {
    const item = fileStates[index]
    if (!item.docId || !userProfile) return

    try {
      await updateDocumentWithOCRMetadata(
        item.docId,
        editedData,
        userProfile.uid,
        userProfile.fullName
      )
      updateState(index, { classification: { ...item.classification, metadata: editedData } })
    } catch (error) {
      console.error('Error editing OCR:', error)
    }
  }

  const handleRejectOCR = async (index: number) => {
    const item = fileStates[index]
    if (!item.docId || !userProfile) return

    try {
      await rejectOCRClassification(
        item.docId,
        userProfile.uid,
        userProfile.fullName,
        'OCR classification rejected by staff'
      )
      updateState(index, { classification: null })
    } catch (error) {
      console.error('Error rejecting OCR:', error)
    }
  }

  const uploadToAdmin = async (index: number) => {
    const item = fileStates[index]
    if (!item || !userProfile) return

    console.log('Starting upload to admin for file:', item.file.name, 'Status:', item.status, 'Has OCR result:', !!item.result, 'Has classification:', !!item.classification)

    updateState(index, { status: 'processing', progress: { status: 'Uploading...', progress: 0.3 } })

    try {
      // Generate unique staff-documents path
      const timestamp = Date.now()
      const safeName = item.file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
      const storagePath = `staff-documents/${userProfile.uid}/${timestamp}_${safeName}`

      console.log('Uploading to Supabase staff-documents path:', storagePath)
      updateState(index, { progress: { status: 'Uploading to storage...', progress: 0.5 } })

      // Upload to Supabase Storage under staff-documents/
      const { error: uploadError } = await supabase.storage
        .from('documents')
        .upload(storagePath, item.file)

      if (uploadError) {
        console.error('Supabase upload error:', uploadError)
        throw uploadError
      }

      const { data: urlData } = supabase.storage
        .from('documents')
        .getPublicUrl(storagePath)

      const staffFileUrl = urlData.publicUrl
      console.log('Staff file URL:', staffFileUrl)

      updateState(index, { progress: { status: 'Creating document record...', progress: 0.8 } })

      // Create Firestore document record with classification results
      const documentData: any = {
        fileName: item.file.name,
        fileType: item.file.type,
        fileSize: item.file.size,
        fileUrl: staffFileUrl,      // primary URL (staff copy)
        staffFileUrl,               // explicit staff copy field
        storagePath,
        extractedText: item.result?.text || '',
        ocrConfidence: item.result?.confidence || 0,
        metadata: {
          title: item.classification?.metadata?.title || item.file.name,
          category: item.classification?.metadata?.category || 'Uncategorized',
          tags: item.classification?.metadata?.tags || [],
          department: item.classification?.metadata?.department || userProfile.department || 'General',
          documentType: item.classification?.metadata?.documentType || item.file.type,
        },
        uploadedBy: userProfile.fullName || userProfile.uid,
        uploadedByUid: userProfile.uid,
        departmentId: (item.classification?.metadata?.department || userProfile.department)?.toLowerCase() || 'general',
        isPublic: item.classification?.metadata?.suggestedAccessLevel === 'public',
        sharedWith: [],
        ocrProcessed: !!item.result,
        // Add classification suggestions for admin verification
        classificationSuggestions: item.classification ? {
          accessLevel: item.classification.metadata.suggestedAccessLevel,
          archiveCategory: item.classification.metadata.suggestedArchiveCategory,
          extractedFields: item.classification.metadata.extractedFields,
          confidence: item.classification.confidence,
          reasoning: item.classification.reasoning,
        } : null,
        // Set tracking status for staff upload (requires OCR approval)
        tracking: {
          status: 'ocr_pending',
          currentStage: 'ocr_verification',
          history: [{
            action: 'document_created',
            performedBy: userProfile.fullName || userProfile.uid,
            performedAt: new Date(),
            details: 'Document uploaded by staff pending OCR verification',
          }],
        },
      }
      
      // Only include ocrProcessedAt if OCR was actually processed
      if (item.result) {
        documentData.ocrProcessedAt = new Date().toISOString()
      }
      
      const institutionDocId = await createDocument(documentData)
      console.log('Document created with ID:', institutionDocId)

      // Log the upload action
      await logAction(
        'Document Uploaded',
        `Uploaded document "${item.file.name}" (${(item.file.size / 1024).toFixed(2)} KB)`,
        'document',
        { documentId: institutionDocId, documentName: item.file.name }
      )

      updateState(index, {
        status: 'uploaded',
        uploaded: true,
        docId: institutionDocId,
        classification: item.classification,
        progress: { status: 'Submitted to Admin', progress: 1 },
      })
    } catch (error) {
      console.error('Upload error:', error)
      
      // Log the error
      await logAction(
        'Document Upload Failed',
        `Failed to upload "${item.file.name}": ${error instanceof Error ? error.message : 'Unknown error'}`,
        'document'
      )

      updateState(index, {
        status: 'error',
        error: error instanceof Error ? error.message : 'Upload failed',
        progress: { status: 'Failed', progress: 0 },
      })
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const files = Array.from(e.dataTransfer.files)
    addFiles(files)
  }

  const completedCount = fileStates.filter((s) => s.status === 'done').length
  const processingCount = fileStates.filter((s) => s.status === 'processing').length

  return (
    <StaffLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Upload & OCR</h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            Upload image files (PNG, JPEG, TIFF, PDF) for OCR text extraction, or upload DOCX files for admin review.
          </p>
        </div>

        {/* Drop Zone */}
        <div
          onDrop={handleDrop}
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          className={`rounded-[28px] border-2 border-dashed p-12 text-center transition-all ${
            dragging
              ? 'border-yellow-400 bg-yellow-50 dark:border-yellow-400/50 dark:bg-yellow-400/10'
              : 'border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-900'
          }`}
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-yellow-400/15 text-yellow-600 dark:text-yellow-300">
            <Upload className="h-8 w-8" />
          </div>
          <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
            {dragging ? 'Drop files to upload' : 'Drag and drop files here'}
          </h3>
          <p className="mt-2 text-slate-600 dark:text-slate-300">or click to browse from your computer</p>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            📄 PDF, PNG, JPEG, TIFF — for OCR text extraction &nbsp;|&nbsp; 📝 DOCX — for document upload
          </p>
          <button
            type="button"
            className="mt-6 rounded-full bg-yellow-400 px-6 py-2 text-sm font-semibold text-slate-900 transition hover:bg-yellow-500"
            onClick={() => document.getElementById('staff-file-input')?.click()}
          >
            Browse Files
          </button>
          <input
            id="staff-file-input"
            type="file"
            className="hidden"
            multiple
            accept=".pdf,.docx,.xlsx,.png,.jpg,.jpeg,.tiff,.tif,.bmp,.webp"
            onChange={(e) => e.target.files && addFiles(Array.from(e.target.files))}
          />
        </div>

        {/* File queue */}
        <AnimatePresence>
          {fileStates.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-[28px] border border-slate-200/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">File Queue</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {fileStates.length} file{fileStates.length !== 1 ? 's' : ''} · {completedCount} OCR complete{processingCount > 0 ? ` · ${processingCount} processing` : ''}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {fileStates.map((item, index) => (
                  <div key={index} className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800">
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-blue-50 p-2 text-blue-600 shrink-0 dark:bg-blue-400/15 dark:text-blue-300">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{item.file.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {(item.file.size / 1024).toFixed(1)} KB
                          {item.status === 'processing' && ` · ${(item.progress.progress * 100).toFixed(0)}% — ${item.progress.status}`}
                          {item.status === 'done' && ' · OCR complete'}
                          {item.status === 'error' && ` · Error: ${item.error}`}
                        </p>
                        {item.status === 'processing' && (
                          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-600">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 transition-all duration-300"
                              style={{ width: `${item.progress.progress * 100}%` }}
                            />
                          </div>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {item.status === 'queued' && item.runOcr && (
                          <button
                            type="button"
                            onClick={() => startOCR(index)}
                            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-3 py-1.5 text-xs font-semibold text-slate-900 transition hover:-translate-y-0.5"
                          >
                            <ScanLine className="h-3.5 w-3.5" /> Run OCR
                          </button>
                        )}
                        {item.status === 'processing' && (
                          <Loader2 className="h-4 w-4 animate-spin text-yellow-500" />
                        )}
                        {item.status === 'done' && !item.uploaded && (
                          <button
                            type="button"
                            onClick={() => uploadToAdmin(index)}
                            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-green-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:-translate-y-0.5"
                          >
                            <Send className="h-3.5 w-3.5" /> Submit to Admin
                          </button>
                        )}
                        {item.status === 'done' && item.uploaded && (
                          <span className="rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-700 flex items-center gap-1">
                            <CheckCircle className="h-3 w-3" /> Submitted
                          </span>
                        )}
                        {item.status === 'uploaded' && (
                          <span className="rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-700 flex items-center gap-1">
                            <CheckCircle className="h-3 w-3" /> Uploaded
                          </span>
                        )}
                        {item.status === 'error' && (
                          <button
                            type="button"
                            onClick={() => uploadToAdmin(index)}
                            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:-translate-y-0.5"
                          >
                            <Send className="h-3.5 w-3.5" /> Submit Anyway
                          </button>
                        )}
                        {!item.runOcr && item.status === 'queued' && (
                          <button
                            type="button"
                            onClick={() => uploadToAdmin(index)}
                            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-green-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:-translate-y-0.5"
                          >
                            <Send className="h-3.5 w-3.5" /> Submit to Admin
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeFile(index)}
                          className="rounded-full p-1 text-slate-400 transition hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* OCR Results */}
        <AnimatePresence>
          {fileStates.some((s) => s.status === 'done' || s.status === 'uploaded') && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">OCR Results</h3>
              {fileStates.map((item, i) =>
                item.status === 'done' && item.classification ? (
                  <OCRVerificationPanel
                    key={i}
                    classification={item.classification}
                    fileName={item.file.name}
                    isAdmin={false}
                    onAccept={() => handleAcceptOCR(i)}
                    onEdit={(editedData) => handleEditOCR(i, editedData)}
                    onReject={() => handleRejectOCR(i)}
                  />
                ) : item.status === 'done' && item.result ? (
                  <OCRResultPanel
                    key={i}
                    fileName={item.file.name}
                    result={item.result}
                    onDismiss={() => removeFile(i)}
                  />
                ) : null
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Notice */}
        <div className="rounded-[28px] border border-amber-200 bg-amber-50 p-5 dark:border-amber-400/20 dark:bg-amber-400/10">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 text-amber-600 dark:text-amber-300" />
            <div>
              <h4 className="font-semibold text-slate-900 dark:text-white">About OCR & Document Upload</h4>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                <strong>Image files</strong> (PNG, JPEG, TIFF) and <strong>PDF files</strong> can be OCR-processed immediately using Tesseract.js — extracted text, confidence scores, and document metadata are shown inline.
                <br />
                <strong>DOCX files</strong> are queued as <em>Pending Verification</em> until reviewed and approved by the assigned Admin.
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </StaffLayout>
  )
}
