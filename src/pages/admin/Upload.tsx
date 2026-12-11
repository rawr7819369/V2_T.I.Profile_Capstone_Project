
import { motion, AnimatePresence } from 'framer-motion'
import {
  Upload,
  FileText,
  AlertCircle,
  Loader2,
  ScanLine,
  X,
  CheckCircle,
  Send,
  ShieldAlert,
} from 'lucide-react'
import {
  useCallback,
  useRef,
  useState,
  type DragEvent,
} from 'react'

import AdminLayout from '../../layouts/AdminLayout'
import OCRResultPanel from '../../components/ocr/OCRResultPanel'
import OCRVerificationPanel from '../../components/ocr/OCRVerificationPanel'

import { recognizeImage } from '../../lib/tesseract'
import { classifyDocument } from '../../lib/documentClassifier'
import type { ClassificationResult } from '../../lib/documentClassifier'
import type { OCRResult, OCRProgress } from '../../lib/tesseract'

import {
  createDocument,
} from '../../supabase/documents'
import { supabase, STORAGE_BUCKET } from '../../supabase/config'
import {
  checkForDuplicateDocument,
  getDuplicateConstraintWarning,
  getDuplicateWarning,
  isDuplicateConstraintError,
} from '../../services/duplicateDocuments'

import { useAuthContext } from '../../context/AuthContext'
import { useAuditLog } from '../../context/AuditLogContext'

import { normalizeDepartmentId } from '../../utils/department'
import { getDisplayName, sanitizeStorageName } from '../../utils/fileNames'

type AccessLevel = 'department' | 'public'

interface FileState {
  file: File
  status: 'queued' | 'processing' | 'done' | 'error' | 'uploaded'
  progress: OCRProgress
  result: OCRResult | null
  classification: ClassificationResult | null
  error: string | null
  runOcr: boolean
  uploaded: boolean
  confirmed: boolean
  docId?: string
  storagePath?: string
  fileHash?: string
}

const SUPPORTED_FILE_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
]

const SUPPORTED_FILE_EXTENSIONS = [
  '.pdf',
  '.png',
  '.jpg',
  '.jpeg',
]

function normalizeAccessLevel(value: unknown): AccessLevel {
  if (typeof value !== 'string') {
    return 'department'
  }

  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')

  if (
    [
      'public',
      'general institution',
      'general department',
      'general departments',
      'institution wide',
      'all departments',
    ].includes(normalized)
  ) {
    return 'public'
  }

  return 'department'
}

function isSupportedFile(file: File): boolean {
  const extension = file.name
    .toLowerCase()
    .substring(file.name.lastIndexOf('.'))

  return (
    SUPPORTED_FILE_TYPES.includes(file.type) ||
    SUPPORTED_FILE_EXTENSIONS.includes(extension)
  )
}

