import { supabase } from './config'
import { normalizeDepartmentId } from '../utils/department'
import { getDisplayName } from '../utils/fileNames'
import { escapeSearchTerm } from '../utils/searchTerms'

const TABLE_NAME = 'documents'

export const DOCUMENT_STATUS_LABELS = {
  PENDING_VERIFICATION: 'Pending Verification',
  RETURNED_FOR_CORRECTION: 'Returned for Correction',
  VERIFIED: 'Verified',
  ARCHIVED: 'Archived',
} as const

export type DocumentStatusLabel =
  (typeof DOCUMENT_STATUS_LABELS)[keyof typeof DOCUMENT_STATUS_LABELS]

export type DocumentStatus = 'draft' | DocumentStatusLabel | 'deleted'

export interface DocumentMetadata {
  title: string
  description?: string
  category: string
  tags: string[]
  department: string
  sourceOffice?: string
  documentType: string
  referenceNumber?: string
  dateIssued?: string
  author?: string
  recipient?: string
  priority?: 'low' | 'medium' | 'high' | 'urgent'
  extractedFields?: Record<string, unknown>
  [key: string]: unknown
}

export interface DocumentVersion {
  versionId: string
  versionNumber: number
  uploadedAt: string
  uploadedBy: string
  fileUrl: string
  storagePath: string
  fileSize: number
  fileType: string
  changeDescription?: string
}

export interface ClassificationSuggestion {
  label?: string
  category?: string
  score?: number
  confidence?: number
  [key: string]:
    | string
    | number
    | boolean
    | string[]
    | Record<string, unknown>
    | undefined
}

export interface TrackingEvent {
  action: string
  performedBy: string
  performedAt: string
  details?: string
}

export interface DocumentTracking {
  status: DocumentStatus
  currentStage: string
  history: TrackingEvent[]
  assignedTo?: string[]
  reviewedBy?: string[]
  approvedBy?: string
  approvedAt?: string | null
  archivedBy?: string
  archivedAt?: string | null
  ocrApprovedBy?: string
  ocrApprovedAt?: string | null
}

export type TrackingHistoryEntry = DocumentTracking

export interface InstitutionDocument {
  id: string
  firebase_doc_id?: string
  fileName: string
  fileType: string
  fileSize: number
  fileUrl: string
  storagePath: string
  fileHash?: string
  staffFileUrl?: string
  adminFileUrl?: string
  hasAdminFile?: boolean
  extractedText: string
  ocrConfidence: number
  ocrProcessed: boolean
  ocrProcessedAt?: string | null
  metadata: DocumentMetadata
  departmentId: string
  uploadedBy: string
  uploadedByUid: string
  uploadedAt: string
  updatedAt: string
  isPublic: boolean
  sharedWith: string[]
  status: string
  currentStage?: string
  assignedTo?: string[]
  reviewedBy?: string[]
  approvedBy?: string
  approvedAt?: string | null
  archivedBy?: string
  archivedAt?: string | null
  ocrApprovedBy?: string
  ocrApprovedAt?: string | null
  classificationSuggestions?:
    | ClassificationSuggestion
    | ClassificationSuggestion[]
    | Record<string, unknown>
  currentVersion: number
  versions: DocumentVersion[]
  tracking: DocumentTracking
  tracking_history: TrackingHistoryEntry[]
}

export interface CreateDocumentInput {
  fileName: string
  fileType: string
  fileSize: number
  fileUrl: string
  storagePath: string
  fileHash?: string
  staffFileUrl?: string
  adminFileUrl?: string
  extractedText: string
  ocrConfidence: number
  ocrProcessed?: boolean
  ocrProcessedAt?: string | null
  metadata: DocumentMetadata
  departmentId: string
  uploadedBy: string
  uploadedByUid: string
  status?: string
  isPublic?: boolean
  sharedWith?: string[]
  classificationSuggestions?:
    | ClassificationSuggestion
    | ClassificationSuggestion[]
    | Record<string, unknown>
  tracking?: {
    status?: string
    currentStage?: string
    history?: TrackingEvent[]
  }
}

interface DocumentDatabaseRow {
  id: string
  firebase_doc_id?: string | null
  file_name: string
  file_type: string
  file_size: number
  file_url: string
  storage_path: string
  file_hash?: string | null
  staff_file_url?: string | null
  admin_file_url?: string | null
  extracted_text: string | null
  ocr_confidence: number | null
  ocr_processed: boolean | null
  ocr_processed_at?: string | null
  metadata: DocumentMetadata | null
  department_id: string
  uploaded_by: string
  uploaded_by_uid: string
  uploaded_at: string
  updated_at: string
  is_public: boolean
  shared_with: string[] | null
  status: string
  current_stage?: string | null
  assigned_to?: string[] | null
  reviewed_by?: string[] | null
  approved_by?: string | null
  approved_at?: string | null
  archived_by?: string | null
  archived_at?: string | null
  ocr_approved_by?: string | null
  ocr_approved_at?: string | null
  classification_suggestions:
    | ClassificationSuggestion
    | ClassificationSuggestion[]
    | Record<string, unknown>
    | null
  current_version: number
  versions: DocumentVersion[] | null
  tracking_history: unknown
}

function isTrackingEvent(value: unknown): value is TrackingEvent {
  if (!value || typeof value !== 'object') return false

  const entry = value as Record<string, unknown>

  return (
    typeof entry.action === 'string' &&
    typeof entry.performedBy === 'string' &&
    typeof entry.performedAt === 'string'
  )
}

function getTrackingHistory(value: unknown): TrackingEvent[] {
  if (!Array.isArray(value)) return []

  const events: TrackingEvent[] = []

  for (const entry of value) {
    if (isTrackingEvent(entry)) {
      events.push(entry)
      continue
    }

    if (entry && typeof entry === 'object') {
      const possibleHistory =
        (entry as Record<string, unknown>).history

      if (Array.isArray(possibleHistory)) {
        for (const nestedEntry of possibleHistory) {
          if (isTrackingEvent(nestedEntry)) {
            events.push(nestedEntry)
          }
        }
      }
    }
  }

  return events
}

function createInitialTrackingHistory(
  input: CreateDocumentInput,
  now: string,
): TrackingEvent[] {
  if (input.tracking?.history?.length) {
    return getTrackingHistory(input.tracking.history)
  }

  return [
    {
      action: 'document_created',
      performedBy: input.uploadedBy,
      performedAt: now,
      details:
        'Document uploaded by staff and submitted for admin verification.',
    },
  ]
}

function appendTrackingEvent(
  history: TrackingEvent[],
  event: TrackingEvent,
): TrackingEvent[] {
  return [...history, event]
}

function createInitialVersion(
  input: CreateDocumentInput,
  now: string,
): DocumentVersion {
  return {
    versionId: `${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 11)}`,
    versionNumber: 1,
    uploadedAt: now,
    uploadedBy: input.uploadedBy,
    fileUrl: '',
    storagePath: input.storagePath,
    fileSize: input.fileSize,
    fileType: input.fileType,
    changeDescription: 'Initial version',
  }
}

function normalizeAccessLevel(value: unknown): string {
  if (typeof value !== 'string') return ''

  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')

  switch (normalized) {
    case 'department':
    case 'department only':
      return 'department'
    case 'public':
    case 'general department':
    case 'general departments':
      return 'public'
    case 'private':
      return 'private'
    case 'confidential':
      return 'confidential'
    default:
      return ''
  }
}

function getClassificationSuggestionsObject(
  value: unknown,
): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return { ...(value as Record<string, unknown>) }
  }

  return {}
}

/**
 * Finds active Department Admins using normalized department IDs.
 */
