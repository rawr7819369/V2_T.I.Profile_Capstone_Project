
import {
  AlertTriangle,
  BookOpen,
  BriefcaseBusiness,
  Calendar,
  CheckCircle2,
  Clock3,
  Eye,
  FileText,
  Hash,
  Loader2,
  Pencil,
  Send,
  Shield,
  Tag,
  User,
  UserRound,
  X,
} from 'lucide-react'
import {
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import CategoryFolderDropdown, {
  type CategoryFolderOption,
} from '../ocr/CategoryFolderDropdown'
import { useAuditLog } from '../../context/AuditLogContext'
import { supabase } from '../../supabase/config'
import type { DocumentMetadata } from '../../supabase/documents'

interface StaffOCRMetadataReviewProps {
  documentId: string
  fileName?: string
  documentUrl?: string | null
  metadata: DocumentMetadata
  ocrText: string
  ocrConfidence?: number | null
  userId: string
  userName?: string
  documentOwnerId?: string
  documentStatus?: string
  onSaved?: () => void
  readOnly?: boolean
}

interface MemoFields {
  date: string
  memorandumNo: string
  to: string
  from: string
  subject: string
  body: string
  author: string
  authorRole: string
  notedBy: string
  notedByRole: string
}

type MetadataRecord = Record<string, unknown>
type AccessLevel = 'department' | 'public'
type ReviewField = keyof MemoFields

interface PermissionState {
  loading: boolean
  allowed: boolean
  reason: string
  department: string
}

interface FolderSelection {
  id: string | null
  name: string
  ownership: 'staff' | 'admin' | 'new'
  createdBy: string | null
}

const FIELD_LABELS: Record<ReviewField, string> = {
  date: 'Date',
  memorandumNo: 'Reference',
  to: 'To',
  from: 'From',
  subject: 'Subject',
  body: 'Text Body',
  author: 'Author (Prepared By)',
  authorRole: 'Role / Position (Prepared By)',
  notedBy: 'Noted By',
  notedByRole: 'Role / Position (Noted By)',
}

const FIELD_AUDIT_ACTIONS: Record<ReviewField, string> = {
  date: 'OCR Review: Date Updated',
  memorandumNo: 'OCR Review: Reference Updated',
  to: 'OCR Review: To Updated',
  from: 'OCR Review: From Updated',
  subject: 'OCR Review: Subject Updated',
  body: 'OCR Review: Text Body Updated',
  author: 'OCR Review: Author Updated',
  authorRole: 'OCR Review: Prepared By Role Updated',
  notedBy: 'OCR Review: Noted By Updated',
  notedByRole: 'OCR Review: Noted By Role Updated',
}

function asRecord(value: unknown): MetadataRecord {
  return value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value)
    ? (value as MetadataRecord)
    : {}
}

function asString(value: unknown): string {
  if (typeof value === 'string') return value.trim()

  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value)
  }

  if (Array.isArray(value)) {
    return value.map(asString).filter(Boolean).join(' / ')
  }

  return ''
}

function firstValue(...values: unknown[]): string {
  for (const value of values) {
    const text = asString(value)
    if (text) return text
  }

  return ''
}

function normalizeDepartment(value: unknown): string {
  return asString(value)
    .split('(')[0]
    .trim()
    .toLowerCase()
}

function normalizeAccessLevel(value: unknown): AccessLevel {
  const normalized = asString(value)
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  return [
    'public',
    'general institution',
    'general institution access',
    'general department',
    'general departments',
  ].includes(normalized)
    ? 'public'
    : 'department'
}

function accessLevelLabel(value: AccessLevel): string {
  return value === 'public'
    ? 'General Institution'
    : 'Department-Specific'
}

function getSavedMetadata(
  metadata: DocumentMetadata
): MetadataRecord {
  const root = asRecord(metadata)

  return {
    ...asRecord(root.savedMetadata),
    ...root,
  }
}

function getExtractedFields(
  metadata: DocumentMetadata
): MetadataRecord {
  const root = asRecord(metadata)
  const nested = asRecord(root.savedMetadata)

  return {
    ...asRecord(nested.extractedFields),
    ...asRecord(root.extractedFields),
  }
}

function getInitialAccessLevel(
  metadata: DocumentMetadata
): AccessLevel {
  const saved = getSavedMetadata(metadata)
  const fields = getExtractedFields(metadata)

  return normalizeAccessLevel(
    firstValue(
      saved.suggestedAccessLevel,
      saved.suggested_access_level,
      saved.accessLevel,
      saved.access_level,
      fields.suggestedAccessLevel,
      fields.suggested_access_level,
      fields.accessLevel,
      fields.access_level
    )
  )
}

function normalizeOCRLines(text: string): string[] {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/\u00a0/g, ' ')
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
}

function isSignatureMarker(line: string): boolean {
  return /^\(?\s*(?:sgd\.?|signed|signature|e-signed)\s*\)?$/i.test(
    line.trim()
  )
}

function isSectionLabel(line: string): boolean {
  return /^(?:prepared by|noted by|approved by|reviewed by|certified by|received by|signed by)\s*:?\s*$/i.test(
    line.trim()
  )
}