export default function AdminUpload() {
  const { userProfile } = useAuthContext()
  const { logAction } = useAuditLog()

  const [fileStates, setFileStates] = useState<FileState[]>([])
  const [dragging, setDragging] = useState(false)

  // Prevent rapid repeated submissions of the same queue item.
  const inFlightUploads = useRef(new Set<string>())
  const ocrControllers = useRef(
    new Map<File, AbortController>(),
  )

  // Synchronous queue reference prevents duplicate detection from
  // relying only on a potentially stale React state snapshot.
  const fileStatesRef = useRef<FileState[]>([])

  const commitFileStates = useCallback(
    (next: FileState[] | ((previous: FileState[]) => FileState[])) => {
      const resolved =
        typeof next === 'function'
          ? next(fileStatesRef.current)
          : next

      fileStatesRef.current = resolved
      setFileStates(resolved)
    },
    [],
  )

  const updateState = useCallback(
    (index: number, update: Partial<FileState>) => {
      commitFileStates((previous) =>
        previous.map((item, itemIndex) =>
          itemIndex === index
            ? { ...item, ...update }
            : item,
        ),
      )
    },
    [commitFileStates],
  )

  /**
   * Add supported files to the queue.
   * Identical files may appear in the queue, but cannot be submitted
   * more than once.
   */
  const addFiles = useCallback(
    (files: File[]) => {
      const validFiles: File[] = []
      const rejectedFiles: string[] = []

      for (const file of files) {
        if (isSupportedFile(file)) {
          validFiles.push(file)
        } else {
          rejectedFiles.push(file.name)
        }
      }

      if (rejectedFiles.length > 0) {
        alert(
          [
            'Unsupported file type.',
            '',
            'Only PDF, JPG, JPEG, and PNG files are allowed.',
            '',
            'Rejected files:',
            ...rejectedFiles,
          ].join('\n'),
        )
      }

      if (validFiles.length === 0) {
        return
      }

      const newStates: FileState[] = validFiles.map((file) => ({
        file,
        status: 'queued',
        progress: {
          status: 'Queued',
          progress: 0,
        },
        result: null,
        classification: null,
        error: null,
        runOcr: true,
        uploaded: false,
        confirmed: false,
      }))

      commitFileStates((previous) => [...previous, ...newStates])
    },
    [commitFileStates],
  )

  /**
   * Run OCR and classify the selected document.
   */
  const startOCR = useCallback(
    async (index: number) => {
      const item = fileStatesRef.current[index]

      if (
        !item ||
        item.status === 'processing' ||
        (item.status === 'done' && !item.result?.cancelled) ||
        item.status === 'uploaded' ||
        inFlightUploads.current.has(String(index))
      ) {
        return
      }

      if (!isSupportedFile(item.file)) {
        updateState(index, {
          status: 'error',
          error: 'Only PDF, JPG, JPEG, and PNG files can be scanned.',
          progress: {
            status: 'Unsupported file type',
            progress: 0,
          },
        })
        return
      }

      updateState(index, {
        status: 'processing',
        error: null,
        confirmed: false,
        result: null,
        classification: null,
        progress: {
          status: 'Starting OCR...',
          progress: 0,
        },
      })

      const controller = new AbortController()
      ocrControllers.current.set(item.file, controller)

      try {
        const result = await recognizeImage(
          item.file,
          (progress) => {
            updateState(index, { progress })
          },
          { signal: controller.signal },
        )

        const adminDepartment = userProfile?.department?.trim()

        if (!adminDepartment) {
          throw new Error(
            'Your Admin account has no department assigned. Please configure your department.',
          )
        }

        const initialClassification = classifyDocument(
          result,
          adminDepartment,
        )

        const classification: ClassificationResult = {
          ...initialClassification,
          metadata: {
            ...initialClassification.metadata,

            // Always use the logged-in staff member's department.
            department: adminDepartment,
            category: adminDepartment,

            suggestedAccessLevel: normalizeAccessLevel(
              initialClassification.metadata.suggestedAccessLevel,
            ),
          },
        }

        updateState(index, {
          status: 'done',
          result,
          classification,
          confirmed: false,
          uploaded: false,
          error: null,
          progress: {
            status: result.cancelled
              ? `OCR stopped after ${result.pagesProcessed ?? 0}/${result.totalPages ?? 0} pages`
              : result.failedPages?.length
                ? `OCR complete with ${result.failedPages.length} page(s) needing review`
                : 'OCR Complete',
            progress:
              result.cancelled && result.totalPages
                ? (result.pagesProcessed ?? 0) / result.totalPages
                : 1,
          },
        })
      } catch (error) {
        console.error('[AdminUpload] OCR failed:', error)
        const cancelled =
          error instanceof Error &&
          error.name === 'AbortError'

        updateState(index, {
          status: 'error',
          error: cancelled
            ? 'OCR was cancelled. Run OCR again to retry.'
            : error instanceof Error
              ? error.message
              : 'OCR failed',
          progress: {
            status: cancelled ? 'OCR Cancelled' : 'OCR Failed',
            progress: 0,
          },
          confirmed: false,
        })
      } finally {
        ocrControllers.current.delete(item.file)
      }
    },
    [updateState, userProfile],
  )

  const cancelOCR = useCallback((file: File) => {
    ocrControllers.current.get(file)?.abort()
  }, [])

  const removeFile = useCallback(
    (index: number) => {
      if (inFlightUploads.current.has(String(index))) {
        return
      }

      commitFileStates((previous) =>
        previous.filter((_, itemIndex) => itemIndex !== index),
      )
    },
    [commitFileStates],
  )

  /**
   * Confirm the reviewed OCR information.
   */
  const handleAcceptOCR = useCallback(
    (index: number) => {
      const item = fileStatesRef.current[index]

      if (!item || !item.classification) {
        return
      }

      updateState(index, {
        confirmed: true,
        error: null,
      })
    },
    [updateState],
  )

  /**
   * Save edited OCR information locally.
   */
  const handleEditOCR = useCallback(
    (
      index: number,
      editedData: Partial<ClassificationResult['metadata']>,
    ) => {
      const item = fileStatesRef.current[index]

      if (!item || !item.classification) {
        return
      }

      const existingClassification = item.classification
      const existingMetadata = existingClassification.metadata

      const mergedMetadata = {
        ...existingMetadata,
        ...editedData,

        title:
          editedData.title ??
          existingMetadata.title ??
          item.file.name,

        category:
          editedData.category ??
          existingMetadata.category ??
          'General Document',

        department:
          editedData.department ??
          existingMetadata.department ??
          userProfile?.department ??
          'General',

        documentType:
          editedData.documentType ??
          existingMetadata.documentType ??
          'General Document',

        extractedFields: {
          ...(existingMetadata.extractedFields ?? {}),
          ...(editedData.extractedFields ?? {}),
        },

        suggestedAccessLevel: normalizeAccessLevel(
          editedData.suggestedAccessLevel ??
            existingMetadata.suggestedAccessLevel,
        ),
      }

      const nextClassification: ClassificationResult = {
        ...existingClassification,
        metadata: mergedMetadata,
      }

      updateState(index, {
        classification: nextClassification,
        confirmed: false,
        error: null,
      })
    },
    [updateState, userProfile],
  )

  /**
   * Check for duplicates before uploading to Storage.
   * The unique database index is the final protection against races.
   */
  const saveVerifiedDocument = async (index: number) => {
    const item = fileStatesRef.current[index]
    const lockKey = String(index)

    if (inFlightUploads.current.has(lockKey)) {
      return
    }

    if (!item || !userProfile) {
      alert('Please sign in before uploading a document.')
      return
    }

    if (!item.confirmed || !item.classification) {
      alert(
        'Please review and confirm the OCR result before saving the document.',
      )
      return
    }

    if (!isSupportedFile(item.file)) {
      updateState(index, {
        status: 'error',
        error: 'Only PDF, JPG, JPEG, and PNG files are allowed.',
      })
      return
    }

    if (item.uploaded) {
      return
    }

    inFlightUploads.current.add(lockKey)

    updateState(index, {
      status: 'processing',
      error: null,
      progress: {
        status: 'Checking for duplicate files...',
        progress: 0.05,
      },
    })

    let storagePath: string | null = null
    let documentCreated = false
    let computedHash = item.fileHash ?? ''

    try {
      // STEP 1: Verify the Supabase session.
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser()

      if (authError) {
        throw authError
      }

      if (!user) {
        throw new Error(
          'Your Supabase session has expired. Please sign in again.',
        )
      }

      // STEP 2: Calculate the file fingerprint.
      const queueSnapshot = fileStatesRef.current
      const candidates = queueSnapshot.flatMap((otherItem, otherIndex) =>
        otherIndex !== index && (otherIndex < index || otherItem.uploaded)
          ? [{
              file: otherItem.file,
              fileHash: otherItem.fileHash,
              fileName: otherItem.file.name,
              metadata: otherItem.classification?.metadata,
            }]
          : [],
      )
      const department =
        userProfile.department ||
        item.classification.metadata.department ||
        'General'
      const duplicateCheck = await checkForDuplicateDocument({
        file: item.file,
        department,
        metadata: item.classification.metadata,
        candidates,
      })
      computedHash = duplicateCheck.fileHash
      updateState(index, {
        fileHash: computedHash,
        progress: {
          status: 'Checking for duplicate files...',
          progress: 0.1,
        },
      })

      if (duplicateCheck.duplicate) {
        updateState(index, {
          status: 'error',
          confirmed: false,
          fileHash: computedHash,
          error: getDuplicateWarning(duplicateCheck.duplicate),
          progress: {
            status: 'Duplicate blocked',
            progress: 0,
          },
        })
        return
      }

      // STEP 5: Prepare the Storage path only after duplicate checks pass.
      const timestamp = Date.now()
      const safeName = sanitizeStorageName(item.file.name)

      storagePath =
        `admin-documents/${user.id}/${timestamp}_${safeName}`

      updateState(index, {
        progress: {
          status: 'Uploading file to Supabase Storage...',
          progress: 0.25,
        },
      })

      // STEP 6: Upload the physical file.
      const { error: uploadError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(storagePath, item.file, {
          cacheControl: '3600',
          contentType:
            item.file.type || 'application/octet-stream',
          upsert: false,
        })

      if (uploadError) {
        throw uploadError
      }

      updateState(index, {
        progress: {
          status: 'File stored. Creating document record...',
          progress: 0.65,
        },
      })

      // STEP 7: Store the permanent Storage path, not an expiring signed URL.
      // Authorized viewers must download the file using storagePath.
      // Keep legacy URL fields as empty strings for compatibility with
      // the existing createDocument input structure.
      const fileUrl = ''

      // STEP 8: Preserve Admin-confirmed metadata.
      const correctedMetadata = item.classification.metadata

      const extractedFields = {
        ...(correctedMetadata.extractedFields ?? {}),
      }

      const suggestedAccessLevel: AccessLevel =
        normalizeAccessLevel(
          correctedMetadata.suggestedAccessLevel,
        )

      const departmentId = normalizeDepartmentId(department)

      const ocrConfidence =
        typeof item.result?.confidence === 'number'
          ? item.result.confidence
          : 0

      const classificationConfidence =
        typeof item.classification.confidence === 'number'
          ? item.classification.confidence
          : 0

      const uploadedBy = userProfile.fullName || user.id
      const submittedAt = new Date().toISOString()

      // STEP 9: Build the document record with its SHA-256 fingerprint.
      const documentData = {
        fileName: item.file.name,
        fileType: item.file.type || 'application/octet-stream',
        fileSize: item.file.size,
        fileUrl,
        staffFileUrl: fileUrl,
        storagePath,
        fileHash: computedHash,

        extractedText: item.result?.text || '',
        ocrConfidence,
        status: 'Verified',

        metadata: {
          title:
            typeof extractedFields.subject === 'string' &&
            extractedFields.subject.trim()
              ? extractedFields.subject
              : correctedMetadata.title || item.file.name,

          category: correctedMetadata.category || 'Uncategorized',
          tags: correctedMetadata.tags || [],
          department,

          documentType:
            correctedMetadata.documentType ||
            item.file.type ||
            'General Document',

          suggestedAccessLevel,
          accessLevel: suggestedAccessLevel,
          access_level: suggestedAccessLevel,

          extractedFields: {
            ...extractedFields,
          },
        },

        uploadedBy,
        uploadedByUid: user.id,
        departmentId,
        isPublic: suggestedAccessLevel === 'public',
        sharedWith: [],
        ocrProcessed: Boolean(item.result),

        classificationSuggestions: {
          accessLevel: suggestedAccessLevel,
          suggestedAccessLevel,
          extractedFields: {
            ...extractedFields,
          },
          confidence: classificationConfidence,
          reasoning: item.classification.reasoning,
        },

        tracking: {
          status: 'Verified',
          currentStage: 'verified',
          history: [
            {
              action: 'document_created',
              performedBy: uploadedBy,
              performedAt: submittedAt,
              details:
                'Document uploaded, reviewed, and verified directly by Admin.',
            },
          ],
        },

        ocrProcessedAt: item.result ? submittedAt : undefined,
      }

      // STEP 10: Create the database record.
      // A unique file_hash index must exist in Supabase for race safety.
      const institutionDocId = await createDocument(documentData)

      documentCreated = true

      // STEP 11: Audit log.
      try {
        await logAction(
          'Document Uploaded and Verified',
          `Uploaded and verified document "${item.file.name}" (${(
            item.file.size / 1024
          ).toFixed(2)} KB)`,
          'document',
          {
            documentId: institutionDocId,
            documentName: item.file.name,
          },
        )
      } catch (auditError) {
        console.error(
          '[AdminUpload] Audit log failed:',
          auditError,
        )
      }

      // STEP 12: Mark as submitted.
      updateState(index, {
        status: 'uploaded',
        uploaded: true,
        confirmed: true,
        fileHash: computedHash,
        docId: institutionDocId,
        storagePath,
        progress: {
          status: 'Verified and saved',
          progress: 1,
        },
      })
    } catch (error) {
      console.error('[AdminUpload] Upload failed:', error)

      const duplicateError = isDuplicateConstraintError(error)
      const errorMessage = duplicateError
        ? getDuplicateConstraintWarning()
        : error instanceof Error
          ? error.message
          : 'Upload failed.'

      // Remove an orphaned Storage file when no record was created.
      if (storagePath && !documentCreated) {
        try {
          const { error: cleanupError } = await supabase.storage
            .from(STORAGE_BUCKET)
            .remove([storagePath])

          if (cleanupError) {
            console.error(
              '[AdminUpload] Failed to remove orphaned storage file:',
              cleanupError,
            )
          }
        } catch (cleanupError) {
          console.error(
            '[AdminUpload] Storage cleanup failed:',
            cleanupError,
          )
        }
      }

      try {
        await logAction(
          'Document Upload Failed',
          `Failed to upload "${item.file.name}": ${errorMessage}`,
          'document',
        )
      } catch (auditError) {
        console.error(
          '[AdminUpload] Failed to write failure audit:',
          auditError,
        )
      }

      updateState(index, {
        status: 'error',
        uploaded: false,
        confirmed: duplicateError ? false : item.confirmed,
        fileHash: computedHash || undefined,
        error: errorMessage,
        progress: {
          status: duplicateError
            ? 'Duplicate blocked'
            : 'Upload Failed',
          progress: 0,
        },
      })
    } finally {
      inFlightUploads.current.delete(lockKey)
    }
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    addFiles(Array.from(event.dataTransfer.files))
  }

  const completedCount = fileStates.filter(
    (state) => state.status === 'done',
  ).length

  const processingCount = fileStates.filter(
    (state) => state.status === 'processing',
  ).length

  const duplicateCount = fileStates.filter(
    (state) =>
      state.status === 'error' &&
      state.progress.status === 'Duplicate blocked',
  ).length

  return (
    <AdminLayout>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        {/* PAGE HEADER */}
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            Upload Document
          </h1>

          <p className="mt-2 text-slate-600 dark:text-slate-300">
            Upload PDF, JPG, JPEG, or PNG documents for OCR text extraction,
            classification, and metadata review. Save to verify directly.
          </p>
        </div>

        {/* DUPLICATE PROTECTION NOTICE */}
        <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-900/50 dark:bg-blue-950/30">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-300" />
            <div>
              <h3 className="font-semibold text-blue-900 dark:text-blue-100">
                Duplicate Document Protection
              </h3>
              <p className="mt-1 text-sm text-blue-800 dark:text-blue-200">
                Files are fingerprinted and checked before upload.
                Identical file contents are blocked even when the
                filename changes.
              </p>
              {duplicateCount > 0 && (
                <p className="mt-2 text-sm font-semibold text-blue-900 dark:text-blue-100">
                  {duplicateCount} duplicate file
                  {duplicateCount !== 1 ? 's have' : ' has'} been blocked.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* DROP ZONE */}
        <div
          onDrop={handleDrop}
          onDragOver={(event) => {
            event.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          className={`rounded-[28px] border-2 border-dashed p-12 text-center transition-all ${
            dragging
              ? 'border-blue-400 bg-blue-50 dark:border-blue-400/50 dark:bg-blue-400/10'
              : 'border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-900'
          }`}
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-400/15 text-blue-600 dark:text-blue-300">
            <Upload className="h-8 w-8" />
          </div>

          <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
            {dragging
              ? 'Drop files to upload'
              : 'Drag and drop files here'}
          </h3>

          <p className="mt-2 text-slate-600 dark:text-slate-300">
            or click to browse from your computer
          </p>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            PDF, JPG, JPEG, PNG — supported for scanning and OCR
          </p>

          <button
            type="button"
            className="mt-6 rounded-full bg-blue-600 px-6 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
            onClick={() =>
              document.getElementById('admin-file-input')?.click()
            }
          >
            Browse Files
          </button>

          <input
            id="admin-file-input"
            type="file"
            className="hidden"
            multiple
            accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
            onChange={(event) => {
              if (event.target.files) {
                addFiles(Array.from(event.target.files))
              }

              event.target.value = ''
            }}
          />
        </div>

        {/* FILE QUEUE */}
        <AnimatePresence>
          {fileStates.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-[28px] border border-slate-200/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70"
            >
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    File Queue
                  </h3>

                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {fileStates.length} file
                    {fileStates.length !== 1 ? 's' : ''} ·{' '}
                    {completedCount} OCR complete
                    {processingCount > 0
                      ? ` · ${processingCount} processing`
                      : ''}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {fileStates.map((item, index) => {
                  const duplicateBlocked =
                    item.status === 'error' &&
                    item.progress.status === 'Duplicate blocked'

                  return (
                    <div
                      key={`${item.file.name}-${index}`}
                      className={`rounded-2xl border p-3 ${
                        duplicateBlocked
                          ? 'border-blue-300 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/30'
                          : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="shrink-0 rounded-xl bg-blue-50 p-2 text-blue-600 dark:bg-blue-400/15 dark:text-blue-300">
                          <FileText className="h-4 w-4" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                            {getDisplayName({ fileName: item.file.name })}
                          </p>

                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {(item.file.size / 1024).toFixed(1)} KB
                            {item.status === 'processing' &&
                              ` · ${(item.progress.progress * 100).toFixed(0)}% — ${item.progress.status}`}
                            {item.status === 'done' &&
                              ` · ${item.result?.cancelled ? 'Partial OCR' : item.result?.failedPages?.length ? 'OCR complete with failed pages' : 'OCR complete'}${item.confirmed ? ' · OCR confirmed' : ' · Verification required'}`}
                            {item.status === 'uploaded' &&
                              ' · Verified and saved'}
                          </p>

                          {item.result?.cancelled && (
                            <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                              OCR stopped after {item.result.pagesProcessed ?? 0} of {item.result.totalPages ?? 0} pages. The extracted text is partial.
                            </p>
                          )}

                          {item.result?.failedPages?.length ? (
                            <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                              OCR could not read page{item.result.failedPages.length === 1 ? '' : 's'} {item.result.failedPages.join(', ')} after retry.
                            </p>
                          ) : null}

                          {item.status === 'error' && item.error && (
                            <p
                              className={`mt-1 text-xs ${
                                duplicateBlocked
                                  ? 'font-medium text-blue-800 dark:text-blue-200'
                                  : 'text-red-600 dark:text-red-300'
                              }`}
                            >
                              {item.error}
                            </p>
                          )}

                          {item.status === 'processing' && (
                            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-600">
                              <div
                                className="h-full rounded-full bg-blue-500 transition-all duration-300"
                                style={{
                                  width: `${item.progress.progress * 100}%`,
                                }}
                              />
                            </div>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {item.status === 'queued' && item.runOcr && (
                            <button
                              type="button"
                              onClick={() => void startOCR(index)}
                              className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                            >
                              <ScanLine className="h-3.5 w-3.5" />
                              Run OCR
                            </button>
                          )}

                          {item.status === 'processing' && (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
                              <button
                                type="button"
                                onClick={() => cancelOCR(item.file)}
                                className="rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/30"
                                aria-label={`Cancel OCR for ${item.file.name}`}
                              >
                                Cancel
                              </button>
                            </>
                          )}

                          {item.status === 'done' &&
                            item.result?.cancelled &&
                            !item.uploaded && (
                              <button
                                type="button"
                                onClick={() => void startOCR(index)}
                                className="rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                              >
                                Retry OCR
                              </button>
                            )}

                          {item.status === 'error' &&
                            item.progress.status === 'OCR Cancelled' && (
                              <button
                                type="button"
                                onClick={() => void startOCR(index)}
                                className="rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                              >
                                Retry OCR
                              </button>
                            )}

                          {item.status === 'done' &&
                            !item.uploaded &&
                            item.confirmed && (
                              <button
                                type="button"
                                onClick={() => void saveVerifiedDocument(index)}
                                className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                              >
                                <Send className="h-3.5 w-3.5" />
                                Save Document
                              </button>
                            )}

                          {item.status === 'done' &&
                            !item.uploaded &&
                            !item.confirmed && (
                              <span className="rounded-full bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-400/10 dark:text-amber-300">
                                Review OCR
                              </span>
                            )}

                          {item.status === 'uploaded' && (
                            <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                              <CheckCircle className="h-3 w-3" />
                              Verified
                            </span>
                          )}

                          {item.status === 'error' &&
                            !duplicateBlocked &&
                            item.confirmed && (
                              <button
                                type="button"
                                onClick={() => void saveVerifiedDocument(index)}
                                className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                              >
                                <Send className="h-3.5 w-3.5" />
                                Try Again
                              </button>
                            )}

                          <button
                            type="button"
                            onClick={() => removeFile(index)}
                            disabled={item.status === 'processing'}
                            className="rounded-full p-1 text-slate-400 transition hover:bg-slate-200 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                            title="Remove file"
                            aria-label={`Remove ${item.file.name}`}
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* OCR RESULTS */}
        <AnimatePresence>
          {fileStates.some(
            (state) =>
              state.status === 'done' ||
              state.status === 'uploaded',
          ) && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                OCR Results
              </h3>

              {fileStates.map((item, index) => {
                if (item.status === 'uploaded') {
                  return (
                    <div
                      key={index}
                      className="rounded-[24px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-900/20 dark:text-emerald-300"
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4" />
                        <span>
                          Document saved successfully and verified.
                        </span>
                      </div>

                      {item.docId && (
                        <p className="mt-1 text-xs opacity-80">
                          Document ID: {item.docId}
                        </p>
                      )}
                    </div>
                  )
                }

                if (
                  item.status === 'done' &&
                  item.classification
                ) {
                  return (
                    <OCRVerificationPanel
                      key={index}
                      classification={item.classification}
                      fileName={getDisplayName({ fileName: item.file.name })}
                      ocrText={item.result?.text || ''}
                      ocrConfidence={item.result?.confidence ?? 0}
                      isAdmin={true}
                      onAccept={() => handleAcceptOCR(index)}
                      onEdit={(editedData) =>
                        handleEditOCR(index, editedData)
                      }
                    />
                  )
                }

                if (item.status === 'done' && item.result) {
                  return (
                    <OCRResultPanel
                      key={index}
                      fileName={getDisplayName({ fileName: item.file.name })}
                      result={item.result}
                      onDismiss={() => removeFile(index)}
                    />
                  )
                }

                return null
              })}
            </motion.div>
          )}
        </AnimatePresence>

        {/* INFORMATION NOTICE */}
        <div className="rounded-[28px] border border-blue-200 bg-blue-50 p-5 dark:border-blue-900/50 dark:bg-blue-950/30">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 text-blue-600 dark:text-blue-300" />

            <div>
              <h4 className="font-semibold text-slate-900 dark:text-white">
                About OCR &amp; Document Upload
              </h4>

              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                PDF, JPG, JPEG, and PNG files are scanned using
                Tesseract.js. Review and confirm the extracted
                information before saving your verified document.
                Duplicate file contents are checked before storage
                upload. A database uniqueness constraint is required
                to prevent simultaneous duplicate submissions.
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </AdminLayout>
  )
}