async function findDepartmentAdmins(
  departmentId: string,
): Promise<string[]> {
  try {
    const normalizedDepartment = normalizeDepartmentId(departmentId)

    const { data, error } = await supabase
      .from('profiles')
      .select('id, firebase_uid, department')
      .eq('role', 'admin')
      .eq('status', 'active')

    if (error) {
      console.error(
        '[documents] Could not load department admins:',
        error,
      )
      return []
    }

    return (data || [])
      .filter(
        (profile) =>
          normalizeDepartmentId(
            String(profile.department || ''),
          ) === normalizedDepartment,
      )
      .map((admin) => admin.id || admin.firebase_uid)
      .filter((value): value is string => Boolean(value))
  } catch (error) {
    console.error(
      '[documents] Failed to find department admins:',
      error,
    )
    return []
  }
}

export async function createDocument(
  data: CreateDocumentInput,
): Promise<string> {
  const now = new Date().toISOString()
  const normalizedDeptId = normalizeDepartmentId(data.departmentId)
  const assignedTo = await findDepartmentAdmins(normalizedDeptId)
  const initialVersion = createInitialVersion(data, now)

  const metadata = { ...data.metadata }
  const classificationSuggestions =
    data.classificationSuggestions ?? {}

  const suggestionObject =
    getClassificationSuggestionsObject(classificationSuggestions)

  const metadataAccessLevel = normalizeAccessLevel(
    metadata.suggestedAccessLevel ?? metadata.accessLevel,
  )

  const suggestionAccessLevel = normalizeAccessLevel(
    suggestionObject.accessLevel,
  )

  const initialAccessLevel =
    metadataAccessLevel || suggestionAccessLevel

  if (initialAccessLevel) {
    metadata.suggestedAccessLevel = initialAccessLevel
    suggestionObject.accessLevel = initialAccessLevel
  }

  const normalizedFileHash = data.fileHash
    ? data.fileHash.trim().toLowerCase()
    : null

  const documentStatus =
    data.status ?? 'Pending Verification'

  // Resolve the uploader's actual role before applying
  // Admin-only automatic folder creation.
  const { data: uploaderProfile, error: profileError } =
    await supabase
      .from('profiles')
      .select('id, full_name, role')
      .eq('id', data.uploadedByUid)
      .maybeSingle()

  if (profileError) {
    console.error(
      '[documents] Could not identify document uploader:',
      profileError,
    )
    throw profileError
  }

  const uploaderRole = String(
    uploaderProfile?.role ?? '',
  ).trim().toLowerCase()

  const isVerifiedAdminUpload =
    uploaderRole === 'admin' &&
    documentStatus === 'Verified'

  const folderName =
    typeof metadata.category === 'string'
      ? metadata.category.trim()
      : ''

  // Only Admin-owned verified documents are automatically
  // assigned to Admin-owned folders.
  let folderId: string | null = null
  let createdNewFolder = false

  if (isVerifiedAdminUpload) {
    if (!folderName) {
      throw new Error(
        'Cannot organize the Admin document because its category is empty.',
      )
    }

    const { data: existingFolders, error: folderLookupError } =
      await supabase
        .from('document_folders')
        .select('id, name')
        .eq('created_by', data.uploadedByUid)
        .eq('department_id', normalizedDeptId)
        .eq('is_deleted', false)

    if (folderLookupError) {
      console.error(
        '[documents] Failed to find active Admin folders:',
        folderLookupError,
      )
      throw folderLookupError
    }

    const matchingFolder = (existingFolders ?? []).find(
      (folder) =>
        String(folder.name ?? '').trim().toLowerCase() ===
        folderName.toLowerCase(),
    )

    if (matchingFolder) {
      folderId = matchingFolder.id
    } else {
      const { data: newFolder, error: folderCreateError } =
        await supabase
          .from('document_folders')
          .insert({
            name: folderName,
            department_id: normalizedDeptId,
            created_by: data.uploadedByUid,
            is_deleted: false,
          })
          .select('id')
          .single()

      if (folderCreateError) {
        console.error(
          '[documents] Failed to create Admin folder:',
          folderCreateError,
        )
        throw folderCreateError
      }

      if (!newFolder?.id) {
        throw new Error(
          'Supabase did not return the newly created folder ID.',
        )
      }

      folderId = newFolder.id
      createdNewFolder = true
    }

    // Preserve the folder association in document metadata.
    metadata.folderId = folderId
  }

  const documentData = {
    file_name: data.fileName,
    file_type: data.fileType,
    file_size: data.fileSize,
    file_url: '',
    storage_path: data.storagePath,
    file_hash: normalizedFileHash,
    staff_file_url: null,
    admin_file_url: null,
    extracted_text: data.extractedText || '',
    ocr_confidence: data.ocrConfidence ?? 0,
    ocr_processed: data.ocrProcessed ?? true,
    ocr_processed_at: data.ocrProcessedAt ?? now,
    metadata,
    department_id: normalizedDeptId,
    uploaded_by: data.uploadedBy,
    uploaded_by_uid: data.uploadedByUid,
    uploaded_at: now,
    updated_at: now,
    is_public:
      initialAccessLevel === 'public'
        ? true
        : data.isPublic ?? false,
    shared_with: data.sharedWith ?? [],
    status: documentStatus,
    current_stage:
      data.tracking?.currentStage ??
      'awaiting_admin_confirmation',
    assigned_to: assignedTo,
    reviewed_by: [],
    approved_by: null,
    approved_at: null,
    archived_by: null,
    archived_at: null,
    ocr_approved_by: null,
    ocr_approved_at: null,
    classification_suggestions: initialAccessLevel
      ? suggestionObject
      : classificationSuggestions,
    current_version: 1,
    versions: [initialVersion],
    tracking_history: createInitialTrackingHistory(data, now),
  }

  const { data: result, error } = await supabase
    .from(TABLE_NAME)
    .insert(documentData)
    .select('id')
    .single()

  if (error || !result?.id) {
    console.error(
      '[documents] Error creating document:',
      error,
    )

    // Clean up a folder created for this upload only if
    // no other document has become associated with it.
    if (createdNewFolder && folderId) {
      const { data: associatedDocuments, error: checkError } =
        await supabase
          .from(TABLE_NAME)
          .select('id')
          .eq('metadata->>folderId', folderId)
          .limit(1)

      if (!checkError && !associatedDocuments?.length) {
        const { error: cleanupError } = await supabase
          .from('document_folders')
          .delete()
          .eq('id', folderId)
          .eq('created_by', data.uploadedByUid)

        if (cleanupError) {
          console.warn(
            '[documents] Failed to clean up unused folder:',
            cleanupError,
          )
        }
      }
    }

    throw error ??
      new Error(
        'Supabase did not return the created document ID.',
      )
  }

  // Audit log: preserve existing document-submission logging.
  try {
    const actorName =
      uploaderProfile?.full_name?.trim() || data.uploadedBy

    const actorRole =
      uploaderRole === 'admin'
        ? 'Admin'
        : uploaderRole === 'staff'
          ? 'Staff'
          : uploaderRole === 'super-admin' ||
              uploaderRole === 'super_admin'
            ? 'Super Admin'
            : 'Unknown'

    const { error: auditError } = await supabase
      .from('audit_logs')
      .insert({
        action: 'Document Submitted',
        actor: actorName,
        target: data.fileName,
        category: 'Document Submission',
        document_id: result.id,
        document_name: data.fileName,
        submitted_by: actorName,
        submitted_by_name: actorName,
        department: normalizedDeptId,
        submission_time: now,
        timestamp: now,
        metadata: {
          fileName: data.fileName,
          actorUserId: data.uploadedByUid,
          userName: actorName,
          userRole: actorRole,
          folderId,
          details: isVerifiedAdminUpload
            ? 'Document uploaded and verified directly by Admin.'
            : 'Document submitted for department admin verification.',
        },
      })

    if (auditError) {
      console.warn(
        '[documents] Audit log insert failed:',
        auditError,
      )
    }
  } catch (auditError) {
    console.warn(
      '[documents] Audit log exception:',
      auditError,
    )
  }

  // Notify Department Admins only for documents that
  // actually require verification.
  if (
    documentStatus === 'Pending Verification' &&
    assignedTo.length > 0
  ) {
    const documentName = getDisplayName({
      fileName: data.fileName,
    })

    const notificationRows = assignedTo.map((adminId) => ({
      user_id: adminId,
      type: 'pending_document',
      title: 'New Document Submitted',
      message: `${data.uploadedBy} submitted "${documentName}" for verification.`,
      document_id: result.id,
      document_title: documentName,
      read: false,
      created_at: now,
    }))

    try {
      const { error: notificationError } = await supabase
        .from('notifications')
        .insert(notificationRows)

      if (notificationError) {
        console.error(
          '[documents] Failed to notify Department Admins:',
          {
            message: notificationError.message,
            code: notificationError.code,
            details: notificationError.details,
            hint: notificationError.hint,
            documentId: result.id,
            assignedTo,
          },
        )
      } else {
        console.log(
          '[documents] Department Admin notifications created:',
          {
            documentId: result.id,
            recipients: assignedTo,
          },
        )
      }
    } catch (notificationError) {
      console.error(
        '[documents] Unexpected Admin notification error:',
        notificationError,
      )
    }
  } else if (
    documentStatus === 'Pending Verification' &&
    assignedTo.length === 0
  ) {
    console.warn(
      '[documents] No active Department Admin found for document:',
      {
        documentId: result.id,
        department: normalizedDeptId,
      },
    )
  }

  console.log('[documents] Document created:', result.id)

  if (isVerifiedAdminUpload) {
    console.log(
      '[documents] Admin document assigned to folder:',
      {
        documentId: result.id,
        folderId,
        folderName,
        createdNewFolder,
      },
    )
  }

  return result.id
}

