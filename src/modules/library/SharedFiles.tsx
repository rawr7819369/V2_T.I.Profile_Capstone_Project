import { useEffect, useState } from 'react'
import type {
  FilterOption,
  LibraryFile,
} from '../../types/library'
import LibraryModule from './LibraryModule'
import { useAuthContext } from '../../context/AuthContext'
import { supabase } from '../../supabase/config'
import type { InstitutionDocument } from '../../supabase/documents'

export default function SharedFiles() {
  const { userProfile } = useAuthContext()

  const [sharedFiles, setSharedFiles] =
    useState<LibraryFile[]>([])

  const [loading, setLoading] =
    useState(true)

  useEffect(() => {
    if (!userProfile) {
      setLoading(false)
      return
    }

    let cancelled = false

    const loadSharedFiles = async () => {
      try {
        const { data, error } =
          await supabase
            .from('documents')
            .select('*')
            .contains('shared_with', [
              userProfile.uid,
            ])
            .order('updated_at', {
              ascending: false,
            })

        if (error) {
          throw error
        }

        if (cancelled) return

        const files: LibraryFile[] =
          (data ?? []).map((row) => {
            const document =
              mapDocumentRowToInstitutionDocument(
                row
              )

            const uploadedAt =
              document.uploadedAt
                ? new Date(
                    document.uploadedAt
                  )
                : new Date()

            const updatedAt =
              document.updatedAt
                ? new Date(
                    document.updatedAt
                  )
                : new Date()

            return {
              id: document.id,

              name:
                document.metadata.title ||
                document.fileName,

              owner:
                document.uploadedBy,

              department:
                document.metadata.department,

              type:
                document.fileType.toUpperCase() as any,

              tags:
                document.metadata.tags,

              previewLabel:
                `Shared by ${document.uploadedBy}`,

              description:
                document.metadata.description ||
                '',

              size:
                formatFileSize(
                  document.fileSize
                ),

              folder:
                'Shared Documents',

              permission: 'View',

              ocrStatus:
                document.ocrProcessed
                  ? 'Ready'
                  : 'Needs Review',

              ocrText:
                document.extractedText ||
                '',

              sharedDate:
                uploadedAt.toLocaleDateString(
                  'en-US',
                  {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  }
                ),

              lastModified:
                updatedAt.toLocaleDateString(
                  'en-US',
                  {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  }
                ),

              isShared: true,

              versions: [
                `v${document.currentVersion}`,
              ],

              activity: [],

              metadata: [
                {
                  label: 'Owner',
                  value:
                    document.uploadedBy,
                },
                {
                  label: 'Department',
                  value:
                    document.metadata
                      .department,
                },
                {
                  label: 'Status',
                  value:
                    document.tracking
                      .status,
                },
              ],
            }
          })

        setSharedFiles(files)
        setLoading(false)
      } catch (error) {
        if (cancelled) return

        console.error(
          'Error loading shared files:',
          error
        )

        setSharedFiles([])
        setLoading(false)
      }
    }

    void loadSharedFiles()

    const channel = supabase
      .channel(
        `shared-files-${userProfile.uid}`
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'documents',
        },
        () => {
          void loadSharedFiles()
        }
      )
      .subscribe()

    return () => {
      cancelled = true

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
        title="Shared with Me"
        subtitle="Review documents intentionally shared by departmental teams and external stakeholders."
        files={[]}
        filterGroups={filterGroups}
        stats={[
          {
            label: 'Loading...',
            value: '—',
          },
        ]}
        emptyTitle="Loading shared files"
        emptyDescription="Please wait while we load your shared documents."
      />
    )
  }

  return (
    <LibraryModule
      eyebrow="Library Workspace"
      title="Shared with Me"
      subtitle="Review documents intentionally shared by departmental teams and external stakeholders."
      files={sharedFiles}
      filterGroups={filterGroups}
      stats={[
        {
          label: 'Shared Files',
          value:
            sharedFiles.length.toString(),
        },
      ]}
      emptyTitle="No shared files"
      emptyDescription="When colleagues share documents with you, they will appear here with full context and metadata."
    />
  )
}

function mapDocumentRowToInstitutionDocument(
  row: any
): InstitutionDocument {
  const metadata =
    row.metadata ?? {}

  const trackingHistory =
    Array.isArray(
      row.tracking_history
    )
      ? row.tracking_history
      : []

  const status =
    row.status ??
    'Pending Verification'

  const currentStage =
    row.current_stage ??
    undefined

  const assignedTo =
    Array.isArray(
      row.assigned_to
    )
      ? row.assigned_to
      : []

  const reviewedBy =
    Array.isArray(
      row.reviewed_by
    )
      ? row.reviewed_by
      : []

  const approvedBy =
    row.approved_by ??
    undefined

  const approvedAt =
    row.approved_at
      ? String(
          row.approved_at
        )
      : undefined

  const archivedBy =
    row.archived_by ??
    undefined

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
    row.ocr_approved_by ??
    undefined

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
      trackingHistory,
  }

  return {
    id: row.id,

    departmentId:
      String(
        row.department_id ??
        'general'
      ),

    fileName:
      row.file_name ??
      '',

    fileType:
      row.file_type ??
      '',

    fileSize:
      Number(
        row.file_size ?? 0
      ),

    fileUrl:
      row.file_url ??
      '',

    storagePath:
      row.storage_path ??
      '',

    staffFileUrl:
      row.staff_file_url ??
      undefined,

    adminFileUrl:
      row.admin_file_url ??
      undefined,

    extractedText:
      row.extracted_text ??
      '',

    ocrConfidence:
      Number(
        row.ocr_confidence ?? 0
      ),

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
      ...metadata,

      title:
        metadata.title ??
        row.file_name ??
        '',

      category:
        metadata.category ??
        'General',

      tags:
        Array.isArray(
          metadata.tags
        )
          ? metadata.tags
          : [],

      department:
        metadata.department ??
        row.department_id ??
        'general',

      description:
        metadata.description ??
        '',

      documentType:
        metadata.documentType ??
        'General',
    },

    uploadedBy:
      row.uploaded_by ??
      '',

    uploadedByUid:
      row.uploaded_by_uid ??
      '',

    uploadedAt:
      String(
        row.uploaded_at ??
        new Date().toISOString()
      ),

    updatedAt:
      String(
        row.updated_at ??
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
        ? row.shared_with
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
        row.current_version ?? 1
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