function getSignatoryFromOCR(
  text: string,
  label: 'prepared by' | 'noted by'
): { name: string; role: string } {
  const lines = normalizeOCRLines(text)

  const pattern =
    label === 'prepared by'
      ? /^prepared\s+by\s*:?\s*(.*)$/i
      : /^noted\s+by\s*:?\s*(.*)$/i

  const labelIndex = lines.findIndex(line => pattern.test(line))

  if (labelIndex >= 0) {
    const inlineName =
      lines[labelIndex].match(pattern)?.[1]?.trim() || ''

    const candidates: string[] = []

    for (
      let index = labelIndex + 1;
      index < Math.min(lines.length, labelIndex + 7);
      index += 1
    ) {
      const line = lines[index]

      if (isSectionLabel(line)) break
      if (isSignatureMarker(line)) continue
      if (line.length > 120) break

      candidates.push(line)

      if (candidates.length >= (inlineName ? 1 : 2)) {
        break
      }
    }

    return {
      name: inlineName || candidates[0] || '',
      role: inlineName
        ? candidates[0] || ''
        : candidates[1] || '',
    }
  }

  const markerIndexes = lines
    .map((line, index) =>
      isSignatureMarker(line) ? index : -1
    )
    .filter(index => index >= 0)

  const markerIndex =
    markerIndexes[label === 'prepared by' ? 0 : 1]

  if (markerIndex === undefined) {
    return { name: '', role: '' }
  }

  const candidates: string[] = []

  for (
    let index = markerIndex + 1;
    index < Math.min(lines.length, markerIndex + 5);
    index += 1
  ) {
    const line = lines[index]

    if (
      isSignatureMarker(line) ||
      isSectionLabel(line) ||
      line.length > 120
    ) {
      break
    }

    candidates.push(line)

    if (candidates.length >= 2) break
  }

  return {
    name: candidates[0] || '',
    role: candidates[1] || '',
  }
}

function extractExplicitFrom(text: string): string {
  const lines = normalizeOCRLines(text)

  const index = lines.findIndex(line =>
    /^FROM\s*(?::|-|$)/i.test(line)
  )

  if (index < 0) return ''

  const inline = lines[index]
    .replace(/^FROM\s*(?::|-)?\s*/i, '')
    .trim()

  if (inline) return inline

  const nextLine = lines[index + 1] || ''

  if (
    /^(?:TO|SUBJECT|DATE|PREPARED BY|NOTED BY)\s*:/i.test(
      nextLine
    )
  ) {
    return ''
  }

  return nextLine
}

function getMemoFields(
  metadata: DocumentMetadata,
  ocrText: string
): MemoFields {
  const saved = getSavedMetadata(metadata)
  const fields = getExtractedFields(metadata)

  const prepared = getSignatoryFromOCR(
    ocrText,
    'prepared by'
  )

  const noted = getSignatoryFromOCR(
    ocrText,
    'noted by'
  )

  return {
    date: firstValue(
      fields.date,
      fields.publicationDate,
      fields.dateIssued,
      fields.dates,
      saved.date,
      saved.dateIssued
    ),
    memorandumNo: firstValue(
      fields.referenceNumber,
      fields.memorandumNo,
      fields.communicationNo,
      fields.referenceNumbers,
      saved.referenceNumber,
      saved.memorandumNo
    ),
    to: firstValue(
      fields.to,
      fields.recipient,
      saved.to,
      saved.recipient
    ),
    from: firstValue(
      fields.from,
      saved.from,
      extractExplicitFrom(ocrText)
    ),
    subject: firstValue(
      fields.subject,
      saved.subject,
      fields.title,
      saved.title
    ),
    body: firstValue(
      fields.body,
      saved.body,
      ocrText
    ),
    author: firstValue(
      fields.author,
      fields.preparedBy,
      fields.prepared_by,
      saved.author,
      saved.preparedBy,
      prepared.name
    ),
    authorRole: firstValue(
      fields.authorRole,
      fields.preparedByRole,
      fields.rolePositionPreparedBy,
      saved.authorRole,
      saved.preparedByRole,
      prepared.role
    ),
    notedBy: firstValue(
      fields.notedBy,
      fields.noted_by,
      saved.notedBy,
      noted.name
    ),
    notedByRole: firstValue(
      fields.notedByRole,
      fields.rolePositionNotedBy,
      saved.notedByRole,
      noted.role
    ),
  }
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message

  const details = asRecord(error)

  return firstValue(
    details.message,
    details.details,
    details.hint,
    String(error ?? 'Unknown error')
  )
}

function formatAuditValue(value: string): string {
  const normalized = value.replace(/\s+/g, ' ').trim()

  if (!normalized) return '(empty)'

  return `"${normalized.slice(0, 150)}${
    normalized.length > 150 ? '...' : ''
  }"`
}

function getInitialFolderSelection(
  metadata: DocumentMetadata
): FolderSelection | null {
  const saved = getSavedMetadata(metadata)

  const folderId = firstValue(
    saved.categoryFolderId,
    saved.category_folder_id
  )

  const ownership = firstValue(
    saved.categoryFolderOwnership,
    saved.category_folder_ownership
  )

  const name = firstValue(saved.category)

  if (!folderId || !name) return null

  if (ownership !== 'staff' && ownership !== 'admin') {
    return null
  }

  return {
    id: folderId,
    name,
    ownership,
    createdBy:
      firstValue(
        saved.categoryFolderCreatedBy,
        saved.category_folder_created_by
      ) || null,
  }
}

interface MemoFieldProps {
  label: string
  value: string
  editing: boolean
  onChange: (value: string) => void
  placeholder: string
  icon?: ReactNode
  multiline?: boolean
  rows?: number
  disabled?: boolean
}