export async function getDocument(
  docId: string,
): Promise<InstitutionDocument | null> {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('*')
    .eq('id', docId)
    .maybeSingle()

  if (error) {
    console.error('[documents] Error getting document:', error)
    throw error
  }

  return data
    ? transformToInstitutionDocument(
        data as unknown as DocumentDatabaseRow,
      )
    : null
}

export async function getDepartmentDocuments(
  departmentId: string,
): Promise<InstitutionDocument[]> {
  const normalizedDeptId = normalizeDepartmentId(departmentId)

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('*')
    .eq('department_id', normalizedDeptId)
    .order('uploaded_at', { ascending: false })

  if (error) {
    console.error(
      '[documents] Error getting department documents:',
      error,
    )
    throw error
  }

  return (data || []).map((row) =>
    transformToInstitutionDocument(
      row as unknown as DocumentDatabaseRow,
    ),
  )
}

export async function getUserDocuments(
  userId: string,
  departmentId?: string,
  includeExtractedText = true,
): Promise<InstitutionDocument[]> {
  if (!userId.trim()) return []

  const normalizedDepartment = departmentId
    ? normalizeDepartmentId(departmentId)
    : ''

  const visibilityConditions = [
    // Staff can continue seeing their own documents,
    // regardless of verification status.
    `uploaded_by_uid.eq.${userId}`,

    // General Institution documents remain available
    // only when verified.
    'and(status.eq.Verified,is_public.eq.true)',

    // Preserve existing public Trash visibility.
    'and(status.eq.deleted,current_stage.eq.in_trash,is_public.eq.true)',
  ]

  if (normalizedDepartment) {
    visibilityConditions.push(
      // Allow department documents awaiting OCR
      // correction approval to remain visible.
      `and(status.in.("Verified","Pending Verification"),department_id.eq.${normalizedDepartment})`,

      // Preserve existing department Trash visibility.
      `and(status.eq.deleted,current_stage.eq.in_trash,department_id.eq.${normalizedDepartment})`,
    )
  }

  // Preserve existing Department Access grants.
  const grantedDepartments = new Set<string>()

  if (normalizedDepartment) {
    const { data: assignments, error: accessError } =
      await supabase
        .from('department_assignments')
        .select(
          'requesting_department, target_department, permission, status',
        )
        .eq('status', 'Active')
        .eq('permission', 'view')

    if (accessError) {
      console.warn(
        '[documents] Department Access lookup failed:',
        accessError,
      )
    } else {
      for (const assignment of assignments ?? []) {
        const requestingDepartment = normalizeDepartmentId(
          String(assignment.requesting_department ?? ''),
        )

        const targetDepartment = normalizeDepartmentId(
          String(assignment.target_department ?? ''),
        )

        if (
          requestingDepartment === normalizedDepartment &&
          targetDepartment &&
          targetDepartment !== normalizedDepartment
        ) {
          grantedDepartments.add(targetDepartment)
        }
      }
    }
  }

  // Cross-department access remains Verified-only.
  for (const targetDepartment of grantedDepartments) {
    visibilityConditions.push(
      `and(status.eq.Verified,department_id.eq.${targetDepartment})`,
    )
  }

  const selectedColumns = includeExtractedText
    ? '*'
    : SEARCH_DOCUMENT_COLUMNS

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select(selectedColumns)
    .or(visibilityConditions.join(','))
    .order('uploaded_at', { ascending: false })

  if (error) {
    console.error(
      '[documents] Error getting user-visible documents:',
      error,
    )
    throw error
  }

  return (data ?? []).map((row) =>
    transformToInstitutionDocument(
      row as unknown as DocumentDatabaseRow,
    ),
  )
}

export async function getAssignedDocuments(
  userId: string,
): Promise<InstitutionDocument[]> {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('*')
    .contains('assigned_to', [userId])
    .order('uploaded_at', { ascending: false })

  if (error) {
    console.error(
      '[documents] Error getting assigned documents:',
      error,
    )
    throw error
  }

  return (data || []).map((row) =>
    transformToInstitutionDocument(
      row as unknown as DocumentDatabaseRow,
    ),
  )
}

export async function getDocumentsByStatus(
  status: string,
): Promise<InstitutionDocument[]> {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('*')
    .eq('status', status)
    .order('uploaded_at', { ascending: false })

  if (error) {
    console.error(
      '[documents] Error getting documents by status:',
      error,
    )
    throw error
  }

  return (data || []).map((row) =>
    transformToInstitutionDocument(
      row as unknown as DocumentDatabaseRow,
    ),
  )
}

export const SEARCH_DOCUMENT_COLUMNS = [
  'id',
  'file_name',
  'file_type',
  'file_size',
  'storage_path',
  'admin_file_url',
  'uploaded_at',
  'updated_at',
  'department_id',
  'status',
  'ocr_processed',
  'metadata',
].join(', ')

export interface SearchDocumentsOptions {
  page?: number
  pageSize?: number
  matchAllTerms?: boolean
  status?: string
  ocrOnly?: boolean
  dateFrom?: string
  dateTo?: string
  departmentId?: string
  format?: 'PDF' | 'JPG / JPEG' | 'PNG'
  staffUserId?: string
  staffDepartmentId?: string
}

export interface SearchDocumentsPage {
  documents: InstitutionDocument[]
  total: number
  page: number
  pageSize: number
}

function toLocalDateBoundary(value: string, endOfDay: boolean): string | undefined {
  if (!value) return undefined

  const parsed = new Date(
    `${value}T${endOfDay ? '23:59:59.999' : '00:00:00'}`,
  )

  return Number.isNaN(parsed.getTime())
    ? undefined
    : parsed.toISOString()
}

