import { useState, useCallback } from 'react'
import { FileCheck2, Loader2, ScanLine } from 'lucide-react'
import OCRUploadZone from '../../components/ocr/OCRUploadZone'
import OCRResultPanel from '../../components/ocr/OCRResultPanel'
import OCRVerificationPanel from '../../components/ocr/OCRVerificationPanel'
import { recognizeImage } from '../../lib/tesseract'
import type { OCRResult, OCRProgress } from '../../lib/tesseract'
import { classifyDocument } from '../../lib/documentClassifier'
import { createDocument, approveOCRClassification, rejectOCRClassification, updateDocumentWithOCRMetadata } from '../../firebase/documents'
import { useAuthContext } from '../../context/AuthContext'
import { supabase } from '../../supabase/config'

interface FileOCRState {
  file: File
  status: 'queued' | 'processing' | 'done' | 'error'
  progress: OCRProgress
  result: OCRResult | null
  classification: any | null
  error: string | null
  documentId?: string
}

interface UploadAndScanCenterProps {
  onUploadFiles?: (files: File[]) => void
  uploadMessage?: string
  isAdmin?: boolean
}

const SUPPORTED_OCR = ['image/png', 'image/jpeg', 'image/tiff', 'image/bmp', 'image/webp', 'application/pdf']
const SUPPORTED_DOCUMENTS = ['application/vnd.openxmlformats-officedocument.wordprocessingml.document']

