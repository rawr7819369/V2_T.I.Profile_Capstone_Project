import { useEffect, useState } from 'react'
import type {
  FilterOption,
  LibraryFile,
} from '../../types/library'
import LibraryModule from './LibraryModule'
import { useAuthContext } from '../../context/AuthContext'
import { supabase } from '../../supabase/config'
import type {
  DocumentStatus,
  InstitutionDocument,
} from '../../supabase/documents'

export default function StarredFiles() {
  const { userProfile } = useAuthContext()

  const [starredFiles, setStarredFiles] =
    useState<LibraryFile[]>([])

  const [loading, setLoading] =
    useState(true)

  useEffect(() => {
    if (!userProfile) {
      setLoading(false)
      return
    }

    const deptId = (
      userProfile.department ||
      'general'
    )
      .toLowerCase()
      .trim()

    const loadStarredFiles = async () => {
      try {
        const { data, error } =
          await supabase
            .from('documents')
            .select('*')
            .eq(
              'department_id',
              deptId
            )
            .contains('metadata', {
              tags: ['starred'],
            })
            .order('updated_at', {
              ascending: false,
            })

        if (error) {
          throw error
        }

        const files: LibraryFile[] =
          (data || []).map((row) => {
            const document =
              mapSupabaseDocument(
                row as Record<
                  string,
                  unknown
                >
              )

            const now = Date.now()

            const uploadedAt =
              document.uploadedAt
                ? new Date(
                    document.uploadedAt
                  ).getTime()
                : now

            const starDate =
              new Date(
                Number.isFinite(
                  uploadedAt
                )
                  ? uploadedAt
                  : now
              ).toLocaleDateString(
                'en-US',
                {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                }
              )

            return {
              id: document.id,

              name:
                document.metadata.title ||
                document.fileName,

              owner:
                document.uploadedBy,

              department:
                document.metadata
                  .department,

              type:
                document.fileType.toUpperCase() as any,

              tags:
                document.metadata.tags,

              previewLabel:
                'Pinned for fast review',

              description:
                document.metadata
                  .description || '',

              size:
                formatFileSize(
                  document.fileSize
                ),

              folder:
                document.metadata
                  .category ||
                'General',

              ocrStatus:
                document.ocrProcessed
                  ? 'Ready'
                  : 'Needs Review',

              ocrText:
                document.extractedText ||
                '',

              starDate,

              lastOpened:
                'Recently',

              isStarred:
                true,

              versions: [
                `v${document.currentVersion}`,
              ],

              metadata: [
                {
                  label: 'Starred',
                  value:
                    starDate,
                },
                {
                  label:
                    'Department',
                  value:
                    document.metadata
                      .department,
                },
                {
                  label: 'Owner',
                  value:
                    document.uploadedBy,
                },
              ],
            }
          })

        setStarredFiles(files)
      } catch (error) {
        console.error(
          'Error loading starred files:',
          error
        )

        setStarredFiles([])
      } finally {
        setLoading(false)
      }
    }

    void loadStarredFiles()

    const channel = supabase
      .channel(
        `starred-files-${userProfile.uid}`
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'documents',
          filter: `department_id=eq.${deptId}`,
        },
        () => {
          void loadStarredFiles()
        }
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(
        channel
      )
    }
  }, [userProfile])

  const filterGroups: FilterOption[] = [
    {
      key: 'fileType',
      title: 'File Type',
      values: [
        'PDF',
        'DOCX',
        'PPTX',
        'XLSX',
      ],
    },
  ]

  if (loading) {
    return (
      <LibraryModule
        eyebrow="Library Workspace"
        title="Starred"
        subtitle="Keep your priority documents within easy reach with a quick-access collection."
        files={[]}
        filterGroups={filterGroups}
        stats={[
          {
            label: 'Loading...',
            value: '—',
          },
        ]}
        emptyTitle="Loading starred files"
        emptyDescription="Please wait while we load your starred documents."
      />
    )
  }

  return (
    <LibraryModule
      eyebrow="Library Workspace"
      title="Starred"
      subtitle="Keep your priority documents within easy reach with a quick-access collection."
      files={starredFiles}
      filterGroups={filterGroups}
      stats={[
        {
          label: 'Starred Files',
          value:
            starredFiles.length.toString(),
        },
      ]}
      emptyTitle="No starred files"
      emptyDescription="Mark important documents with a star to create a curated workspace for your team."
    />
  )
}

