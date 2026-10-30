import { useEffect, useState } from 'react'
import type { FilterOption, LibraryFile } from '../../types/library'
import LibraryModule from './LibraryModule'
import { useAuthContext } from '../../context/AuthContext'
import { supabase } from '../../supabase/config'
import type { InstitutionDocument } from '../../supabase/documents'

export default function RecentFiles() {
  const { userProfile } = useAuthContext()
  const [recentFiles, setRecentFiles] = useState<LibraryFile[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userProfile) {
      setLoading(false)
      return
    }

    const deptId = (
      userProfile.department || 'general'
    )
      .toLowerCase()
      .trim()

    let cancelled = false

    const loadRecentFiles = async () => {
      try {
        const { data, error } = await supabase
          .from('documents')
          .select('*')
          .eq('department_id', deptId)
          .order('updated_at', {
            ascending: false,
          })
          .limit(20)

        if (error) {
          throw error
        }

        if (cancelled) return

        const files = (data ?? []).map((row) => {
          const data =
            mapDocumentRowToInstitutionDocument(row)

          const now = Date.now()

          const updatedAt =
            data.updatedAt
              ? new Date(
                  data.updatedAt
                ).getTime()
              : now

          const timeDiff = Math.max(
            0,
            now - updatedAt
          )

          const hoursAgo = Math.floor(
            timeDiff /
              (1000 * 60 * 60)
          )

          const timeAgo =
            hoursAgo < 1
              ? 'Just now'
              : hoursAgo < 24
                ? `${hoursAgo}h ago`
                : `${Math.floor(
                    hoursAgo / 24
                  )}d ago`

          return {
            id: data.id,
            name:
              data.metadata.title ||
              data.fileName,
            owner: data.uploadedBy,
            department:
              data.metadata.department,
            type:
              data.fileType.toUpperCase() as any,
            tags: data.metadata.tags,
            previewLabel:
              `Updated ${timeAgo}`,
            description:
              data.metadata.description ||
              '',
            size: formatFileSize(
              data.fileSize
            ),
            folder:
              data.metadata.category ||
              'General',
            ocrStatus: (
              data.ocrProcessed
                ? 'Ready'
                : 'Needs Review'
            ) as
              | 'Ready'
              | 'Processing'
              | 'Needs Review',
            ocrText:
              data.extractedText || '',
            lastOpened: timeAgo,
            lastModified:
              new Date(
                updatedAt
              ).toLocaleDateString(
                'en-US',
                {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                }
              ),
            openedCount: 0,
            versions: [
              `v${data.currentVersion}`,
            ],
            metadata: [
              {
                label: 'Owner',
                value: data.uploadedBy,
              },
              {
                label: 'Department',
                value:
                  data.metadata.department,
              },
              {
                label: 'Last Modified',
                value: timeAgo,
              },
            ],
          }
        })

        setRecentFiles(files)
        setLoading(false)
      } catch (error) {
        if (cancelled) return

        console.error(
          'Error loading recent files:',
          error
        )

        setRecentFiles([])
        setLoading(false)
      }
    }

    void loadRecentFiles()

    const channel = supabase
      .channel(
        `recent-files-${userProfile.uid}`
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
          void loadRecentFiles()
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
        title="Recent"
        subtitle="Track files that were recently opened, modified, or reviewed by your team."
        files={[]}
        filterGroups={filterGroups}
        stats={[
          {
            label: 'Loading...',
            value: '—',
          },
        ]}
        emptyTitle="Loading recent files"
        emptyDescription="Please wait while we load your recent documents."
      />
    )
  }

  return (
    <LibraryModule
      eyebrow="Library Workspace"
      title="Recent"
      subtitle="Track files that were recently opened, modified, or reviewed by your team."
      files={recentFiles}
      filterGroups={filterGroups}
      stats={[
        {
          label: 'Recent Files',
          value:
            recentFiles.length.toString(),
        },
      ]}
      emptyTitle="No recent files"
      emptyDescription="As you browse the library, your recent activity will appear in a concise dashboard here."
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
    ''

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
      ? String(row.approved_at)
      : null

  const archivedBy =
    row.archived_by ??
    undefined

  const archivedAt =
    row.archived_at
      ? String(row.archived_at)
      : null

  const retentionExpiry =
    row.retention_expiry
      ? String(row.retention_expiry)
      : null

  const ocrApprovedBy =
    row.ocr_approved_by ??
    undefined

  const ocrApprovedAt =
    row.ocr_approved_at
      ? String(row.ocr_approved_at)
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

    fileName:
      row.file_name,

    fileType:
      row.file_type,

    fileSize:
      Number(
        row.file_size ?? 0
      ),

    fileUrl:
      row.file_url,

    storagePath:
      row.storage_path,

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
        row.file_name,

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
        row.uploaded_at ||
        new Date().toISOString()
      ),

    updatedAt:
      String(
        row.updated_at ||
        new Date().toISOString()
      ),

    departmentId:
      row.department_id ??
      'general',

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