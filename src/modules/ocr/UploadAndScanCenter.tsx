import { useState, useCallback, useRef } from 'react'
import {
  FileCheck2,
  Loader2,
  ScanLine,
  X,
} from 'lucide-react'

import OCRUploadZone from '../../components/ocr/OCRUploadZone'
import DocumentPageCapture from '../../components/ocr/DocumentPageCapture'
import OCRResultPanel from '../../components/ocr/OCRResultPanel'
import OCRVerificationPanel from '../../components/ocr/OCRVerificationPanel'

import type {
  OCRResult,
  OCRProgress,
} from '../../lib/tesseract'

import type { ClassificationResult } from '../../lib/documentClassifier'
import {
  classifyOCRResult,
  recognizeDocument,
} from '../../services/documentOCR'
import { isOCRLimitError } from '../../lib/ocrLimits'

import {
  createDocument,
  approveOCRClassification,
  updateDocumentWithOCRMetadata,
} from '../../supabase/documents'

import { useAuthContext } from '../../context/AuthContext'
import { supabase } from '../../supabase/config'
import {
  checkForDuplicateDocument,
  getDuplicateConstraintWarning,
  getDuplicateWarning,
  isDuplicateConstraintError,
} from '../../services/duplicateDocuments'
import { normalizeDepartmentId } from '../../utils/department'
import { getDisplayName, sanitizeStorageName } from '../../utils/fileNames'

interface FileOCRState {
  file: File

  status:
    | 'queued'
    | 'processing'
    | 'done'
    | 'error'

  progress: OCRProgress

  result: OCRResult | null

  ocrActive?: boolean

  classification: ClassificationResult | null

  error: string | null

  documentId?: string
  fileHash?: string
}

interface UploadAndScanCenterProps {
  onUploadFiles?: (
    files: File[],
  ) => void

  uploadMessage?: string

  isAdmin?: boolean
  enablePageCapture?: boolean
}

const SUPPORTED_OCR = [
  'image/png',
  'image/jpeg',
  'image/tiff',
  'image/bmp',
  'image/webp',
  'application/pdf',
]

const SUPPORTED_DOCUMENTS = [
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]