export async function searchDocuments(
  searchQuery: string,
  options: SearchDocumentsOptions = {},
): Promise<SearchDocumentsPage> {
  const page = Math.max(1, Math.floor(options.page ?? 1))
  const pageSize = Math.min(
    100,
    Math.max(1, Math.floor(options.pageSize ?? 10)),
  )

  let request = supabase
    .from(TABLE_NAME)
    .select(SEARCH_DOCUMENT_COLUMNS, { count: 'exact' })
    .order('uploaded_at', { ascending: false })

  const trimmedSearchQuery = searchQuery.trim()
  const terms = options.matchAllTerms
    ? trimmedSearchQuery.split(/\s+/).filter(Boolean)
    : trimmedSearchQuery
      ? [trimmedSearchQuery]
      : []

  for (const rawTerm of terms) {
    const term = escapeSearchTerm(rawTerm)
    request = request.or(
      [
        `extracted_text.ilike.%${term}%`,
        `file_name.ilike.%${term}%`,
        `department_id.ilike.%${term}%`,
        `metadata->>title.ilike.%${term}%`,
        `metadata->>subject.ilike.%${term}%`,
        `metadata->>referenceNumber.ilike.%${term}%`,
        `metadata->>memorandumNo.ilike.%${term}%`,
        `metadata->>communicationNo.ilike.%${term}%`,
        `metadata->>sender.ilike.%${term}%`,
        `metadata->>from.ilike.%${term}%`,
        `metadata->>sourceOffice.ilike.%${term}%`,
        `metadata->>author.ilike.%${term}%`,
        `metadata->>recipient.ilike.%${term}%`,
        `metadata->>category.ilike.%${term}%`,
        `metadata->>documentType.ilike.%${term}%`,
        `metadata->>tags.ilike.%${term}%`,
        `metadata->extractedFields->>subject.ilike.%${term}%`,
        `metadata->extractedFields->>referenceNumber.ilike.%${term}%`,
        `metadata->extractedFields->>memorandumNo.ilike.%${term}%`,
        `metadata->extractedFields->>author.ilike.%${term}%`,
        `metadata->extractedFields->>from.ilike.%${term}%`,
        `metadata->extractedFields->>to.ilike.%${term}%`,
      ].join(','),
    )
  }

  if (options.status && options.status !== 'all') {
    request = request.eq('status', options.status)
  }

  if (options.ocrOnly) {
    request = request.eq('ocr_processed', true)
  }

  if (options.departmentId) {
    request = request.eq('department_id', options.departmentId)
  }

  const from = toLocalDateBoundary(options.dateFrom ?? '', false)
  const to = toLocalDateBoundary(options.dateTo ?? '', true)

  if (from) request = request.gte('uploaded_at', from)
  if (to) request = request.lte('uploaded_at', to)

  if (options.format === 'PDF') {
    request = request.or(
      'file_name.ilike.%.pdf,file_type.eq.application/pdf',
    )
  } else if (options.format === 'JPG / JPEG') {
    request = request.or(
      'file_name.ilike.%.jpg,file_name.ilike.%.jpeg,file_type.eq.image/jpeg',
    )
  } else if (options.format === 'PNG') {
    request = request.or(
      'file_name.ilike.%.png,file_type.eq.image/png',
    )
  }

  if (options.staffUserId) {
    const normalizedDepartment = options.staffDepartmentId
      ? normalizeDepartmentId(options.staffDepartmentId)
      : ''
    const visibilityConditions = [
      `uploaded_by_uid.eq.${options.staffUserId}`,
      'and(status.eq.Verified,is_public.eq.true)',
      'and(status.eq.deleted,current_stage.eq.in_trash,is_public.eq.true)',
    ]

    if (normalizedDepartment) {
      visibilityConditions.push(
        `and(status.in.("Verified","Pending Verification"),department_id.eq.${normalizedDepartment})`,
        `and(status.eq.deleted,current_stage.eq.in_trash,department_id.eq.${normalizedDepartment})`,
      )

      const { data: assignments, error: assignmentError } =
        await supabase
          .from('department_assignments')
          .select(
            'requesting_department, target_department, permission, status',
          )
          .eq('status', 'Active')
          .eq('permission', 'view')

      if (assignmentError) {
        console.warn(
          '[documents] Department Access lookup failed during search:',
          assignmentError,
        )
      } else {
        for (const assignment of assignments ?? []) {
          const requestingDepartment = normalizeDepartmentId(
            String(assignment.requesting_department ?? ''),
          )
          const targetDepartment = normalizeDepartmentId(
            String(assignment.target_department ?? ''),
          )

          if (
            requestingDepartment === normalizedDepartment &&
            targetDepartment &&
            targetDepartment !== normalizedDepartment
          ) {
            visibilityConditions.push(
              `and(status.eq.Verified,department_id.eq.${targetDepartment})`,
            )
          }
        }
      }
    }

    request = request.or(visibilityConditions.join(','))
  }

  const { data, error, count } = await request.range(
    (page - 1) * pageSize,
    page * pageSize - 1,
  )

  if (error) {
    console.error('[documents] Error searching documents:', error)
    throw error
  }

  return {
    documents: (data ?? []).map(row =>
      transformToInstitutionDocument(
        row as unknown as DocumentDatabaseRow,
      ),
    ),
    total: count ?? 0,
    page,
    pageSize,
  }
}

export async function updateDocumentMetadata(
  docId: string,
  metadata: Partial<DocumentMetadata>,
  userId: string,
  userName?: string,
): Promise<void> {
  const { data: existing, error: fetchError } = await supabase
    .from(TABLE_NAME)
    .select(
      'id, metadata, tracking_history, classification_suggestions, is_public',
    )
    .eq('id', docId)
    .single()

  if (fetchError) {
    console.error(
      '[documents] Error loading metadata before update:',
      fetchError,
    )
    throw fetchError
  }

  if (!existing) {
    throw new Error(`Document not found: ${docId}`)
  }

  const now = new Date().toISOString()

  const existingMetadata =
    (existing.metadata || {}) as DocumentMetadata

  const existingFields =
    existingMetadata.extractedFields &&
    typeof existingMetadata.extractedFields === 'object' &&
    !Array.isArray(existingMetadata.extractedFields)
      ? existingMetadata.extractedFields
      : {}

  const incomingFields =
    metadata.extractedFields &&
    typeof metadata.extractedFields === 'object' &&
    !Array.isArray(metadata.extractedFields)
      ? metadata.extractedFields
      : {}

  const mergedMetadata: DocumentMetadata = {
    ...existingMetadata,
    ...metadata,
    ...(metadata.extractedFields !== undefined
      ? {
          extractedFields: {
            ...existingFields,
            ...incomingFields,
          },
        }
      : {}),
  } as DocumentMetadata

  const updateData: Record<string, unknown> = {
    metadata: mergedMetadata,
    updated_at: now,
  }

  const hasSuggestedAccessLevel =
    Object.prototype.hasOwnProperty.call(
      metadata,
      'suggestedAccessLevel',
    )

  const hasAccessLevel =
    Object.prototype.hasOwnProperty.call(
      metadata,
      'accessLevel',
    )

  if (hasSuggestedAccessLevel || hasAccessLevel) {
    const rawAccessLevel = hasSuggestedAccessLevel
      ? metadata.suggestedAccessLevel
      : metadata.accessLevel

    const storedAccessLevel =
      normalizeAccessLevel(rawAccessLevel)

    mergedMetadata.suggestedAccessLevel = storedAccessLevel

    const suggestionsObject =
      getClassificationSuggestionsObject(
        existing.classification_suggestions,
      )

    suggestionsObject.accessLevel = storedAccessLevel

    updateData.metadata = mergedMetadata
    updateData.classification_suggestions = suggestionsObject
    updateData.is_public = storedAccessLevel === 'public'
  }

  const history =
    getTrackingHistory(existing.tracking_history)

  updateData.tracking_history = appendTrackingEvent(
    history,
    {
      action: 'metadata_updated',
      performedBy: userName || userId,
      performedAt: now,
      details: 'Document metadata updated.',
    },
  )

  const { data: updated, error: updateError } =
    await supabase
      .from(TABLE_NAME)
      .update(updateData)
      .eq('id', docId)
      .select(
        'id, metadata, classification_suggestions, is_public, updated_at',
      )
      .maybeSingle()

  if (updateError) {
    console.error(
      '[documents] Error updating metadata:',
      updateError,
    )
    throw updateError
  }

  if (!updated) {
    throw new Error(
      'Metadata was not saved. Supabase returned no updated row. Check the document ID and UPDATE/SELECT permissions.',
    )
  }

  console.log(
    '[documents] Metadata save confirmed:',
    {
      id: updated.id,
      updatedAt: updated.updated_at,
      accessLevel:
        getClassificationSuggestionsObject(
          updated.classification_suggestions,
        ).accessLevel,
      isPublic: updated.is_public,
    },
  )
}

