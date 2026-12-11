import { useEffect, useMemo, useState } from 'react'
import { Clock3, FileText, Loader2, ShieldCheck, UserRound } from 'lucide-react'
import AdminLayout from '../../layouts/AdminLayout'
import { supabase } from '../../supabase/config'
import { useAuthContext } from '../../context/AuthContext'
import { normalizeDepartmentId } from '../../utils/department'
import { getDisplayName, getSecondaryTitle } from '../../utils/fileNames'
import type {
  DocumentStatus,
  InstitutionDocument,
} from '../../supabase/documents'
import AdminClassificationReview from '../../components/admin/AdminClassificationReview'
import { classifyDocument, DEPARTMENT_KEYWORDS } from '../../lib/documentClassifier'

interface SupabaseDocumentRow {
  id: string
  file_name: string
  file_type: string | null
  file_size: number | null
  storage_path: string | null
  uploaded_by: string | null
  uploaded_by_name: string | null
  uploaded_at: string | null
  updated_at: string | null
  department_id: string | null
  assigned_to: string[] | null
  shared_with: string[] | null
  status: string | null
  current_stage: string | null
  metadata: Record<string, unknown> | null
  extracted_text: string | null
  ocr_processed: boolean | null
  ocr_confidence: number | null
  tracking_history: unknown
  versions: unknown
  reviewed_by: string[] | null
  approved_by: string | null
  approved_at: string | null
  archived_by: string | null
  archived_at: string | null
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []

  return value.filter((item): item is string => typeof item === 'string')
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>
  }

  return {}
}

