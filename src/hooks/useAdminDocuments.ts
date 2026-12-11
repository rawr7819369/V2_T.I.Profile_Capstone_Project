import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../supabase/config'
import { useAuthContext } from '../context/AuthContext'
import type {
  InstitutionDocument,
  DocumentMetadata,
} from '../supabase/documents'
import { SEARCH_DOCUMENT_COLUMNS } from '../supabase/documents'

export interface DocumentStats {
  total: number
  pending: number
  approved: number
  verified: number
  returned: number
  archived: number
  draft: number
  ocrProcessed: number
  ocrPending: number
  totalSizeBytes: number
}

interface UseAdminDocumentsOptions {
  departmentId?: string
  autoLoad?: boolean
  searchProjection?: boolean
}

interface UseAdminDocumentsReturn {
  docs: InstitutionDocument[]
  documents: InstitutionDocument[]
  loading: boolean
  error: string | null
  connected: boolean
  stats: DocumentStats
  refresh: () => Promise<void>
}

const EMPTY_STATS: DocumentStats = {
  total: 0,
  pending: 0,
  approved: 0,
  verified: 0,
  returned: 0,
  archived: 0,
  draft: 0,
  ocrProcessed: 0,
  ocrPending: 0,
  totalSizeBytes: 0,
}

function asString(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim() !== '') {
    return value
  }

  return undefined
}

function asNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)

    if (Number.isFinite(parsed)) {
      return parsed
    }
  }

  return undefined
}

function asBoolean(value: unknown): boolean {
  if (typeof value === 'boolean') {
    return value
  }

  if (typeof value === 'string') {
    return value.toLowerCase() === 'true'
  }

  return Boolean(value)
}

function asStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter(
      (item): item is string => typeof item === 'string',
    )
  }

  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value)

      if (Array.isArray(parsed)) {
        return parsed.filter(
          (item): item is string => typeof item === 'string',
        )
      }
    } catch {
      return value
        .split(',')
        .map(item => item.trim())
        .filter(Boolean)
    }
  }

  return []
}

function asMetadata(value: unknown): DocumentMetadata | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return undefined
  }

  return value as DocumentMetadata
}

function transformRow(row: Record<string, unknown>): InstitutionDocument {
  return {
    id: asString(row.id) ?? '',
    fileName: asString(row.file_name) ?? '',
    fileUrl: '',
    adminFileUrl: undefined,
    hasAdminFile: Boolean(asString(row.admin_file_url)),
    fileType: asString(row.file_type) ?? '',
    fileSize: asNumber(row.file_size) ?? 0,
    storagePath: asString(row.storage_path),

    uploadedBy: asString(row.uploaded_by) ?? '',
    uploadedByUid: asString(row.uploaded_by_uid),

    uploadedAt:
      asString(row.uploaded_at) ?? new Date().toISOString(),

    updatedAt: asString(row.updated_at),

    departmentId: asString(row.department_id),

    currentVersion: asNumber(row.current_version) ?? 1,

    status: asString(row.status) ?? 'draft',

    ocrProcessed: asBoolean(row.ocr_processed),
    ocrConfidence: asNumber(row.ocr_confidence),
    extractedText: asString(row.extracted_text),

    metadata: asMetadata(row.metadata),

    tracking_history: row.tracking_history,

    versions: row.versions,

    assignedTo: asStringArray(row.assigned_to),
    sharedWith: asStringArray(row.shared_with),

    currentStage: asString(row.current_stage),

    reviewedBy: asString(row.reviewed_by),
    approvedBy: asString(row.approved_by),
    approvedAt: asString(row.approved_at),

    archivedBy: asString(row.archived_by),
    archivedAt: asString(row.archived_at),

    ocrApprovedBy: asString(row.ocr_approved_by),
    ocrApprovedAt: asString(row.ocr_approved_at),

    classificationSuggestions:
      row.classification_suggestions as InstitutionDocument['classificationSuggestions'],
  } as InstitutionDocument
}