export async function updateDocumentExtractedText(
  docId: string,
  extractedText: string,
  userId: string,
  userName?: string,
): Promise<void> {
  const { data: existing, error: fetchError } =
    await supabase
      .from(TABLE_NAME)
      .select('id, tracking_history')
      .eq('id', docId)
      .single()

  if (fetchError) {
    console.error(
      '[documents] Error loading document before OCR text update:',
      fetchError,
    )
    throw fetchError
  }

  if (!existing) {
    throw new Error(`Document not found: ${docId}`)
  }

  const now = new Date().toISOString()
  const history =
    getTrackingHistory(existing.tracking_history)

  const { data: updated, error: updateError } =
    await supabase
      .from(TABLE_NAME)
      .update({
        extracted_text: extractedText,
        updated_at: now,
        tracking_history: appendTrackingEvent(
          history,
          {
            action: 'ocr_text_updated',
            performedBy: userName || userId,
            performedAt: now,
            details:
              'Staff corrected the OCR-extracted text.',
          },
        ),
      })
      .eq('id', docId)
      .select(
        'id, extracted_text, updated_at',
      )
      .maybeSingle()

  if (updateError) {
    console.error(
      '[documents] Error updating OCR extracted text:',
      updateError,
    )
    throw updateError
  }

  if (!updated) {
    throw new Error(
      'OCR text was not saved. Supabase returned no updated row. Check the document ID and permissions.',
    )
  }

  console.log(
    '[documents] OCR text save confirmed:',
    updated.id,
    updated.updated_at,
  )
}

// ============================================================
// DOCUMENT STATUS UPDATE
// ============================================================