function toDocumentStatus(value: string): DocumentStatus {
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

function mapSupabaseDocument(row: SupabaseDocumentRow): InstitutionDocument {
  const metadata = asRecord(row.metadata)

  const title =
    asString(metadata.title) ||
    row.file_name ||
    'Untitled document'

  const category = asString(metadata.category)
  const department = asString(metadata.department)
  const documentType = asString(metadata.documentType)
  const sourceOffice = asString(metadata.sourceOffice)
  const author = asString(metadata.author)

  const status = toDocumentStatus(
    row.status || 'Pending Verification'
  )

  const currentStage = row.current_stage || ''

  const history = Array.isArray(row.tracking_history)
    ? row.tracking_history.filter(
        (item): item is {
          action: string
          performedBy: string
          performedAt: string
          details?: string
        } => {
          if (!item || typeof item !== 'object') return false

          const value = item as Record<string, unknown>

          return (
            typeof value.action === 'string' &&
            typeof value.performedBy === 'string' &&
            typeof value.performedAt === 'string'
          )
        }
      )
    : []

  const assignedTo = asStringArray(row.assigned_to)
  const reviewedBy = asStringArray(row.reviewed_by)

  const tracking: InstitutionDocument['tracking'] = {
    status,
    currentStage,
    assignedTo,
    reviewedBy,
    approvedBy: row.approved_by || undefined,
    approvedAt: row.approved_at || null,
    archivedBy: row.archived_by || undefined,
    archivedAt: row.archived_at || null,
    ocrApprovedBy: undefined,
    ocrApprovedAt: null,
    history,
  }

  return {
    id: row.id,
    fileName: row.file_name,
    fileType: row.file_type || '',
    fileSize: Number(row.file_size || 0),
    storagePath: row.storage_path || '',
    fileUrl: '',
    uploadedBy: row.uploaded_by_name || row.uploaded_by || '',
    uploadedByUid: row.uploaded_by || '',
    uploadedAt:
      row.uploaded_at ||
      new Date().toISOString(),
    updatedAt:
      row.updated_at ||
      row.uploaded_at ||
      new Date().toISOString(),

    departmentId: row.department_id || '',

    currentVersion: 1,

    isPublic: false,

    metadata: {
      ...metadata,
      title,
      category,
      department,
      documentType,
      sourceOffice,
      author,
      tags: asStringArray(metadata.tags),
    },

    extractedText: row.extracted_text || '',

    ocrProcessed: Boolean(row.ocr_processed),

    ocrConfidence: Number(row.ocr_confidence || 0),

    ocrProcessedAt: null,

    status,

    currentStage,

    assignedTo,

    reviewedBy,

    approvedBy: row.approved_by || undefined,

    approvedAt: row.approved_at || null,

    archivedBy: row.archived_by || undefined,

    archivedAt: row.archived_at || null,


    ocrApprovedBy: undefined,

    ocrApprovedAt: null,

    tracking,

    tracking_history: [tracking],

    sharedWith: asStringArray(row.shared_with),

    versions: Array.isArray(row.versions)
      ? row.versions
      : [],

    staffFileUrl: undefined,

    adminFileUrl: undefined,
  }
}

export default function PendingDocumentVerification() {
  const { userProfile } = useAuthContext()

  const [documents, setDocuments] = useState<InstitutionDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  useEffect(() => {
    if (!userProfile) {
      setDocuments([])
      setLoading(false)
      return
    }

    const departmentId = normalizeDepartmentId(
      userProfile.department || 'general'
    )

    const adminUid = userProfile.uid

    let active = true

    const loadDocuments = async () => {
      setLoading(true)

      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .eq('status', 'Pending Verification')
        .order('uploaded_at', { ascending: false })

      if (!active) return

      if (error) {
        console.error(
          'Pending verification docs error:',
          error
        )

        setDocuments([])
        setLoading(false)
        return
      }

      const nextDocs = (
        (data || []) as SupabaseDocumentRow[]
      )
        .map(mapSupabaseDocument)
        .filter(
          (doc) =>
            doc.tracking.status ===
            'Pending Verification'
        )
        .filter((doc) => {
          const docDepartmentId =
            normalizeDepartmentId(
              doc.departmentId ||
                asString(doc.metadata?.department) ||
                'general'
            )

          const assignedTo =
            doc.tracking?.assignedTo ?? []

          return (
            docDepartmentId === departmentId ||
            assignedTo.includes(adminUid)
          )
        })

      setDocuments(nextDocs)
      setLoading(false)

      setSelectedId((currentSelectedId) => {
        if (
          currentSelectedId &&
          nextDocs.some(
            (doc) => doc.id === currentSelectedId
          )
        ) {
          return currentSelectedId
        }

        return nextDocs[0]?.id ?? null
      })
    }

    void loadDocuments()

    const channel = supabase
      .channel(
        `pending-document-verification-${adminUid}`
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
        }
      )
      .subscribe()

    return () => {
      active = false
      void supabase.removeChannel(channel)
    }
  }, [userProfile])

  const selectedDoc = useMemo(
    () =>
      documents.find(
        (doc) => doc.id === selectedId
      ) ??
      documents[0] ??
      null,
    [documents, selectedId]
  )

  const classification = useMemo(() => {
    if (!selectedDoc) return null

    const metadataInput = {
      title:
        selectedDoc.metadata.title ||
        selectedDoc.fileName ||
        '',

      category:
        selectedDoc.metadata.category || '',

      department:
        selectedDoc.metadata.department || '',

      documentType:
        selectedDoc.metadata.documentType || '',

      sourceOffice:
        selectedDoc.metadata.sourceOffice ||
        selectedDoc.metadata.department ||
        '',

      sender:
        selectedDoc.metadata.author ||
        selectedDoc.uploadedBy ||
        '',

      keywords:
        selectedDoc.metadata.tags || [],

      tags:
        selectedDoc.metadata.tags || [],

      author:
        selectedDoc.metadata.author ||
        selectedDoc.uploadedBy ||
        '',
    }

    return classifyDocument(
      metadataInput,
      selectedDoc.extractedText || '',
      DEPARTMENT_KEYWORDS
    )
  }, [selectedDoc])

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-600 dark:text-amber-300">
              Verification queue
            </p>

            <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
              Pending Document Verification
            </h1>
          </div>

          <div className="flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-200">
            <ShieldCheck className="h-3.5 w-3.5" />

            {documents.length} awaiting review
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-[260px] items-center justify-center rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300">
              <Loader2 className="h-5 w-5 animate-spin" />

              Loading pending documents...
            </div>
          </div>
        ) : documents.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <Clock3 className="mx-auto h-12 w-12 text-slate-400" />

            <h2 className="mt-4 text-xl font-semibold text-slate-800 dark:text-slate-100">
              No pending documents
            </h2>

            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              There are currently no documents waiting
              for admin verification in this department.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
            <aside className="rounded-[28px] border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                <FileText className="h-4 w-4 text-amber-500" />

                Queue
              </div>

              <div className="space-y-3">
                {documents.map((doc) => (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() =>
                      setSelectedId(doc.id)
                    }
                    className={`w-full rounded-2xl border p-3 text-left transition ${
                      selectedDoc?.id === doc.id
                        ? 'border-amber-400 bg-amber-50 dark:border-amber-500 dark:bg-amber-500/10'
                        : 'border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {getDisplayName(doc)}
                        </p>
                        {getSecondaryTitle(doc) && (
                          <p className="mt-1 truncate text-xs text-slate-500">
                            OCR title: {getSecondaryTitle(doc)}
                          </p>
                        )}

                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {doc.metadata.category ||
                            'General'}
                        </p>
                      </div>

                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700 dark:bg-amber-500/15 dark:text-amber-200">
                        Pending
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <UserRound className="h-3.5 w-3.5" />

                      <span className="truncate">
                        {doc.uploadedBy ||
                          'Unknown staff'}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </aside>

            {selectedDoc && classification && (
              <AdminClassificationReview
                document={selectedDoc}
                classification={classification}
                onCompleted={() => {
                  setSelectedId(null)
                }}
              />
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  )
}