export default function UploadAndScanCenter({
  onUploadFiles,
  uploadMessage,
  isAdmin = false,
  enablePageCapture = false,
}: UploadAndScanCenterProps) {
  const { userProfile } =
    useAuthContext()

  const [
    fileStates,
    setFileStates,
  ] = useState<FileOCRState[]>([])
  const ocrControllers = useRef(
    new Map<File, AbortController>(),
  )

  const cancelOCR = useCallback((file: File) => {
    ocrControllers.current.get(file)?.abort()
  }, [])

  /*
   * ==========================================================
   * UPDATE FILE STATE
   * ==========================================================
   */
  const updateFileState =
    useCallback(
      (
        index: number,
        update: Partial<FileOCRState>,
      ) => {
        setFileStates((prev) =>
          prev.map((item, i) =>
            i === index
              ? {
                  ...item,
                  ...update,
                }
              : item,
          ),
        )
      },
      [],
    )

  /*
   * ==========================================================
   * HANDLE FILES ADDED
   * ==========================================================
   */
  const handleFilesAdded =
    useCallback(
      async (files: File[]) => {
        if (
          !userProfile ||
          !userProfile.uid
        ) {
          console.error(
            'User not authenticated or missing UID',
          )

          return
        }

        onUploadFiles?.(files)

        const newStates: FileOCRState[] =
          files.map((file) => ({
            file,

            status: 'queued',

            progress: {
              status: 'Queued',
              progress: 0,
            },

            result: null,

            ocrActive: false,

            classification: null,

            error: null,
          }))

        const offset =
          fileStates.length

        setFileStates((prev) => [
          ...prev,
          ...newStates,
        ])

        /*
         * ======================================================
         * PROCESS EACH FILE
         * ======================================================
         */
        for (
          let i = 0;
          i < files.length;
          i++
        ) {
          const idx =
            offset + i

          const file =
            files[i]

          if (!file) {
            continue
          }

          const isOCRSupported =
            SUPPORTED_OCR.includes(
              file.type,
            )

          const isDocument =
            SUPPORTED_DOCUMENTS.includes(
              file.type,
            )

          updateFileState(
            idx,
            {
              status:
                'processing',

              ocrActive:
                isOCRSupported,

              progress: {
                status: 'Processing document...',
                progress: 0.05,
              },
            },
          )

          let storagePath: string | null = null
          let documentCreated = false
          const controller = new AbortController()

          try {
            console.log(
              'Starting upload for file:',
              file.name,
              'User:',
              userProfile.uid,
              'Department:',
              userProfile.department,
            )

            /*
             * ==================================================
             * OCR VARIABLES
             * ==================================================
             */
            let extractedText =
              ''

            let ocrConfidence =
              0

            let ocrProcessed =
              false

            let ocrResult: OCRResult | null = null

            let classification: ClassificationResult | null = null

            /*
             * ==================================================
             * OCR PROCESSING
             * ==================================================
             */
            if (
              isOCRSupported
            ) {
              ocrControllers.current.set(file, controller)

              try {
                updateFileState(
                  idx,
                  {
                    progress: {
                      status:
                        'Processing OCR...',
                      progress:
                        0.7,
                    },
                  },
                )

                const result =
                  await recognizeDocument(
                    file,
                    (
                      progress,
                    ) => {
                      updateFileState(
                        idx,
                        {
                          progress:
                            {
                              status:
                                progress.status,
                              progress:
                                0.7 +
                                progress.progress *
                                  0.2,
                            },
                        },
                      )
                    },
                    { signal: controller.signal },
                  )

                ocrResult = result

                console.log(
                  'OCR completed for:',
                  file.name,
                  'Confidence:',
                  result.confidence,
                )

                extractedText =
                  result.text

                if (result.cancelled) {
                  updateFileState(idx, {
                    status: 'error',
                    result,
                    error: `OCR cancelled after ${result.pagesProcessed ?? 0} of ${result.totalPages ?? 0} pages. The document was not uploaded.`,
                    progress: {
                      status: 'OCR Cancelled',
                      progress:
                        result.totalPages
                          ? (result.pagesProcessed ?? 0) /
                            result.totalPages
                          : 0,
                    },
                  })
                  continue
                }

                ocrConfidence =
                  typeof result.confidence ===
                  'number'
                    ? result.confidence
                    : 0

                ocrProcessed =
                  true

                /*
                 * ==================================================
                 * DOCUMENT CLASSIFICATION
                 * ==================================================
                 */
                updateFileState(
                  idx,
                  {
                    progress: {
                      status:
                        'Classifying document...',
                      progress:
                        0.9,
                    },
                  },
                )

                classification = classifyOCRResult(
                  result,
                  userProfile.department,
                )

                console.log(
                  'Document classification:',
                  classification,
                )
              } catch (
                ocrError
              ) {
                if (
                  ocrError instanceof Error &&
                  ocrError.name === 'AbortError'
                ) {
                  throw ocrError
                }

                if (isOCRLimitError(ocrError)) {
                  throw ocrError
                }

                console.error(
                  'OCR Error for file:',
                  file.name,
                  ocrError,
                )

                extractedText =
                  ''

                ocrConfidence =
                  0

                ocrProcessed =
                  false

                classification =
                  null
              } finally {
                ocrControllers.current.delete(file)
                updateFileState(idx, {
                  ocrActive: false,
                })
              }
            } else if (
              isDocument
            ) {
              /*
               * ==================================================
               * NON-OCR DOCUMENT
               * ==================================================
               */
              console.log(
                'Document file - skipping OCR, uploading for review',
              )

              extractedText =
                ''

              ocrConfidence =
                0

              ocrProcessed =
                false
            }

            updateFileState(
              idx,
              {
                progress: {
                  status:
                    'Creating document record...',
                  progress:
                    0.95,
                },
              },
            )

            /*
             * ==================================================
             * INITIAL DOCUMENT STATUS
             * ==================================================
             */
            const initialStatus =
              isAdmin
                ? 'Pending Verification'
                : 'ocr_pending'

            /*
             * ==================================================
             * DOCUMENT DATA
             * ==================================================
             */
            const department =
              userProfile.department ||
              classification
                ?.metadata
                ?.department ||
              'General'

            updateFileState(idx, {
              progress: {
                status: 'Checking for duplicates in this department...',
                progress: 0.92,
              },
            })

            const duplicateCheck = await checkForDuplicateDocument({
              file,
              department,
              metadata: classification?.metadata,
            })

            if (duplicateCheck.duplicate) {
              updateFileState(idx, {
                status: 'error',
                error: getDuplicateWarning(duplicateCheck.duplicate),
                fileHash: duplicateCheck.fileHash,
                progress: {
                  status: 'Duplicate blocked',
                  progress: 0,
                },
              })
              continue
            }

            const timestamp = Date.now()
            const safeName = sanitizeStorageName(file.name)
            const storageFolder = isAdmin
              ? 'admin-documents'
              : 'staff-documents'
            storagePath =
              `${storageFolder}/${userProfile.uid}/${timestamp}_${safeName}`

            updateFileState(idx, {
              progress: {
                status: 'Uploading to storage...',
                progress: 0.95,
              },
            })

            const { error: uploadError } = await supabase.storage
              .from('documents')
              .upload(storagePath, file, {
                contentType: file.type || 'application/octet-stream',
                upsert: false,
              })

            if (uploadError) throw uploadError

            const fileUrl = ''

            const documentData: any =
              {
                fileName:
                  file.name,

                fileType:
                  file.type,

                fileSize:
                  file.size,

                fileUrl,

                storagePath,
                fileHash: duplicateCheck.fileHash,

                extractedText,

                ocrConfidence,

                metadata: {
                  title:
                    classification
                      ?.metadata
                      ?.title ||
                    file.name,

                  category:
                    classification
                      ?.metadata
                      ?.category ||
                    'Uncategorized',

                  tags:
                    classification
                      ?.metadata
                      ?.tags ||
                    [],

                  department,

                  documentType:
                    classification
                      ?.metadata
                      ?.documentType ||
                    file.type,

                  extractedFields:
                    classification
                      ?.metadata
                      ?.extractedFields ||
                    {},
                },

                uploadedBy:
                  userProfile.fullName ||
                  userProfile.uid,

                uploadedByUid:
                  userProfile.uid,

                departmentId:
                  normalizeDepartmentId(department),

                isPublic:
                  classification
                    ?.metadata
                    ?.suggestedAccessLevel ===
                  'public',

                sharedWith: [],

                ocrProcessed,

                /*
                 * ==================================================
                 * CLASSIFICATION SUGGESTIONS
                 * ==================================================
                 */
                classificationSuggestions:
                  classification
                    ? {
                        accessLevel:
                          classification
                            .metadata
                            ?.suggestedAccessLevel,

                        extractedFields:
                          classification
                            .metadata
                            ?.extractedFields ||
                          {},

                        confidence:
                          classification.confidence,

                        reasoning:
                          classification.reasoning,
                      }
                    : null,

                /*
                 * ==================================================
                 * TRACKING
                 * ==================================================
                 */
                tracking: {
                  status:
                    initialStatus,

                  currentStage:
                    isAdmin
                      ? 'admin_review'
                      : 'ocr_verification',

                  history: [
                    {
                      action:
                        'document_created',

                      performedBy:
                        userProfile.fullName ||
                        userProfile.uid,

                      performedAt:
                        new Date().toISOString(),

                      details:
                        isAdmin
                          ? 'Document uploaded by admin with OCR processing'
                          : 'Document uploaded by staff pending OCR verification',
                    },
                  ],
                },
              }

            /*
             * ==================================================
             * OCR PROCESSED DATE
             * ==================================================
             */
            if (
              ocrProcessed
            ) {
              documentData.ocrProcessedAt =
                new Date().toISOString()
            }

            /*
             * ==================================================
             * CREATE SUPABASE DOCUMENT
             * ==================================================
             */
            const institutionDocId =
              await createDocument(
                documentData,
              )
            documentCreated = true

            console.log(
              'Institution document created:',
              institutionDocId,
            )

            /*
             * ==================================================
             * COMPLETE
             * ==================================================
             */
            updateFileState(
              idx,
              {
                status:
                  'done',

                result:
                  ocrProcessed ? ocrResult : null,

                classification,

                documentId:
                  institutionDocId,
                fileHash: duplicateCheck.fileHash,

                progress: {
                  status: ocrResult?.failedPages?.length
                    ? `Complete with ${ocrResult.failedPages.length} page(s) needing review`
                    : 'Complete',
                  progress: 1,
                },
              },
            )
          } catch (err) {
            console.error(
              'Upload Error for file:',
              file.name,
              err,
            )

            const errorMessage =
              isDuplicateConstraintError(err)
                ? getDuplicateConstraintWarning()
                : err instanceof Error
                  ? err.message
                  : 'Unknown error occurred'

            updateFileState(
              idx,
              {
                status:
                  'error',

                error:
                  `Upload failed: ${errorMessage}`,

                progress: {
                  status:
                    'Failed',
                  progress: 0,
                },
              },
            )

            if (storagePath && !documentCreated) {
              const { error: cleanupError } = await supabase.storage
                .from('documents')
                .remove([storagePath])
              if (cleanupError) {
                console.error(
                  'Storage cleanup failed after document creation error:',
                  cleanupError,
                )
              }
            }
          } finally {
            ocrControllers.current.delete(file)
          }
        }
      },
      [
        fileStates.length,
        onUploadFiles,
        updateFileState,
        userProfile,
      ],
    )

  /*
   * ==========================================================
   * DISMISS RESULT
   * ==========================================================
   */
  const dismissResult = (
    index: number,
  ) => {
    setFileStates(
      (prev) =>
        prev.filter(
          (_, i) =>
            i !== index,
        ),
    )
  }

  /*
   * ==========================================================
   * ACCEPT OCR
   * ==========================================================
   */
  const handleAcceptOCR =
    async (
      index: number,
    ) => {
      const fileState =
        fileStates[index]

      if (
        !fileState?.documentId ||
        !userProfile ||
        !fileState.classification
      ) {
        return
      }

      try {
        if (isAdmin) {
          await updateDocumentWithOCRMetadata(
            fileState.documentId,
            { ...fileState.classification.metadata },
            userProfile.uid,
            userProfile.fullName,
          )

          await approveOCRClassification(
            fileState.documentId,
            userProfile.uid,
            userProfile.fullName,
          )
        } else {
          await approveOCRClassification(
            fileState.documentId,
            userProfile.uid,
            userProfile.fullName,
          )
        }

        dismissResult(index)
      } catch (error) {
        console.error(
          'Error accepting OCR:',
          error,
        )
      }
    }

  /*
   * ==========================================================
   * EDIT OCR
   * ==========================================================
   */
  const handleEditOCR =
    async (
      index: number,
      editedData: any,
    ) => {
      const fileState =
        fileStates[index]

      if (
        !fileState?.documentId ||
        !userProfile ||
        !fileState.classification
      ) {
        return
      }

      try {
        await updateDocumentWithOCRMetadata(
          fileState.documentId,
          editedData,
          userProfile.uid,
          userProfile.fullName,
        )

        updateFileState(
          index,
          {
            classification: {
              ...fileState.classification,
              metadata:
                editedData,
            },
          },
        )
      } catch (error) {
        console.error(
          'Error editing OCR:',
          error,
        )
      }
    }

  /*
   * ==========================================================
   * PAGE
   * ==========================================================
   */
  return (
    <div className="space-y-6">
      <section className="grid gap-6 xl:grid-cols-1">
        {/* ==================================================
            UPLOAD ZONE
        =================================================== */}
        <div className="rounded-[28px] border border-yellow-500/20 bg-white/90 p-5 shadow-[0_20px_50px_rgba(15,23,42,0.08)] dark:border-slate-800 dark:bg-slate-950/95">
          {!enablePageCapture && (
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Upload & OCR
                </h3>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Drop image files or PDFs for real Tesseract OCR processing.
                </p>
              </div>
              <div className="rounded-full bg-yellow-400/15 p-2 text-yellow-600 dark:text-yellow-300">
                <FileCheck2 className="h-4 w-4" />
              </div>
            </div>
          )}

          {enablePageCapture && (
            <div className="mt-4">
              <DocumentPageCapture onFilesReady={handleFilesAdded} />
            </div>
          )}

          {!enablePageCapture && (
            <div className="mt-4">
              <OCRUploadZone onFilesAdded={handleFilesAdded} />
            </div>
          )}

          {uploadMessage ? (
            <p className="mt-3 text-sm font-medium text-emerald-600 dark:text-emerald-400">
              {uploadMessage}
            </p>
          ) : null}

          {/* ==================================================
              PROCESSING QUEUE
          =================================================== */}
          {fileStates.length >
            0 && (
            <div className="mt-4 space-y-3">
              {fileStates.map(
                (
                  item,
                  i,
                ) => (
                  <div
                    key={`${item.file.name}-${i}`}
                    className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-900"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2">
                        {item.status ===
                        'processing' ? (
                          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-yellow-500" />
                        ) : item.status ===
                          'done' ? (
                          <ScanLine className="h-4 w-4 shrink-0 text-emerald-500" />
                        ) : item.status ===
                          'error' ? (
                          <span className="text-xs text-red-500">
                            âœ—
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">
                            â—‹
                          </span>
                        )}

                        <span className="truncate text-sm font-medium text-slate-700 dark:text-slate-200">
                          {getDisplayName({ fileName: item.file.name })}
                        </span>
                      </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-xs capitalize text-slate-500 dark:text-slate-400">
                            {item.status ===
                            'processing'
                              ? `${(
                                  item.progress
                                    .progress *
                                  100
                                ).toFixed(
                                  0,
                                )}% â€” ${item.progress.status}`
                              : item.status}
                          </span>
                          {item.status === 'processing' &&
                            item.ocrActive && (
                            <button
                              type="button"
                              onClick={() => cancelOCR(item.file)}
                              className="rounded-lg p-1 text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/30"
                              aria-label={`Cancel OCR for ${item.file.name}`}
                            >
                              <X className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                    </div>

                      {item.result?.failedPages?.length ? (
                        <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                          OCR could not read page{item.result.failedPages.length === 1 ? '' : 's'} {item.result.failedPages.join(', ')} after retry.
                        </p>
                      ) : null}

                      {item.error && (
                        <p className="mt-1 text-xs text-red-600 dark:text-red-300">
                          {item.error}
                        </p>
                      )}

                    {item.status ===
                      'processing' && (
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 transition-all duration-300"
                          style={{
                            width: `${
                              item
                                .progress
                                .progress *
                              100
                            }%`,
                          }}
                        />
                      </div>
                    )}
                  </div>
                ),
              )}
            </div>
          )}
        </div>
      </section>

      {/* ====================================================
          OCR RESULTS
      ===================================================== */}
      {fileStates.some(
        (state) =>
          state.status ===
            'done' ||
          state.status ===
            'error',
      ) && (
        <section>
          <h3 className="mb-4 text-base font-semibold text-slate-900 dark:text-white">
            OCR Results
          </h3>

          <div className="space-y-4">
            {fileStates.map(
              (
                item,
                i,
              ) =>
                item.status ===
                  'done' &&
                item.classification ? (
                  <div
                    key={`${item.file.name}-${i}`}
                  >
                    <OCRVerificationPanel
                      classification={
                        item.classification
                      }
                      fileName={getDisplayName({
                        fileName: item.file.name,
                      })}
                      ocrText={
                        item.result
                          ?.text ||
                        ''
                      }
                      ocrConfidence={
                        item.result
                          ?.confidence ??
                        0
                      }
                      isAdmin={
                        isAdmin
                      }
                      onAccept={() =>
                        handleAcceptOCR(
                          i,
                        )
                      }
                      onEdit={(
                        editedData,
                      ) =>
                        handleEditOCR(
                          i,
                          editedData,
                        )
                      }
                    />
                  </div>
                ) : item.status ===
                    'done' &&
                  item.result ? (
                  <OCRResultPanel
                    key={`${item.file.name}-${i}`}
                    fileName={getDisplayName({
                      fileName: item.file.name,
                    })}
                    result={
                      item.result
                    }
                    onDismiss={() =>
                      dismissResult(
                        i,
                      )
                    }
                  />
                ) : item.status ===
                  'error' ? (
                  <div
                    key={`${item.file.name}-${i}`}
                    className="rounded-[24px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300"
                  >
                    âœ— OCR failed for{' '}
                    <strong>
                      {
                        item.file
                          .name
                      }
                    </strong>
                    :{' '}
                    {item.error}
                  </div>
                ) : null,
            )}
          </div>
        </section>
      )}
    </div>
  )
}