export async function updateDocumentStatus(
  docId: string,
  status: string,
  stage: string,
  userId: string,
  userName?: string,
  details?: string,
): Promise<void> {
  const now = new Date().toISOString()

  // ============================================================
  // LOAD EXISTING DOCUMENT
  // ============================================================

  const { data: existing, error: fetchError } = await supabase
    .from(TABLE_NAME)
    .select(
      'id, status, tracking_history, metadata, file_name, uploaded_by_uid, assigned_to, department_id',
    )
    .eq('id', docId)
    .single()

  if (fetchError) {
    console.error(
      '[documents] Error loading document before status update:',
      fetchError,
    )
    throw fetchError
  }

  if (!existing) {
    throw new Error(`Document not found: ${docId}`)
  }

  const previousStatus = existing.status
  const statusChanged = previousStatus !== status

  const history = getTrackingHistory(existing.tracking_history)

  // ============================================================
  // PREPARE STATUS UPDATE
  // ============================================================

  const updateData: Record<string, unknown> = {
    status,
    current_stage: stage,
    updated_at: now,
    tracking_history: appendTrackingEvent(history, {
      action: `status_changed_to_${status}`,
      performedBy: userName || userId,
      performedAt: now,
      details: details || `Status changed to ${status}`,
    }),
  }

  if (status === 'Verified') {
    updateData.approved_by = userId
    updateData.approved_at = now
  }

  if (status === 'Archived') {
    updateData.archived_by = userName || userId
    updateData.archived_at = now
  }

  // ============================================================
  // SAVE STATUS
  // ============================================================

  let updateQuery = supabase
    .from(TABLE_NAME)
    .update(updateData)
    .eq('id', docId)

  if (statusChanged) {
    updateQuery = updateQuery.eq('status', previousStatus)
  }

  const { data: updated, error: updateError } = await updateQuery
    .select('id, status')
    .maybeSingle()

  if (updateError) {
    console.error(
      '[documents] Error updating document status:',
      {
        message: updateError.message,
        code: updateError.code,
        details: updateError.details,
        hint: updateError.hint,
      },
    )

    throw updateError
  }

  if (!updated) {
    throw new Error(
      'Document status was not updated. The status may have changed or access was denied.',
    )
  }

  console.log('[documents] Status update confirmed:', {
    documentId: docId,
    previousStatus,
    newStatus: updated.status,
  })

  // ============================================================
  // ADMIN APPROVAL / REJECTION
  // ============================================================

  const isVerified = status === 'Verified'
  const isReturned = status === 'Returned for Correction'
  const isAdminDecision = isVerified || isReturned

  // A resubmission is specifically a returned document being
  // confirmed again by its original Staff uploader, not an
  // initial OCR confirmation.
  const isResubmission =
    previousStatus === 'Returned for Correction' &&
    status === 'Pending Verification' &&
    stage === 'staff_ocr_confirmed' &&
    existing.uploaded_by_uid === userId

  if (isResubmission && statusChanged) {
    const documentName =
      (existing.metadata as DocumentMetadata | null)?.title?.trim() ||
      existing.file_name ||
      'Unknown Document'

    // Notify only active admins who are BOTH assigned to this
    // document and in the document's own department.
    const assignedAdminIds: string[] = Array.isArray(
      existing.assigned_to,
    )
      ? existing.assigned_to.filter(
          (id: unknown): id is string =>
            typeof id === 'string' && id.length > 0,
        )
      : []

    try {
      const departmentAdminIds = await findDepartmentAdmins(
        existing.department_id || '',
      )

      const eligibleAdminIds = [
        ...new Set(assignedAdminIds),
      ].filter((id) => departmentAdminIds.includes(id))

      if (eligibleAdminIds.length === 0) {
        console.warn(
          '[documents] Resubmission notification skipped: no matching assigned Department Admin.',
          {
            documentId: docId,
            assignedAdminIds,
          },
        )
      } else {
        const notificationRows = eligibleAdminIds.map(
          (adminId) => ({
            user_id: adminId,
            type: 'resubmitted',
            title: 'Document Corrected and Resubmitted',
            message: `${userName || userId} corrected and resubmitted "${documentName}" for verification.`,
            document_id: docId,
            document_title: documentName,
            read: false,
            created_at: now,
          }),
        )

        const { error: notificationError } = await supabase
          .from('notifications')
          .insert(notificationRows)

        if (notificationError) {
          console.error(
            '[documents] Failed to create resubmission notifications:',
            {
              message: notificationError.message,
              code: notificationError.code,
              details: notificationError.details,
              hint: notificationError.hint,
              documentId: docId,
            },
          )
        } else {
          console.log(
            '[documents] Resubmission notifications created:',
            {
              documentId: docId,
              recipients: eligibleAdminIds,
            },
          )
        }
      }
    } catch (notificationError) {
      // The document status is already saved;
      // do not misreport it as failed.
      console.error(
        '[documents] Unexpected resubmission notification error:',
        notificationError,
      )
    }
  }

  // Restoring a document from Trash to a previously verified
  // or returned status is not a new Admin approval/rejection decision.
  if (!isAdminDecision || previousStatus === 'deleted') {
    return
  }

  const documentName =
    (existing.metadata as DocumentMetadata | null)?.title ||
    existing.file_name ||
    'Unknown Document'

  // Resolve the actor and recipient independently.
  // The uploader is the recipient of a return,
  // never automatically the person performing it.
  const getProfile = async (
    uid: string,
  ): Promise<Record<string, unknown> | null> => {
    if (!uid) return null

    const byId = await supabase
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle()

    if (!byId.error && byId.data) {
      return byId.data as Record<string, unknown>
    }

    const byFirebase = await supabase
      .from('profiles')
      .select('*')
      .eq('firebase_uid', uid)
      .maybeSingle()

    if (!byFirebase.error && byFirebase.data) {
      return byFirebase.data as Record<string, unknown>
    }

    return null
  }

  const profileName = (
    profile: Record<string, unknown> | null,
  ): string => {
    if (!profile) return ''

    for (const key of [
      'full_name',
      'fullName',
      'display_name',
      'name',
    ]) {
      const value = profile[key]

      if (typeof value === 'string' && value.trim()) {
        return value.trim()
      }
    }

    return ''
  }

  const [actorProfile, staffProfile] = await Promise.all([
    getProfile(userId),
    getProfile(existing.uploaded_by_uid || ''),
  ])

  const actorName =
    profileName(actorProfile) || userName || userId

  const actorRoleRaw = actorProfile?.role

  const actorRole =
    typeof actorRoleRaw === 'string' && actorRoleRaw.trim()
      ? actorRoleRaw.trim().toLowerCase() === 'admin'
        ? 'Admin'
        : actorRoleRaw.trim().toLowerCase() === 'staff'
          ? 'Staff'
          : actorRoleRaw.trim()
      : 'Unknown'

  const recipientName = profileName(staffProfile) || ''
  const recipientId = existing.uploaded_by_uid || ''

  const actionDetails = isReturned
    ? `Document returned for correction${recipientName ? ` to ${recipientName}` : ''}.${details?.trim() ? ` Reason: ${details.trim()}` : ''}`
    : details?.trim() ||
      'Document verified by department admin.'

  // ============================================================
  // AUDIT LOG
  // ============================================================

  // File name, actor identity, role, recipient and reason
  // are stored in supported columns and metadata JSON.
  if (statusChanged) {
    try {
      const { error: auditError } = await supabase
        .from('audit_logs')
        .insert({
          action: isVerified
            ? 'Document Approved'
            : 'Document Rejected',
          actor: actorName,
          target: existing.file_name || documentName,
          category: isVerified
            ? 'Document Approval'
            : 'Document Rejection',
          document_id: docId,
          document_name:
            existing.file_name || documentName,
          approved_by: userId,
          approved_by_name: actorName,
          approval_time: now,
          department: existing.department_id,
          timestamp: now,
          metadata: {
            fileName: existing.file_name,
            actorUserId: userId,
            userName: actorName,
            userRole: actorRole,
            recipientUserId: isReturned
              ? recipientId
              : null,
            recipientName: isReturned
              ? recipientName
              : null,
            recipientRole: isReturned
              ? 'Staff'
              : null,
            previousStatus,
            newStatus: status,
            details: actionDetails,
            returnReason: isReturned
              ? details?.trim() || ''
              : null,
          },
        })

      if (auditError) {
        console.warn(
          '[documents] Approval/rejection audit was rejected:',
          auditError,
        )
      }
    } catch (auditError) {
      console.warn(
        '[documents] Approval/rejection audit exception:',
        auditError,
      )
    }
  }

  // ============================================================
  // STAFF NOTIFICATION
  // ============================================================

  if (!statusChanged) {
    console.log(
      '[documents] Notification skipped: status did not change.',
    )
    return
  }

  const staffUserId = existing.uploaded_by_uid

  if (!staffUserId) {
    console.error(
      '[documents] Notification skipped: document has no staff owner.',
      docId,
    )
    return
  }

  if (staffUserId === userId) {
    console.log(
      '[documents] Notification skipped: staff initiated the status change.',
    )
    return
  }

  const notificationData = {
    user_id: staffUserId,
    type: isVerified ? 'approved' : 'rejected',
    title: isVerified
      ? 'Document Verified'
      : 'Document Returned for Correction',
    message: isVerified
      ? `Your document "${documentName}" has been verified by the Department Admin.`
      : `Your document "${documentName}" has been returned for correction. Please review the admin's remarks in Submitted Documents.`,
    document_id: docId,
    document_title: documentName,
    read: false,
    created_at: now,
  }

  try {
    const { error: notificationError } = await supabase
      .from('notifications')
      .insert(notificationData)

    if (notificationError) {
      console.error(
        '[documents] FAILED to create staff notification:',
        {
          message: notificationError.message,
          code: notificationError.code,
          details: notificationError.details,
          hint: notificationError.hint,
          documentId: docId,
          staffUserId,
        },
      )

      return
    }

    console.log(
      '[documents] Staff notification created successfully:',
      {
        documentId: docId,
        staffUserId,
        type: notificationData.type,
      },
    )
  } catch (notificationError) {
    console.error(
      '[documents] Unexpected staff notification error:',
      notificationError,
    )
  }
}

// ============================================================
// OCR CLASSIFICATION APPROVAL
// ============================================================

export async function approveOCRClassification(
  docId: string,
  userId: string,
  userName?: string,
): Promise<void> {
  const now = new Date().toISOString()

  const { data: existing, error: fetchError } = await supabase
    .from(TABLE_NAME)
    .select('id, tracking_history')
    .eq('id', docId)
    .single()

  if (fetchError) throw fetchError

  if (!existing) {
    throw new Error(`Document not found: ${docId}`)
  }

  const history = getTrackingHistory(
    existing.tracking_history,
  )

  const { data: updated, error } = await supabase
    .from(TABLE_NAME)
    .update({
      status: 'Pending Verification',
      ocr_approved_by: userId,
      ocr_approved_at: now,
      updated_at: now,
      tracking_history: appendTrackingEvent(history, {
        action: 'ocr_classification_approved',
        performedBy: userName || userId,
        performedAt: now,
        details:
          'OCR classification approved by admin.',
      }),
    })
    .eq('id', docId)
    .select('id')
    .maybeSingle()

  if (error) {
    console.error(
      '[documents] Error approving OCR classification:',
      error,
    )
    throw error
  }

  if (!updated) {
    throw new Error(
      'OCR classification approval was not saved.',
    )
  }
}

// ============================================================
// UPDATE DOCUMENT WITH OCR METADATA
// ============================================================