function mapSupabaseDocument(
  row: Record<string, unknown>
): InstitutionDocument {
  const metadata =
    (row.metadata || {}) as Record<
      string,
      unknown
    >

  const trackingHistory =
    Array.isArray(
      row.tracking_history
    )
      ? row.tracking_history
      : []

  const databaseStatus =
    String(
      row.status ??
        'Pending Verification'
    )

  const status =
    toDocumentStatus(
      databaseStatus
    )

  const currentStage =
    row.current_stage
      ? String(
          row.current_stage
        )
      : ''

  const assignedTo =
    Array.isArray(
      row.assigned_to
    )
      ? row.assigned_to.filter(
          (
            uid
          ): uid is string =>
            typeof uid ===
            'string'
        )
      : []

  const reviewedBy =
    Array.isArray(
      row.reviewed_by
    )
      ? row.reviewed_by.filter(
          (
            uid
          ): uid is string =>
            typeof uid ===
            'string'
        )
      : []

  const approvedBy =
    row.approved_by
      ? String(
          row.approved_by
        )
      : undefined

  const approvedAt =
    row.approved_at
      ? String(
          row.approved_at
        )
      : undefined

  const archivedBy =
    row.archived_by
      ? String(
          row.archived_by
        )
      : undefined

  const archivedAt =
    row.archived_at
      ? String(
          row.archived_at
        )
      : undefined

  const retentionExpiry =
    row.retention_expiry
      ? String(
          row.retention_expiry
        )
      : null

  const ocrApprovedBy =
    row.ocr_approved_by
      ? String(
          row.ocr_approved_by
        )
      : undefined

  const ocrApprovedAt =
    row.ocr_approved_at
      ? String(
          row.ocr_approved_at
        )
      : null

  const tracking = {
    status,

    currentStage,

    assignedTo,

    reviewedBy,

    approvedBy,

    approvedAt,

    archivedBy,

    archivedAt,

    retentionExpiry,

    ocrApprovedBy,

    ocrApprovedAt,

    history:
      trackingHistory as InstitutionDocument['tracking_history'][number]['history'],
  }

  const tags =
    Array.isArray(
      metadata.tags
    )
      ? metadata.tags.filter(
          (
            tag
          ): tag is string =>
            typeof tag ===
            'string'
        )
      : []

  return {
    id:
      String(
        row.id || ''
      ),

    departmentId:
      String(
        row.department_id ||
          'general'
      ),

    fileName:
      String(
        row.file_name || ''
      ),

    fileType:
      String(
        row.file_type || ''
      ),

    fileSize:
      Number(
        row.file_size || 0
      ),

    fileUrl:
      String(
        row.file_url || ''
      ),

    storagePath:
      String(
        row.storage_path || ''
      ),

    staffFileUrl:
      row.staff_file_url
        ? String(
            row.staff_file_url
          )
        : undefined,

    adminFileUrl:
      row.admin_file_url
        ? String(
            row.admin_file_url
          )
        : undefined,

    extractedText:
      String(
        row.extracted_text ||
          ''
      ),

    ocrConfidence:
      row.ocr_confidence !==
        null &&
      row.ocr_confidence !==
        undefined
        ? Number(
            row.ocr_confidence
          )
        : 0,

    ocrProcessed:
      Boolean(
        row.ocr_processed
      ),

    ocrProcessedAt:
      row.ocr_processed_at
        ? String(
            row.ocr_processed_at
          )
        : undefined,

    metadata: {
      title:
        String(
          metadata.title || ''
        ),

      description:
        String(
          metadata.description ||
            ''
        ),

      department:
        String(
          metadata.department ||
            row.department_id ||
            'general'
        ),

      category:
        String(
          metadata.category ||
            'General'
        ),

      tags,

      documentType:
        String(
          metadata.documentType ||
            'General'
        ),
    },

    uploadedBy:
      String(
        row.uploaded_by || ''
      ),

    uploadedByUid:
      String(
        row.uploaded_by_uid ||
          ''
      ),

    uploadedAt:
      String(
        row.uploaded_at ||
          new Date().toISOString()
      ),

    updatedAt:
      String(
        row.updated_at ||
          new Date().toISOString()
      ),

    isPublic:
      Boolean(
        row.is_public
      ),

    sharedWith:
      Array.isArray(
        row.shared_with
      )
        ? row.shared_with.filter(
            (
              uid
            ): uid is string =>
              typeof uid ===
              'string'
          )
        : [],

    status,

    currentStage,

    assignedTo,

    reviewedBy,

    approvedBy,

    approvedAt,

    archivedBy,

    archivedAt,

    retentionExpiry,

    ocrApprovedBy,

    ocrApprovedAt,

    currentVersion:
      Number(
        row.current_version ||
          1
      ),

    versions:
      Array.isArray(
        row.versions
      )
        ? row.versions
        : [],

    tracking,

    tracking_history: [
      tracking,
    ],
  }
}

function toDocumentStatus(
  value: string
): DocumentStatus {
  switch (value) {
    case 'draft':
      return 'draft'

    case 'Pending Verification':
      return 'Pending Verification'

    case 'Returned for Correction':
      return 'Returned for Correction'

    case 'Verified':
      return 'Verified'

    case 'Archived':
      return 'Archived'

    case 'deleted':
      return 'deleted'

    default:
      return 'Pending Verification'
  }
}

function formatFileSize(
  bytes: number
): string {
  if (!bytes) {
    return '0 B'
  }

  const k = 1024

  const sizes = [
    'B',
    'KB',
    'MB',
    'GB',
  ]

  const i = Math.floor(
    Math.log(bytes) /
      Math.log(k)
  )

  return (
    (
      bytes /
      Math.pow(k, i)
    ).toFixed(1) +
    ' ' +
    sizes[i]
  )
}