function MemoField({
  label,
  value,
  editing,
  onChange,
  placeholder,
  icon,
  multiline = false,
  rows = 3,
  disabled = false,
}: MemoFieldProps) {
  const inputClass =
    'w-full min-w-0 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-white'

  return (
    <div className="min-w-0">
      <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
        {icon}
        <span>{label}</span>
      </label>

      {editing ? (
        multiline ? (
          <textarea
            value={value}
            onChange={event => onChange(event.target.value)}
            placeholder={placeholder}
            rows={rows}
            disabled={disabled}
            className={`${inputClass} resize-y`}
          />
        ) : (
          <input
            type="text"
            value={value}
            onChange={event => onChange(event.target.value)}
            placeholder={placeholder}
            disabled={disabled}
            className={inputClass}
          />
        )
      ) : (
        <div className="min-h-12 w-full whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
          {value || (
            <span className="italic text-slate-400">
              Not detected
            </span>
          )}
        </div>
      )}
    </div>
  )
}

export default function StaffOCRMetadataReview({
  documentId,
  fileName,
  metadata,
  ocrText,
  ocrConfidence,
  userId,
  userName,
  documentStatus,
  onSaved,
  readOnly = false,
}: StaffOCRMetadataReviewProps) {
  const { logAction } = useAuditLog()

  const initialFields = useMemo(
    () => getMemoFields(metadata, ocrText),
    [metadata, ocrText]
  )

  const initialAccessLevel = useMemo(
    () => getInitialAccessLevel(metadata),
    [metadata]
  )

  const initialCategory = useMemo(
    () =>
      firstValue(
        getSavedMetadata(metadata).category,
        getExtractedFields(metadata).category
      ),
    [metadata]
  )

  const initialFolderSelection = useMemo(
    () => getInitialFolderSelection(metadata),
    [metadata]
  )

  const [memoFields, setMemoFields] =
    useState<MemoFields>(initialFields)

  const [baselineFields, setBaselineFields] =
    useState<MemoFields>(initialFields)

  const [rawOcrText, setRawOcrText] = useState(ocrText)
  const [baselineOcrText, setBaselineOcrText] =
    useState(ocrText)

  const [accessLevel, setAccessLevel] =
    useState<AccessLevel>(initialAccessLevel)

  const [baselineAccessLevel, setBaselineAccessLevel] =
    useState<AccessLevel>(initialAccessLevel)

  const [category, setCategory] = useState(initialCategory)
  const [baselineCategory, setBaselineCategory] =
    useState(initialCategory)

  const [folderOptions, setFolderOptions] =
    useState<CategoryFolderOption[]>([])

  const [loadingFolders, setLoadingFolders] =
    useState(false)

  const [folderError, setFolderError] = useState('')

  const [selectedFolder, setSelectedFolder] =
    useState<FolderSelection | null>(
      initialFolderSelection
    )

  const [baselineFolder, setBaselineFolder] =
    useState<FolderSelection | null>(
      initialFolderSelection
    )

  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [requestSubmitted, setRequestSubmitted] =
    useState(false)

  const [pendingRequestId, setPendingRequestId] =
    useState<string | null>(null)

  const [checkingRequest, setCheckingRequest] =
    useState(false)

  const [errorMessage, setErrorMessage] = useState('')

  const [permission, setPermission] =
    useState<PermissionState>({
      loading: true,
      allowed: false,
      reason: '',
      department: '',
    })

  const normalizedStatus =
    (documentStatus ?? '').trim().toLowerCase()

  const isVerified = normalizedStatus === 'verified'
  const isArchived = normalizedStatus === 'archived'
  const isDeleted = normalizedStatus === 'deleted'

  useEffect(() => {
    let cancelled = false

    const checkPermission = async () => {
      setPermission({
        loading: true,
        allowed: false,
        reason: '',
        department: '',
      })

      if (!userId || !documentId) {
        if (!cancelled) {
          setPermission({
            loading: false,
            allowed: false,
            reason: 'Account or document information is missing.',
            department: '',
          })
        }
        return
      }

      try {
        const {
          data: sessionData,
          error: sessionError,
        } = await supabase.auth.getUser()

        if (sessionError) throw sessionError

        if (sessionData.user?.id !== userId) {
          throw new Error(
            'Your authenticated session does not match this account.'
          )
        }

        const [
          { data: profile, error: profileError },
          { data: document, error: documentError },
        ] = await Promise.all([
          supabase
            .from('profiles')
            .select('department, role, status')
            .eq('id', userId)
            .maybeSingle(),
          supabase
            .from('documents')
            .select('department_id, status')
            .eq('id', documentId)
            .maybeSingle(),
        ])

        if (profileError) throw profileError
        if (documentError) throw documentError

        if (!profile || !document) {
          throw new Error(
            'The account or document could not be verified.'
          )
        }

        const staffDepartment = normalizeDepartment(
          profile.department
        )

        const documentDepartment = normalizeDepartment(
          document.department_id
        )

        const isActive =
          asString(profile.status).toLowerCase() ===
          'active'

        const isStaff =
          asString(profile.role).toLowerCase() ===
          'staff'

        const isSameDepartment =
          Boolean(staffDepartment) &&
          Boolean(documentDepartment) &&
          staffDepartment === documentDepartment

        const status = asString(
          document.status
        ).toLowerCase()

        let reason = ''

        if (!isActive || !isStaff) {
          reason =
            'Only active Staff accounts can propose corrections in Staff OCR Review.'
        } else if (!isSameDepartment) {
          reason =
            'This document belongs to another department. OCR information is read-only.'
        } else if (
          status === 'archived' ||
          status === 'deleted'
        ) {
          reason =
            'Archived and deleted documents cannot be modified.'
        } else if (readOnly) {
          reason =
            'This document is restricted to read-only access.'
        }

        if (!cancelled) {
          setPermission({
            loading: false,
            allowed: !reason,
            reason,
            department: documentDepartment,
          })
        }
      } catch (error) {
        if (!cancelled) {
          setPermission({
            loading: false,
            allowed: false,
            reason: getErrorMessage(error),
            department: '',
          })
        }
      }
    }

    void checkPermission()

    return () => {
      cancelled = true
    }
  }, [documentId, userId, readOnly])

  // Load both Staff-owned and Admin-owned saved folders
  // from the document's department.
  useEffect(() => {
    let cancelled = false

    const loadFolders = async () => {
      if (!permission.department) {
        setFolderOptions([])
        return
      }

      setLoadingFolders(true)
      setFolderError('')

      try {
        const { data, error } = await supabase
          .from('document_folders')
          .select(
            'id, name, department_id, folder_ownership, created_by'
          )
          .eq('is_deleted', false)

        if (error) throw error

        const folders: CategoryFolderOption[] = (data ?? [])
          .filter(folder => {
            const sameDepartment =
              normalizeDepartment(folder.department_id) ===
              permission.department

            const validOwnership =
              folder.folder_ownership === 'staff' ||
              folder.folder_ownership === 'admin'

            return sameDepartment && validOwnership
          })
          .map(folder => ({
            id: String(folder.id),
            name: String(folder.name),
            ownership: folder.folder_ownership as
              | 'staff'
              | 'admin',
            createdBy: String(folder.created_by ?? ''),
          }))

        if (!cancelled) {
          setFolderOptions(folders)
        }
      } catch (error) {
        if (!cancelled) {
          setFolderError(getErrorMessage(error))
          setFolderOptions([])
        }
      } finally {
        if (!cancelled) {
          setLoadingFolders(false)
        }
      }
    }

    void loadFolders()

    return () => {
      cancelled = true
    }
  }, [permission.department])

  const isEditable =
    !permission.loading &&
    permission.allowed &&
    !readOnly &&
    !isArchived &&
    !isDeleted &&
    Boolean(userId) &&
    Boolean(documentId)

  const confidence =
    typeof ocrConfidence === 'number' &&
    Number.isFinite(ocrConfidence)
      ? Math.max(0, Math.min(100, ocrConfidence))
      : null

  const editDisabled =
    saving ||
    !isEditable ||
    Boolean(pendingRequestId) ||
    checkingRequest

  useEffect(() => {
    if (!isEditable) {
      setEditing(false)
    }
  }, [isEditable])

  useEffect(() => {
    if (editing || saving) return

    setMemoFields(initialFields)
    setBaselineFields(initialFields)
    setRawOcrText(ocrText)
    setBaselineOcrText(ocrText)
    setAccessLevel(initialAccessLevel)
    setBaselineAccessLevel(initialAccessLevel)
    setCategory(initialCategory)
    setBaselineCategory(initialCategory)
    setSelectedFolder(initialFolderSelection)
    setBaselineFolder(initialFolderSelection)
  }, [
    initialFields,
    initialAccessLevel,
    initialCategory,
    initialFolderSelection,
    ocrText,
    editing,
    saving,
  ])

  useEffect(() => {
    let cancelled = false

    if (!isEditable || !documentId) {
      setPendingRequestId(null)
      return
    }

    const checkPendingRequest = async () => {
      setCheckingRequest(true)

      const { data, error } = await supabase
        .from('ocr_correction_requests')
        .select('id')
        .eq('document_id', documentId)
        .eq('status', 'pending')
        .limit(1)
        .maybeSingle()

      if (cancelled) return

      if (error) {
        setErrorMessage(
          `Unable to check pending requests: ${getErrorMessage(error)}`
        )
      } else {
        setPendingRequestId(data?.id ?? null)

        if (data?.id) {
          setEditing(false)
        }
      }

      setCheckingRequest(false)
    }

    void checkPendingRequest()

    return () => {
      cancelled = true
    }
  }, [documentId, isEditable, requestSubmitted])

  const hasChanges = useMemo(() => {
    const fieldsChanged = (
      Object.keys(FIELD_LABELS) as ReviewField[]
    ).some(
      field =>
        memoFields[field] !== baselineFields[field]
    )

    const folderChanged =
      selectedFolder?.id !== baselineFolder?.id ||
      selectedFolder?.ownership !==
        baselineFolder?.ownership ||
      selectedFolder?.createdBy !==
        baselineFolder?.createdBy

    return (
      fieldsChanged ||
      rawOcrText !== baselineOcrText ||
      accessLevel !== baselineAccessLevel ||
      category !== baselineCategory ||
      folderChanged
    )
  }, [
    memoFields,
    baselineFields,
    rawOcrText,
    baselineOcrText,
    accessLevel,
    baselineAccessLevel,
    category,
    baselineCategory,
    selectedFolder,
    baselineFolder,
  ])

  const changeField = (
    field: ReviewField,
    value: string
  ) => {
    if (editDisabled) return

    setMemoFields(current => ({
      ...current,
      [field]: value,
    }))

    setSaved(false)
    setErrorMessage('')
  }

  const handleCategoryChange = (
    name: string,
    folder: CategoryFolderOption | null
  ) => {
    if (editDisabled) return

    const finalName = name.trim()

    setCategory(finalName)

    setSelectedFolder(
      folder
        ? {
            id: folder.id,
            name: folder.name,
            ownership: folder.ownership,
            createdBy: folder.createdBy || null,
          }
        : finalName
          ? {
              id: null,
              name: finalName,
              ownership: 'new',
              createdBy: null,
            }
          : null
    )

    setSaved(false)
    setErrorMessage('')
  }

  const cancelEditing = () => {
    setMemoFields({ ...baselineFields })
    setRawOcrText(baselineOcrText)
    setAccessLevel(baselineAccessLevel)
    setCategory(baselineCategory)
    setSelectedFolder(baselineFolder)
    setEditing(false)
    setErrorMessage('')
  }

  const assertCanSubmitCorrection = async () => {
    if (!isEditable) {
      throw new Error('This document is read-only.')
    }

    const {
      data: sessionData,
      error: sessionError,
    } = await supabase.auth.getUser()

    if (sessionError) throw sessionError

    if (sessionData.user?.id !== userId) {
      throw new Error(
        'Your authenticated session does not match this account.'
      )
    }

    const [
      { data: profile, error: profileError },
      { data: document, error: documentError },
    ] = await Promise.all([
      supabase
        .from('profiles')
        .select('department, role, status')
        .eq('id', userId)
        .maybeSingle(),
      supabase
        .from('documents')
        .select('department_id, status')
        .eq('id', documentId)
        .maybeSingle(),
    ])

    if (profileError) throw profileError
    if (documentError) throw documentError

    if (!profile || !document) {
      throw new Error(
        'The document or Staff account was not found.'
      )
    }

    if (
      asString(profile.role).toLowerCase() !== 'staff' ||
      asString(profile.status).toLowerCase() !== 'active'
    ) {
      throw new Error(
        'An active Staff account is required.'
      )
    }

    const staffDepartment = normalizeDepartment(
      profile.department
    )

    const documentDepartment = normalizeDepartment(
      document.department_id
    )

    if (
      !staffDepartment ||
      !documentDepartment ||
      staffDepartment !== documentDepartment
    ) {
      throw new Error(
        'Only Staff from the document-owning department can propose OCR corrections.'
      )
    }

    const status = asString(
      document.status
    ).toLowerCase()

    if (
      status === 'archived' ||
      status === 'deleted'
    ) {
      throw new Error(
        'Archived and deleted documents cannot be modified.'
      )
    }
  }

  const handleViewDocument = async () => {
    const previewTab = window.open(
      'about:blank',
      '_blank'
    )

    if (!previewTab) {
      setErrorMessage(
        'Please allow pop-ups to preview this document.'
      )
      return
    }

    try {
      const { data, error } = await supabase
        .from('documents')
        .select('storage_path')
        .eq('id', documentId)
        .maybeSingle()

      if (error) throw error

      if (!data?.storage_path) {
        throw new Error(
          'The document has no Storage path.'
        )
      }

      const {
        data: fileBlob,
        error: downloadError,
      } = await supabase.storage
        .from('documents')
        .download(data.storage_path)

      if (downloadError) throw downloadError

      if (!fileBlob) {
        throw new Error(
          'The document could not be downloaded.'
        )
      }

      const blobUrl = URL.createObjectURL(fileBlob)

      if (previewTab.closed) {
        URL.revokeObjectURL(blobUrl)
        return
      }

      previewTab.location.replace(blobUrl)

      window.setTimeout(() => {
        URL.revokeObjectURL(blobUrl)
      }, 300000)
    } catch (error) {
      previewTab.close()

      setErrorMessage(
        `Unable to open document: ${getErrorMessage(error)}`
      )
    }
  }

  const createUpdatedMetadata =
    (): Partial<DocumentMetadata> => {
      const saved = getSavedMetadata(metadata)
      const existingFields =
        getExtractedFields(metadata)

      const date = memoFields.date.trim()
      const reference =
        memoFields.memorandumNo.trim()
      const author = memoFields.author.trim()
      const authorRole =
        memoFields.authorRole.trim()
      const notedBy = memoFields.notedBy.trim()
      const notedByRole =
        memoFields.notedByRole.trim()
      const subject = memoFields.subject.trim()
      const to = memoFields.to.trim()
      const from = memoFields.from.trim()
      const body = memoFields.body
      const finalCategory = category.trim()

      // Folder identity is included in proposed metadata.
      // The approval RPC must validate this identity
      // before assigning the document to that folder.
      const folderMetadata = {
        categoryFolderId: selectedFolder?.id ?? null,
        categoryFolderOwnership:
          selectedFolder?.ownership ?? null,
        categoryFolderCreatedBy:
          selectedFolder?.createdBy ?? null,
      }

      const updatedFields: MetadataRecord = {
        ...existingFields,
        date,
        dateIssued: date,
        publicationDate: date,
        dates: date ? [date] : [],
        referenceNumber: reference,
        memorandumNo: reference,
        communicationNo: reference,
        referenceNumbers: reference
          ? [reference]
          : [],
        to,
        recipient: to,
        from,
        sender: from,
        subject,
        title: subject,
        body,
        author,
        preparedBy: author,
        prepared_by: author,
        authorRole,
        preparedByRole: authorRole,
        prepared_by_role: authorRole,
        rolePositionPreparedBy: authorRole,
        notedBy,
        noted_by: notedBy,
        notedByRole,
        noted_by_role: notedByRole,
        rolePositionNotedBy: notedByRole,
        suggestedAccessLevel: accessLevel,
        suggested_access_level: accessLevel,
        accessLevel,
        access_level: accessLevel,
        category: finalCategory,
        ...folderMetadata,
      }

      return {
        ...saved,
        title: subject || fileName || '',
        subject,
        referenceNumber: reference,
        memorandumNo: reference,
        communicationNo: reference,
        date,
        dateIssued: date,
        to,
        recipient: to,
        from,
        sender: from,
        author,
        preparedBy: author,
        authorRole,
        preparedByRole: authorRole,
        rolePositionPreparedBy: authorRole,
        notedBy,
        notedByRole,
        rolePositionNotedBy: notedByRole,
        body,
        category: finalCategory,
        department: metadata.department,
        suggestedAccessLevel: accessLevel,
        suggested_access_level: accessLevel,
        accessLevel,
        access_level: accessLevel,
        ...folderMetadata,
        extractedFields: updatedFields,
      }
    }

  const writeAuditEntries = async () => {
    const documentName = fileName || documentId

    const changes: Array<{
      label: string
      action: string
      oldValue: string
      newValue: string
    }> = []

    for (
      const field of Object.keys(
        FIELD_LABELS
      ) as ReviewField[]
    ) {
      if (
        baselineFields[field] !== memoFields[field]
      ) {
        changes.push({
          label: FIELD_LABELS[field],
          action: FIELD_AUDIT_ACTIONS[field],
          oldValue: baselineFields[field],
          newValue: memoFields[field],
        })
      }
    }

    if (baselineOcrText !== rawOcrText) {
      changes.push({
        label: 'Raw OCR Result',
        action: 'OCR Review: Raw OCR Text Updated',
        oldValue: baselineOcrText,
        newValue: rawOcrText,
      })
    }

    if (baselineAccessLevel !== accessLevel) {
      changes.push({
        label: 'Suggested Access Level',
        action:
          'OCR Review: Suggested Access Level Updated',
        oldValue: accessLevelLabel(
          baselineAccessLevel
        ),
        newValue: accessLevelLabel(accessLevel),
      })
    }

    if (
      baselineCategory !== category ||
      selectedFolder?.id !== baselineFolder?.id ||
      selectedFolder?.ownership !==
        baselineFolder?.ownership
    ) {
      changes.push({
        label: 'Category',
        action: 'OCR Review: Category Updated',
        oldValue: baselineCategory,
        newValue: category,
      })
    }

    const results = await Promise.allSettled(
      changes.map(change => {
        const isLongText =
          change.label === 'Text Body' ||
          change.label === 'Raw OCR Result'

        const details = isLongText
          ? `Proposed ${change.label} correction for "${documentName}". Previous length: ${change.oldValue.length} characters. Proposed length: ${change.newValue.length} characters. Pending Department Admin approval.`
          : `Proposed ${change.label} correction for "${documentName}". Previous value: ${formatAuditValue(change.oldValue)}. Proposed value: ${formatAuditValue(change.newValue)}. Pending Department Admin approval.`

        return logAction(
          change.action,
          'document',
          details,
          {
            documentId,
            documentName,
            target: documentName,
            userId,
            userName: userName || userId,
            source: 'Staff OCR Review',
            fieldName: change.label,
            oldValue: isLongText
              ? undefined
              : change.oldValue,
            newValue: isLongText
              ? undefined
              : change.newValue,
            oldCharacterCount:
              change.oldValue.length,
            newCharacterCount:
              change.newValue.length,
          }
        )
      })
    )

    if (
      results.some(
        result => result.status === 'rejected'
      )
    ) {
      console.error(
        '[StaffOCRMetadataReview] Some audit entries failed.',
        results
      )
    }
  }

  const handleSaveChanges = async () => {
    if (!isEditable) {
      setErrorMessage(
        'Only active Staff from the document-owning department can propose OCR corrections.'
      )
      return
    }

    if (
      saving ||
      checkingRequest ||
      pendingRequestId
    ) {
      setErrorMessage(
        'A correction request is already pending or being checked.'
      )
      return
    }

    if (!hasChanges) {
      setErrorMessage(
        'There are no changes to submit.'
      )
      return
    }

    if (!category.trim()) {
      setErrorMessage(
        'Document Category cannot be empty.'
      )
      return
    }

    if (folderError) {
      setErrorMessage(
        'Existing folders could not be loaded. Please resolve the folder loading error before submitting.'
      )
      return
    }

    setSaving(true)
    setSaved(false)
    setErrorMessage('')

    try {
      await assertCanSubmitCorrection()

      // Revalidate the chosen existing folder before
      // submitting a proposed correction.
      if (selectedFolder?.id) {
        const { data: folder, error } = await supabase
          .from('document_folders')
          .select(
            'id, name, department_id, folder_ownership, created_by, is_deleted'
          )
          .eq('id', selectedFolder.id)
          .maybeSingle()

        if (error) throw error

        if (
          !folder ||
          folder.is_deleted ||
          normalizeDepartment(folder.department_id) !==
            permission.department ||
          folder.name.trim() !== category.trim() ||
          folder.folder_ownership !==
            selectedFolder.ownership ||
          folder.created_by !==
            selectedFolder.createdBy
        ) {
          throw new Error(
            'The selected folder is no longer available or has changed. Please select a folder again.'
          )
        }
      }

      const proposedMetadata = {
        ...asRecord(metadata),
        ...createUpdatedMetadata(),
      }

      // This creates a pending request only.
      // It does not directly modify the document.
      const {
        data: requestId,
        error: requestError,
      } = await supabase.rpc(
        'submit_ocr_correction',
        {
          p_document_id: documentId,
          p_proposed_metadata: proposedMetadata,
          p_proposed_ocr_text: rawOcrText,
        }
      )

      if (requestError) throw requestError

      setPendingRequestId(
        typeof requestId === 'string'
          ? requestId
          : 'submitted'
      )

      setRequestSubmitted(true)
      setEditing(false)
      setSaved(true)

      await writeAuditEntries()

      onSaved?.()
    } catch (error) {
      console.error(
        '[StaffOCRMetadataReview] Correction request failed:',
        error
      )

      setErrorMessage(
        `Failed to submit OCR correction request: ${getErrorMessage(error)}`
      )
    } finally {
      setSaving(false)
    }
  }

  const fieldConfig: Array<{
    field: ReviewField
    label: string
    placeholder: string
    icon: ReactNode
  }> = [
    {
      field: 'memorandumNo',
      label: 'Reference',
      placeholder: 'Enter complete reference including prefix',
      icon: <Hash className="h-4 w-4 text-blue-500" />,
    },
    {
      field: 'author',
      label: 'Author (Prepared By)',
      placeholder: 'Enter author name',
      icon: <UserRound className="h-4 w-4 text-blue-500" />,
    },
    {
      field: 'date',
      label: 'Date',
      placeholder: 'Enter document date',
      icon: <Calendar className="h-4 w-4 text-blue-500" />,
    },
    {
      field: 'authorRole',
      label: 'Role / Position (Prepared By)',
      placeholder: 'Enter prepared by role',
      icon: <BriefcaseBusiness className="h-4 w-4 text-blue-500" />,
    },
    {
      field: 'from',
      label: 'From',
      placeholder: 'Enter sender',
      icon: <User className="h-4 w-4 text-blue-500" />,
    },
    {
      field: 'notedBy',
      label: 'Noted By',
      placeholder: 'Enter noting signatory',
      icon: <UserRound className="h-4 w-4 text-blue-500" />,
    },
    {
      field: 'to',
      label: 'To',
      placeholder: 'Enter recipient',
      icon: <User className="h-4 w-4 text-blue-500" />,
    },
    {
      field: 'notedByRole',
      label: 'Role / Position (Noted By)',
      placeholder: 'Enter noting signatory role',
      icon: <BriefcaseBusiness className="h-4 w-4 text-blue-500" />,
    },
  ]

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <div className="rounded-xl bg-blue-100 p-3 text-blue-600 dark:bg-blue-950/50 dark:text-blue-300">
              <FileText className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              <h2 className="break-words text-lg font-semibold text-slate-900 dark:text-white">
                {fileName || 'OCR Review'}
              </h2>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {permission.loading
                  ? 'Checking department permissions...'
                  : isEditable
                    ? isVerified
                      ? 'Review this Verified document and propose OCR corrections for Department Admin approval.'
                      : 'Review OCR information and propose corrections for Department Admin approval.'
                    : 'This document is available for viewing only.'}
              </p>

              {permission.department && (
                <p className="mt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  Document Department:{' '}
                  {permission.department.toUpperCase()}
                </p>
              )}
            </div>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
            <Shield className="h-3.5 w-3.5" />
            OCR{' '}
            {confidence === null
              ? 'Unavailable'
              : `${confidence.toFixed(1)}%`}
          </span>
        </div>
      </div>

      {permission.loading && (
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
          <Loader2 className="h-5 w-5 animate-spin" />
          Checking document permissions...
        </div>
      )}

      {!permission.loading && !isEditable && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">
              Read Only — Modification Restricted
            </p>
            <p className="mt-1">
              {permission.reason ||
                'This document cannot be modified in Staff OCR Review.'}
            </p>
          </div>
        </div>
      )}

      {isEditable && (
        <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-300">
          <Shield className="h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">
              Department Admin Approval Required
            </p>
            <p className="mt-1">
              Staff from the owning department may
              propose OCR corrections. The original
              document remains unchanged until the
              Department Admin approves the request.
            </p>
          </div>
        </div>
      )}

      {isEditable &&
        (pendingRequestId || requestSubmitted) && (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
            <Clock3 className="h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">
                Pending Admin Approval
              </p>
              <p className="mt-1">
                An OCR correction request is pending.
                Another request cannot be submitted
                until it is resolved.
              </p>
            </div>
          </div>
        )}

      {errorMessage && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
          <AlertTriangle className="h-5 w-5 shrink-0" />

          <div className="flex-1">
            <p className="font-semibold">
              Something went wrong
            </p>
            <p className="mt-1 break-words">
              {errorMessage}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setErrorMessage('')}
            aria-label="Dismiss error"
            className="rounded-lg p-1"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {saved && requestSubmitted && (
        <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">
              OCR Correction Request Submitted
            </p>
            <p className="mt-1">
              Your proposed corrections were submitted
              for Department Admin review. The original
              document has not been modified.
            </p>
          </div>
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-blue-600" />
              <h3 className="font-semibold text-slate-900 dark:text-white">
                Document Information
              </h3>
            </div>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {isEditable
                ? 'Review metadata and propose corrections for Department Admin approval.'
                : 'Document information is read-only.'}
            </p>
          </div>

          {!editing && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleViewDocument()}
                disabled={saving || !documentId}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-blue-50 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
              >
                <Eye className="h-4 w-4" />
                View Document
              </button>

              {isEditable && (
                <button
                  type="button"
                  onClick={() => {
                    if (editDisabled) return
                    setEditing(true)
                    setSaved(false)
                    setErrorMessage('')
                  }}
                  disabled={editDisabled}
                  className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-600 hover:text-white disabled:opacity-50 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
                >
                  <Pencil className="h-4 w-4" />
                  Propose OCR Correction
                </button>
              )}
            </div>
          )}
        </div>

        <div className="space-y-6 p-5">
          <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
            <div className="min-w-0">
              <label
                htmlFor="ocr-suggested-access-level"
                className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                <Shield className="h-4 w-4 text-blue-500" />
                Suggested Access Level
              </label>

              {editing && isEditable ? (
                <select
                  id="ocr-suggested-access-level"
                  value={accessLevel}
                  disabled={editDisabled}
                  onChange={event => {
                    if (editDisabled) return

                    setAccessLevel(
                      normalizeAccessLevel(
                        event.target.value
                      )
                    )

                    setSaved(false)
                    setErrorMessage('')
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                >
                  <option value="department">
                    Department-Specific
                  </option>
                  <option value="public">
                    General Institution
                  </option>
                </select>
              ) : (
                <div className="min-h-12 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
                  {accessLevelLabel(accessLevel)}
                </div>
              )}
            </div>

            <div className="min-w-0">
              <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                <Tag className="h-4 w-4 text-blue-500" />
                Category / Folder
              </label>

              {editing && isEditable ? (
                <div className="space-y-2">
                  <CategoryFolderDropdown
                    value={category}
                    options={folderOptions}
                    disabled={
                      editDisabled || loadingFolders
                    }
                    onChange={handleCategoryChange}
                  />

                  {loadingFolders && (
                    <p className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Loading existing folders...
                    </p>
                  )}

                  {folderError && (
                    <p className="text-xs text-red-600 dark:text-red-400">
                      Unable to load folders: {folderError}
                    </p>
                  )}

                  {selectedFolder && (
                    <div className="rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-700 dark:bg-blue-950/30 dark:text-blue-300">
                      {selectedFolder.ownership === 'staff'
                        ? 'Selected existing Staff folder'
                        : selectedFolder.ownership === 'admin'
                          ? 'Selected existing Admin folder'
                          : 'New folder name proposed'}
                    </div>
                  )}

                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Search existing Staff and Admin folders,
                    or type a new folder name. Changes
                    require Department Admin approval.
                  </p>
                </div>
              ) : (
                <div className="min-h-12 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
                  <p>{category || 'Not detected'}</p>

                  {selectedFolder?.ownership === 'staff' && (
                    <p className="mt-1 text-xs text-slate-500">
                      Staff Folder
                    </p>
                  )}

                  {selectedFolder?.ownership === 'admin' && (
                    <p className="mt-1 text-xs text-slate-500">
                      Admin Folder
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
            {fieldConfig.map(item => (
              <MemoField
                key={item.field}
                label={item.label}
                value={memoFields[item.field]}
                editing={editing && isEditable}
                disabled={editDisabled}
                onChange={value =>
                  changeField(item.field, value)
                }
                placeholder={item.placeholder}
                icon={item.icon}
              />
            ))}
          </div>

          <MemoField
            label="Subject"
            value={memoFields.subject}
            editing={editing && isEditable}
            disabled={editDisabled}
            onChange={value =>
              changeField('subject', value)
            }
            placeholder="Enter document subject"
            icon={<Tag className="h-4 w-4 text-blue-500" />}
            multiline
            rows={3}
          />

          <MemoField
            label="Text Body"
            value={memoFields.body}
            editing={editing && isEditable}
            disabled={editDisabled}
            onChange={value =>
              changeField('body', value)
            }
            placeholder="Enter corrected document text"
            icon={<FileText className="h-4 w-4 text-blue-500" />}
            multiline
            rows={8}
          />
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-blue-600" />
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Raw OCR Result
            </h3>
          </div>

          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {isEditable
              ? 'Proposed OCR text corrections require Department Admin approval.'
              : 'Extracted text is available for viewing only.'}
          </p>
        </div>

        <div className="p-5">
          {editing && isEditable ? (
            <textarea
              value={rawOcrText}
              disabled={editDisabled}
              onChange={event => {
                if (editDisabled) return

                setRawOcrText(event.target.value)
                setSaved(false)
                setErrorMessage('')
              }}
              rows={12}
              placeholder="Raw OCR text will appear here."
              className="w-full resize-y rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm leading-6 text-slate-900 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
            />
          ) : (
            <div className="max-h-80 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
              {rawOcrText || 'No OCR text available.'}
            </div>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="mb-4 flex items-center gap-2">
          <Send className="h-5 w-5 text-blue-600" />

          <div>
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Actions
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isEditable
                ? 'Submit proposed OCR corrections for Department Admin approval.'
                : 'Editing and correction requests are unavailable for this document.'}
            </p>
          </div>
        </div>

        {!isEditable ? (
          <div className="flex items-center justify-end gap-2 text-sm font-medium text-slate-500">
            {permission.loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Checking permissions
              </>
            ) : (
              <>
                <Shield className="h-4 w-4" />
                Read Only
              </>
            )}
          </div>
        ) : pendingRequestId ? (
          <div className="flex items-center justify-end gap-2 text-sm font-medium text-amber-700 dark:text-amber-300">
            <Clock3 className="h-4 w-4" />
            Pending Admin Approval
          </div>
        ) : (
          <div className="flex flex-wrap justify-end gap-3">
            {editing ? (
              <>
                <button
                  type="button"
                  onClick={cancelEditing}
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
                >
                  <X className="h-4 w-4" />
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={() =>
                    void handleSaveChanges()
                  }
                  disabled={
                    editDisabled ||
                    loadingFolders ||
                    Boolean(folderError) ||
                    !hasChanges
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}

                  {saving
                    ? 'Submitting...'
                    : 'Submit Correction Request'}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (editDisabled) return

                  setEditing(true)
                  setSaved(false)
                  setErrorMessage('')
                }}
                disabled={editDisabled}
                className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700 disabled:opacity-50 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
              >
                <Pencil className="h-4 w-4" />
                Propose OCR Correction
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