export async function updateDocumentWithOCRMetadata(
  docId: string,
  metadata: Record<string, unknown>,
  userId: string,
  userName?: string,
): Promise<void> {
  const { data: existing, error: fetchError } = await supabase
    .from(TABLE_NAME)
    .select(
      'id, metadata, tracking_history, classification_suggestions, is_public',
    )
    .eq('id', docId)
    .single()

  if (fetchError) throw fetchError

  if (!existing) {
    throw new Error(`Document not found: ${docId}`)
  }

  const now = new Date().toISOString()

  const currentMetadata =
    (existing.metadata || {}) as Record<string, unknown>

  const currentFields =
    currentMetadata.extractedFields &&
    typeof currentMetadata.extractedFields === 'object' &&
    !Array.isArray(currentMetadata.extractedFields)
      ? (currentMetadata.extractedFields as Record<
          string,
          unknown
        >)
      : {}

  const incomingFields =
    metadata.extractedFields &&
    typeof metadata.extractedFields === 'object' &&
    !Array.isArray(metadata.extractedFields)
      ? (metadata.extractedFields as Record<
          string,
          unknown
        >)
      : {}

  const mergedMetadata: Record<string, unknown> = {
    ...currentMetadata,
    ...metadata,
    ...(metadata.extractedFields !== undefined
      ? {
          extractedFields: {
            ...currentFields,
            ...incomingFields,
          },
        }
      : {}),
  }

  const updateData: Record<string, unknown> = {
    metadata: mergedMetadata,
    updated_at: now,
  }

  const hasSuggestedAccessLevel =
    Object.prototype.hasOwnProperty.call(
      metadata,
      'suggestedAccessLevel',
    )

  const hasAccessLevel =
    Object.prototype.hasOwnProperty.call(
      metadata,
      'accessLevel',
    )

  if (hasSuggestedAccessLevel || hasAccessLevel) {
    const rawAccessLevel = hasSuggestedAccessLevel
      ? metadata.suggestedAccessLevel
      : metadata.accessLevel

    const storedAccessLevel =
      normalizeAccessLevel(rawAccessLevel)

    mergedMetadata.suggestedAccessLevel =
      storedAccessLevel

    const suggestionsObject =
      getClassificationSuggestionsObject(
        existing.classification_suggestions,
      )

    suggestionsObject.accessLevel =
      storedAccessLevel

    updateData.metadata = mergedMetadata
    updateData.classification_suggestions =
      suggestionsObject
    updateData.is_public =
      storedAccessLevel === 'public'
  }

  const history = getTrackingHistory(
    existing.tracking_history,
  )

  updateData.tracking_history = appendTrackingEvent(
    history,
    {
      action: 'ocr_metadata_updated',
      performedBy: userName || userId,
      performedAt: now,
      details:
        'Document metadata updated from OCR classification.',
    },
  )

  const { data: updated, error } = await supabase
    .from(TABLE_NAME)
    .update(updateData)
    .eq('id', docId)
    .select('id')
    .maybeSingle()

  if (error) {
    console.error(
      '[documents] Error updating OCR metadata:',
      error,
    )
    throw error
  }

  if (!updated) {
    throw new Error('OCR metadata was not saved.')
  }
}

// ============================================================
// ARCHIVE DOCUMENT
// ============================================================

export async function archiveDocument(
  docId: string,
  archivedBy: string,
  archivedByName?: string,
): Promise<void> {
  const now = new Date().toISOString()

  const { data: existing, error: fetchError } = await supabase
    .from(TABLE_NAME)
    .select('id, tracking_history')
    .eq('id', docId)
    .single()

  if (fetchError) throw fetchError

  if (!existing) {
    throw new Error(`Document not found: ${docId}`)
  }

  const history = getTrackingHistory(existing.tracking_history)

  const { data: updated, error } = await supabase
    .from(TABLE_NAME)
    .update({
      status: 'Archived',
      archived_by: archivedByName || archivedBy,
      archived_at: now,
      tracking_history: appendTrackingEvent(history, {
        action: 'document_archived',
        performedBy: archivedByName || archivedBy,
        performedAt: now,
        details: 'Document archived.',
      }),
      updated_at: now,
    })
    .eq('id', docId)
    .select('id')
    .maybeSingle()

  if (error) {
    console.error('[documents] Error archiving document:', error)
    throw error
  }

  if (!updated) {
    throw new Error('Document was not archived.')
  }
}

// ============================================================
// MOVE DOCUMENT TO TRASH
// ============================================================

export async function deleteDocument(
  docId: string,
  deletedBy: string,
  deletedByName?: string,
): Promise<void> {
  const now = new Date().toISOString()

  const { data: existing, error: fetchError } = await supabase
    .from(TABLE_NAME)
    .select(
      'id, status, current_stage, metadata, tracking_history',
    )
    .eq('id', docId)
    .single()

  if (fetchError) throw fetchError

  if (!existing) {
    throw new Error(`Document not found: ${docId}`)
  }

  if (existing.status === 'deleted') {
    throw new Error('This document is already in Trash.')
  }

  const validStatuses: DocumentStatus[] = [
    'draft',
    'Pending Verification',
    'Returned for Correction',
    'Verified',
    'Archived',
  ]

  if (!validStatuses.includes(existing.status as DocumentStatus)) {
    throw new Error(
      `Cannot move document to Trash: unsupported status "${existing.status}".`,
    )
  }

  const metadata = {
    ...((existing.metadata || {}) as Record<string, unknown>),
    trashOriginalStatus: existing.status,
    trashOriginalStage: existing.current_stage || '',
    trashedAt: now,
    trashedBy: deletedByName || deletedBy,
  }

  const history = getTrackingHistory(existing.tracking_history)

  const { data: updated, error } = await supabase
    .from(TABLE_NAME)
    .update({
      status: 'deleted',
      current_stage: 'in_trash',
      metadata,
      tracking_history: appendTrackingEvent(history, {
        action: 'document_deleted',
        performedBy: deletedByName || deletedBy,
        performedAt: now,
        details: `Moved to Trash from status "${existing.status}".`,
      }),
      updated_at: now,
    })
    .eq('id', docId)
    .eq('status', existing.status)
    .select('id')
    .maybeSingle()

  if (error) {
    console.error('[documents] Move to Trash failed:', error)
    throw error
  }

  if (!updated) {
    throw new Error(
      'Document was not moved to Trash. Its status may have changed or access was denied.',
    )
  }
}

// ============================================================
// PERMANENTLY DELETE DOCUMENT
// ============================================================

export async function permanentlyDeleteDocument(
  docId: string,
): Promise<void> {
  const { data: existing, error: fetchError } = await supabase
    .from(TABLE_NAME)
    .select('id, status, storage_path, versions')
    .eq('id', docId)
    .maybeSingle()

  if (fetchError) {
    console.error(
      '[documents] Permanent deletion lookup failed:',
      fetchError,
    )
    throw fetchError
  }

  if (!existing) {
    throw new Error(
      'Document not found. It may already have been deleted.',
    )
  }

  if (existing.status !== 'deleted') {
    throw new Error(
      'Only documents in Trash can be permanently deleted.',
    )
  }

  const paths = new Set<string>()

  if (
    typeof existing.storage_path === 'string' &&
    existing.storage_path.trim()
  ) {
    paths.add(existing.storage_path.trim())
  }

  if (Array.isArray(existing.versions)) {
    for (const version of existing.versions) {
      if (!version || typeof version !== 'object') {
        continue
      }

      const record = version as Record<string, unknown>
      const path = record.storagePath

      if (typeof path === 'string' && path.trim()) {
        paths.add(path.trim())
      }
    }
  }

  if (paths.size > 0) {
    const { error: storageError } = await supabase.storage
      .from('documents')
      .remove([...paths])

    if (storageError) {
      console.error(
        '[documents] Storage deletion failed:',
        storageError,
      )

      throw new Error(
        `Storage deletion failed: ${storageError.message}. The database record was not deleted.`,
      )
    }
  }

  const { data: deleted, error: deleteError } = await supabase
    .from(TABLE_NAME)
    .delete()
    .eq('id', docId)
    .eq('status', 'deleted')
    .select('id')
    .maybeSingle()

  if (deleteError) {
    console.error(
      '[documents] Permanent deletion failed:',
      deleteError,
    )
    throw deleteError
  }

  if (!deleted) {
    throw new Error(
      'The document record was not deleted. Check Supabase DELETE and SELECT permissions.',
    )
  }

  console.log(
    '[documents] Permanently deleted document:',
    docId,
  )
}