function computeStats(
  documents: InstitutionDocument[],
): DocumentStats {
  return documents.reduce<DocumentStats>(
    (stats, document) => {
      stats.total += 1
      stats.totalSizeBytes += document.fileSize ?? 0

      switch (document.status) {
        case 'Pending Verification':
          stats.pending += 1
          break

        case 'Verified':
          stats.verified += 1
          stats.approved += 1
          break

        case 'Returned for Correction':
          stats.returned += 1
          break

        case 'Archived':
          stats.archived += 1
          break

        case 'draft':
          stats.draft += 1
          break

        default:
          break
      }

      if (document.ocrProcessed) {
        stats.ocrProcessed += 1
      } else {
        stats.ocrPending += 1
      }

      return stats
    },
    { ...EMPTY_STATS },
  )
}

export function useAdminDocuments(
  options: UseAdminDocumentsOptions = {},
): UseAdminDocumentsReturn {
  const {
    departmentId,
    autoLoad = true,
    searchProjection = false,
  } = options

  const { userProfile } = useAuthContext()

  const [currentUserId, setCurrentUserId] = useState<string | null>(
    null,
  )

  const [docs, setDocs] = useState<InstitutionDocument[]>([])
  const [loading, setLoading] = useState<boolean>(autoLoad)
  const [error, setError] = useState<string | null>(null)
  const [connected, setConnected] = useState<boolean>(false)
  const [stats, setStats] =
    useState<DocumentStats>(EMPTY_STATS)

  useEffect(() => {
    let mounted = true

    const loadAuthUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (mounted) {
        setCurrentUserId(user?.id ?? null)
      }
    }

    void loadAuthUser()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        setCurrentUserId(session?.user?.id ?? null)
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  const loadDocuments = useCallback(async () => {
    if (!currentUserId || !userProfile) {
      setDocs([])
      setStats(EMPTY_STATS)
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const { data, error: queryError } = await supabase
        .from('documents')
        .select(searchProjection ? SEARCH_DOCUMENT_COLUMNS : '*')
        .order('uploaded_at', { ascending: false })

      if (queryError) {
        throw queryError
      }

      const rows = (data ?? []) as unknown as Record<
        string,
        unknown
      >[]

      let loadedDocuments = rows.map(transformRow)

      /*
       * If a department is supplied, show:
       *
       * 1. Documents belonging to that department
       * 2. Documents explicitly assigned to the current admin
       */
      if (departmentId) {
        loadedDocuments = loadedDocuments.filter(document => {
          const belongsToDepartment =
            document.departmentId === departmentId

          const isAssigned =
            (document.assignedTo ?? []).includes(currentUserId)

          return belongsToDepartment || isAssigned
        })
      }

      setDocs(loadedDocuments)
      setStats(computeStats(loadedDocuments))
    } catch (err) {
      console.error(
        '[useAdminDocuments] Failed to load documents:',
        err,
      )

      const message =
        err instanceof Error
          ? err.message
          : 'Failed to load documents.'

      setError(message)
      setDocs([])
      setStats(EMPTY_STATS)
    } finally {
      setLoading(false)
    }
  }, [currentUserId, userProfile, departmentId, searchProjection])

  const refresh = useCallback(async () => {
    await loadDocuments()
  }, [loadDocuments])

  useEffect(() => {
    if (!autoLoad) {
      return
    }

    void loadDocuments()
  }, [autoLoad, loadDocuments])

  useEffect(() => {
    if (!autoLoad || !currentUserId) {
      return
    }

    const channel = supabase
      .channel(
        `admin-documents-${currentUserId}-${departmentId ?? 'all'}`,
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'documents',
        },
        () => {
          void loadDocuments()
        },
      )
      .subscribe(status => {
        setConnected(status === 'SUBSCRIBED')
      })

    return () => {
      setConnected(false)
      void supabase.removeChannel(channel)
    }
  }, [
    autoLoad,
    currentUserId,
    departmentId,
    loadDocuments,
  ])

  return {
    docs,
    documents: docs,
    loading,
    error,
    connected,
    stats,
    refresh,
  }
}

export default useAdminDocuments