export default function UploadAndScanCenter({ onUploadFiles, uploadMessage, isAdmin = false }: UploadAndScanCenterProps) {
  const { userProfile } = useAuthContext()
  const [fileStates, setFileStates] = useState<FileOCRState[]>([])

  const updateFileState = useCallback((index: number, update: Partial<FileOCRState>) => {
    setFileStates((prev) => prev.map((item, i) => i === index ? { ...item, ...update } : item))
  }, [])

  const handleFilesAdded = useCallback(async (files: File[]) => {
    if (!userProfile || !userProfile.uid) {
      console.error('User not authenticated or missing UID')
      updateFileState(0, {
        status: 'error',
        error: 'User not authenticated. Please log in and try again.',
        progress: { status: 'Failed', progress: 0 },
      })
      return
    }

    onUploadFiles?.(files)

    const newStates: FileOCRState[] = files.map((file) => ({
      file,
      status: 'queued',
      progress: { status: 'Queued', progress: 0 },
      result: null,
      classification: null,
      error: null,
    }))

    setFileStates((prev) => [...prev, ...newStates])
    const offset = fileStates.length

    for (let i = 0; i < files.length; i++) {
      const idx = offset + i
      const file = files[i]
      const isOCRSupported = SUPPORTED_OCR.includes(file.type)
      const isDocument = SUPPORTED_DOCUMENTS.includes(file.type)
      
      updateFileState(idx, { status: 'processing', progress: { status: 'Uploading...', progress: 0.1 } })
      
      try {
        console.log('Starting upload for file:', file.name, 'User:', userProfile.uid, 'Department:', userProfile.department)
        
        // Generate unique path
        const timestamp = Date.now()
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
        const storagePath = `admin-documents/${userProfile.uid}/${timestamp}_${safeName}`
        
        updateFileState(idx, { progress: { status: 'Uploading to storage...', progress: 0.3 } })
        
        // Upload to Supabase Storage
        const { error: uploadError } = await supabase.storage
          .from('documents')
          .upload(storagePath, file)
        
        if (uploadError) {
          console.error('Supabase upload error:', uploadError)
          throw uploadError
        }
        
        const { data: urlData } = supabase.storage
          .from('documents')
          .getPublicUrl(storagePath)
        
        const fileUrl = urlData.publicUrl
        console.log('File uploaded to storage:', fileUrl)
        
        updateFileState(idx, { progress: { status: 'Processing...', progress: 0.6 } })
        
        let extractedText = ''
        let ocrConfidence = 0
        let ocrProcessed = false
        let classification = null
        
        // Only process OCR for supported image types
        if (isOCRSupported) {
          try {
            updateFileState(idx, { progress: { status: 'Processing OCR...', progress: 0.7 } })
            const result = await recognizeImage(file, (progress) => {
              updateFileState(idx, { progress: { status: 'Processing OCR...', progress: 0.7 + (progress.progress * 0.2) } })
            })
            
            console.log('OCR completed for:', file.name, 'Confidence:', result.confidence)
            extractedText = result.text
            ocrConfidence = result.confidence
            ocrProcessed = true
            
            // Classify the document
            updateFileState(idx, { progress: { status: 'Classifying document...', progress: 0.9 } })
            classification = classifyDocument(result, userProfile.department)
            console.log('Document classification:', classification)
          } catch (ocrError) {
            console.error('OCR Error for file:', file.name, ocrError)
            // Continue without OCR if it fails
            extractedText = ''
            ocrConfidence = 0
            ocrProcessed = false
          }
        } else if (isDocument) {
          // For PDF/DOCX, mark as not OCR processed but still upload
          console.log('Document file (PDF/DOCX) - skipping OCR, uploading for review')
          extractedText = ''
          ocrConfidence = 0
          ocrProcessed = false
        }
        
        updateFileState(idx, { progress: { status: 'Creating document record...', progress: 0.95 } })
        
        // Determine initial status based on user role
        const initialStatus = isAdmin ? 'pending_review' : 'ocr_pending'
        
        // Create institution document record with classification results
        const documentData: any = {
          fileName: file.name,
          fileType: file.type,
          fileSize: file.size,
          fileUrl,
          storagePath,
          extractedText,
          ocrConfidence,
          metadata: {
            title: classification?.metadata?.title || file.name,
            category: classification?.metadata?.category || 'Uncategorized',
            tags: classification?.metadata?.tags || [],
            department: classification?.metadata?.department || userProfile.department || 'General',
            documentType: classification?.metadata?.documentType || file.type,
          },
          uploadedBy: userProfile.fullName || userProfile.uid,
          uploadedByUid: userProfile.uid,
          departmentId: (classification?.metadata?.department || userProfile.department)?.toLowerCase() || 'general',
          isPublic: classification?.metadata?.suggestedAccessLevel === 'public',
          sharedWith: [],
          ocrProcessed,
          // Add classification suggestions for admin verification
          classificationSuggestions: classification ? {
            accessLevel: classification.metadata.suggestedAccessLevel,
            archiveCategory: classification.metadata.suggestedArchiveCategory,
            extractedFields: classification.metadata.extractedFields,
            confidence: classification.confidence,
            reasoning: classification.reasoning,
          } : null,
          // Set tracking status based on role
          tracking: {
            status: initialStatus,
            currentStage: isAdmin ? 'admin_review' : 'ocr_verification',
            history: [{
              action: 'document_created',
              performedBy: userProfile.fullName || userProfile.uid,
              performedAt: new Date(),
              details: isAdmin ? 'Document uploaded by admin with OCR processing' : 'Document uploaded by staff pending OCR verification',
            }],
          },
        }
        
        // Only include ocrProcessedAt if OCR was actually processed
        if (ocrProcessed) {
          documentData.ocrProcessedAt = new Date().toISOString()
        }
        
        const institutionDocId = await createDocument(documentData)
        console.log('Institution document created:', institutionDocId)
        
        updateFileState(idx, { 
          status: 'done', 
          result: ocrProcessed ? { text: extractedText, confidence: ocrConfidence, words: [] } : null,
          classification,
          documentId: institutionDocId,
          progress: { status: 'Complete', progress: 1 } 
        })
      } catch (err) {
        console.error('Upload Error for file:', files[i].name, err)
        const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred'
        updateFileState(idx, {
          status: 'error',
          error: `Upload failed: ${errorMessage}`,
          progress: { status: 'Failed', progress: 0 },
        })
      }
    }
  }, [fileStates.length, onUploadFiles, updateFileState, userProfile])

  const dismissResult = (index: number) => {
    setFileStates((prev) => prev.filter((_, i) => i !== index))
  }

  const handleAcceptOCR = async (index: number) => {
    const fileState = fileStates[index]
    if (!fileState.documentId || !userProfile) return

    try {
      if (isAdmin) {
        // Admin: Direct processing - update document with OCR metadata
        await updateDocumentWithOCRMetadata(
          fileState.documentId,
          fileState.classification?.metadata,
          userProfile.uid,
          userProfile.fullName
        )
        await approveOCRClassification(
          fileState.documentId,
          userProfile.uid,
          userProfile.fullName
        )
      } else {
        // Staff: Submit for admin approval
        await approveOCRClassification(
          fileState.documentId,
          userProfile.uid,
          userProfile.fullName
        )
      }
      dismissResult(index)
    } catch (error) {
      console.error('Error accepting OCR:', error)
    }
  }

  const handleEditOCR = async (index: number, editedData: any) => {
    const fileState = fileStates[index]
    if (!fileState.documentId || !userProfile) return

    try {
      await updateDocumentWithOCRMetadata(
        fileState.documentId,
        editedData,
        userProfile.uid,
        userProfile.fullName
      )
      updateFileState(index, { classification: { ...fileState.classification, metadata: editedData } })
    } catch (error) {
      console.error('Error editing OCR:', error)
    }
  }

  const handleRejectOCR = async (index: number) => {
    const fileState = fileStates[index]
    if (!fileState.documentId || !userProfile) return

    try {
      await rejectOCRClassification(
        fileState.documentId,
        userProfile.uid,
        userProfile.fullName,
        'OCR classification rejected by user'
      )
      dismissResult(index)
    } catch (error) {
      console.error('Error rejecting OCR:', error)
    }
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-6 xl:grid-cols-1">
        {/* Upload Zone */}
        <div className="rounded-[28px] border border-yellow-500/20 bg-white/90 p-5 shadow-[0_20px_50px_rgba(15,23,42,0.08)] dark:border-slate-800 dark:bg-slate-950/95">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Upload & OCR</h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Drop image files (PNG, JPEG, TIFF) or PDFs for real Tesseract OCR processing</p>
            </div>
            <div className="rounded-full bg-yellow-400/15 p-2 text-yellow-600"><FileCheck2 className="h-4 w-4" /></div>
          </div>
          <div className="mt-4">
            <OCRUploadZone onFilesAdded={handleFilesAdded} />
          </div>
          {uploadMessage ? <p className="mt-3 text-sm font-medium text-emerald-600">{uploadMessage}</p> : null}

          {/* Processing queue */}
          {fileStates.length > 0 && (
            <div className="mt-4 space-y-3">
              {fileStates.map((item, i) => (
                <div key={i} className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-900">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      {item.status === 'processing' ? (
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-yellow-500" />
                      ) : item.status === 'done' ? (
                        <ScanLine className="h-4 w-4 shrink-0 text-emerald-500" />
                      ) : item.status === 'error' ? (
                        <span className="text-red-500 text-xs">✗</span>
                      ) : (
                        <span className="text-slate-400 text-xs">○</span>
                      )}
                      <span className="truncate text-sm font-medium text-slate-700 dark:text-slate-200">{item.file.name}</span>
                    </div>
                    <span className="shrink-0 text-xs text-slate-500 dark:text-slate-400 capitalize">
                      {item.status === 'processing' ? `${(item.progress.progress * 100).toFixed(0)}% — ${item.progress.status}` : item.status}
                    </span>
                  </div>
                  {item.status === 'processing' && (
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 transition-all duration-300"
                        style={{ width: `${item.progress.progress * 100}%` }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* OCR Results */}
      {fileStates.some((s) => s.status === 'done' || s.status === 'error') && (
        <section>
          <h3 className="mb-4 text-base font-semibold text-slate-900 dark:text-white">OCR Results</h3>
          <div className="space-y-4">
            {fileStates.map((item, i) =>
              item.status === 'done' && item.classification ? (
                <div key={i}>
                  <OCRVerificationPanel
                    classification={item.classification}
                    fileName={item.file.name}
                    isAdmin={isAdmin}
                    onAccept={() => handleAcceptOCR(i)}
                    onEdit={(editedData) => handleEditOCR(i, editedData)}
                    onReject={() => handleRejectOCR(i)}
                  />
                </div>
              ) : item.status === 'done' && item.result ? (
                <OCRResultPanel
                  key={i}
                  fileName={item.file.name}
                  result={item.result}
                  onDismiss={() => dismissResult(i)}
                />
              ) : item.status === 'error' ? (
                <div key={i} className="rounded-[24px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300">
                  ✗ OCR failed for <strong>{item.file.name}</strong>: {item.error}
                </div>
              ) : null
            )}
          </div>
        </section>
      )}
    </div>
  )
}