// ============================================================
// SUBSCRIBE TO USER DOCUMENTS
// ============================================================

export function subscribeToUserDocuments(
  userId: string,
  onUpdate: (documents: InstitutionDocument[]) => void,
  departmentId?: string,
  includeExtractedText = true,
): () => void {
  let active = true
  let requestSequence = 0

  const refresh = async () => {
    const sequence = ++requestSequence

    try {
      const docs = await getUserDocuments(
        userId,
        departmentId,
        includeExtractedText,
      )

      if (active && sequence === requestSequence) {
        onUpdate(docs)
      }
    } catch (error) {
      console.error(
        '[subscribeToUserDocuments] Refresh failed:',
        error,
      )
    }
  }

  // Listen to all document changes so newly verified Admin uploads,
  // changes to access levels, and status changes are reflected in Staff.
  // Supabase RLS determines which change events each user may receive.
  const channel = supabase
    .channel(
      `user-visible-documents-${userId}-${Date.now()}`,
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: TABLE_NAME,
      },
      () => {
        void refresh()
      },
    )
    .subscribe((status) => {
      console.log(
        '[subscribeToUserDocuments] Realtime status:',
        status,
      )
    })

  void refresh()

  return () => {
    active = false
    requestSequence += 1
    void supabase.removeChannel(channel)
  }
}

// ============================================================
// SUBSCRIBE TO DEPARTMENT DOCUMENTS
// ============================================================

export function subscribeToDepartmentDocuments(
  departmentId: string,
  onUpdate: (documents: InstitutionDocument[]) => void,
): () => void {
  const normalizedDeptId = normalizeDepartmentId(departmentId)
  let active = true

  const channel = supabase
    .channel(
      `department-documents-${normalizedDeptId}-${Date.now()}`,
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: TABLE_NAME,
        filter: `department_id=eq.${normalizedDeptId}`,
      },
      async () => {
        try {
          const docs = await getDepartmentDocuments(
            normalizedDeptId,
          )

          if (active) {
            onUpdate(docs)
          }
        } catch (error) {
          console.error(
            '[subscribeToDepartmentDocuments] Refresh failed:',
            error,
          )
        }
      },
    )
    .subscribe((status) => {
      console.log(
        '[subscribeToDepartmentDocuments] Realtime status:',
        status,
      )
    })

  getDepartmentDocuments(normalizedDeptId)
    .then((docs) => {
      if (active) {
        onUpdate(docs)
      }
    })
    .catch((error) => {
      console.error(
        '[subscribeToDepartmentDocuments] Initial fetch failed:',
        error,
      )
    })

  return () => {
    active = false
    void supabase.removeChannel(channel)
  }
}

// ============================================================
// SUBSCRIBE TO SINGLE DOCUMENT
// ============================================================

export function subscribeToDocument(
  docId: string,
  onUpdate: (document: InstitutionDocument | null) => void,
): () => void {
  let active = true

  const channel = supabase
    .channel(`document-${docId}-${Date.now()}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: TABLE_NAME,
        filter: `id=eq.${docId}`,
      },
      async () => {
        try {
          const doc = await getDocument(docId)

          if (active) {
            onUpdate(doc)
          }
        } catch (error) {
          console.error(
            '[subscribeToDocument] Refresh failed:',
            error,
          )
        }
      },
    )
    .subscribe((status) => {
      console.log(
        '[subscribeToDocument] Realtime status:',
        status,
      )
    })

  getDocument(docId)
    .then((doc) => {
      if (active) {
        onUpdate(doc)
      }
    })
    .catch((error) => {
      console.error(
        '[subscribeToDocument] Initial fetch failed:',
        error,
      )
    })

  return () => {
    active = false
    void supabase.removeChannel(channel)
  }
}

// ============================================================
// TRANSFORM DATABASE ROW TO INSTITUTION DOCUMENT
// ============================================================

function transformToInstitutionDocument(
  data: DocumentDatabaseRow,
): InstitutionDocument {
  const metadata =
    (data.metadata || {}) as DocumentMetadata

  const trackingEvents = getTrackingHistory(
    data.tracking_history,
  )

  const normalizedStatus = normalizeTrackingStatus(
    data.status,
  )

  const normalizedTracking: DocumentTracking = {
    status: normalizedStatus,
    currentStage: data.current_stage || 'unknown',
    history: trackingEvents,
    assignedTo: Array.isArray(data.assigned_to)
      ? data.assigned_to
      : [],
    reviewedBy: Array.isArray(data.reviewed_by)
      ? data.reviewed_by
      : [],
    approvedBy: data.approved_by ?? undefined,
    approvedAt: data.approved_at ?? undefined,
    archivedBy: data.archived_by ?? undefined,
    archivedAt: data.archived_at ?? undefined,
    ocrApprovedBy: data.ocr_approved_by ?? undefined,
    ocrApprovedAt: data.ocr_approved_at ?? undefined,
  }

  return {
    id: data.id,
    firebase_doc_id:
      data.firebase_doc_id ?? undefined,
    fileName: data.file_name,
    fileType: data.file_type,
    fileSize: Number(data.file_size || 0),
    fileUrl: '',
    storagePath: data.storage_path,
    fileHash: data.file_hash ?? undefined,
    staffFileUrl: undefined,
    adminFileUrl: undefined,
    hasAdminFile: Boolean(data.admin_file_url),
    extractedText: data.extracted_text || '',
    ocrConfidence: Number(
      data.ocr_confidence || 0,
    ),
    ocrProcessed: Boolean(data.ocr_processed),
    ocrProcessedAt:
      data.ocr_processed_at ?? null,
    metadata,
    departmentId: data.department_id,
    uploadedBy: data.uploaded_by,
    uploadedByUid: data.uploaded_by_uid,
    uploadedAt: data.uploaded_at,
    updatedAt: data.updated_at,
    isPublic: Boolean(data.is_public),
    sharedWith: Array.isArray(data.shared_with)
      ? data.shared_with
      : [],
    status: data.status,
    currentStage:
      data.current_stage ?? undefined,
    assignedTo: Array.isArray(data.assigned_to)
      ? data.assigned_to
      : [],
    reviewedBy: Array.isArray(data.reviewed_by)
      ? data.reviewed_by
      : [],
    approvedBy:
      data.approved_by ?? undefined,
    approvedAt:
      data.approved_at ?? undefined,
    archivedBy:
      data.archived_by ?? undefined,
    archivedAt:
      data.archived_at ?? undefined,
    ocrApprovedBy:
      data.ocr_approved_by ?? undefined,
    ocrApprovedAt:
      data.ocr_approved_at ?? undefined,
    classificationSuggestions:
      data.classification_suggestions ?? undefined,
    currentVersion: Number(
      data.current_version || 1,
    ),
    versions: Array.isArray(data.versions)
      ? data.versions
      : [],
    tracking: normalizedTracking,
    tracking_history: [normalizedTracking],
  }
}

// ============================================================
// NORMALIZE DOCUMENT TRACKING STATUS
// ============================================================

function normalizeTrackingStatus(
  status: string,
): DocumentTracking['status'] {
  switch (status) {
    case 'draft':
      return 'draft'

    case 'Pending Verification':
      return 'Pending Verification'

    case 'Verified':
      return 'Verified'

    case 'Returned for Correction':
      return 'Returned for Correction'

    case 'Archived':
      return 'Archived'

    case 'deleted':
      return 'deleted'

    default:
      return 'Pending Verification'
  }
}
