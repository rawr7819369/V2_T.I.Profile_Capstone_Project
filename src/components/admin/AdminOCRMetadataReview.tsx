import {
  AlertTriangle,
  BookOpen,
  BriefcaseBusiness,
  Calendar,
  CheckCircle2,
  Eye,
  FileText,
  Hash,
  Loader2,
  LockKeyhole,
  Pencil,
  Send,
  Shield,
  ShieldAlert,
  Tag,
  User,
  UserRound,
  X,
} from 'lucide-react'

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import { useAuditLog } from '../../context/AuditLogContext'
import { supabase, STORAGE_BUCKET } from '../../supabase/config'

import {
  updateDocumentExtractedText,
  updateDocumentMetadata,
  updateDocumentStatus,
  type DocumentMetadata,
} from '../../supabase/documents'

import CategoryFolderDropdown, {
  type CategoryFolderOption,
} from '../ocr/CategoryFolderDropdown'

interface AdminOCRMetadataReviewProps {
  documentId: string
  fileName?: string
  documentUrl?: string | null
  storagePath?: string | null
  metadata: DocumentMetadata
  ocrText: string
  ocrConfidence?: number | null
  userId: string
  userName?: string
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

type ReviewAuditField =
  | keyof MemoFields
  | 'rawOcrText'
  | 'suggestedAccessLevel'
  | 'category'

interface FolderSelection {
  name: string
  folder: CategoryFolderOption | null
}

const FIELD_LABELS: Record<keyof MemoFields, string> = {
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

const AUDIT_ACTIONS: Record<ReviewAuditField, string> = {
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
  rawOcrText: 'OCR Review: Raw OCR Text Updated',
  suggestedAccessLevel:
    'OCR Review: Suggested Access Level Updated',
  category: 'OCR Review: Category Updated',
}

function getRecord(value: unknown): MetadataRecord {
  return value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value)
    ? (value as MetadataRecord)
    : {}
}

function getString(value: unknown): string {
  if (typeof value === 'string') return value.trim()

  if (
    typeof value === 'number' &&
    Number.isFinite(value)
  ) {
    return String(value)
  }

  if (Array.isArray(value)) {
    return value.map(getString).filter(Boolean).join(' / ')
  }

  return ''
}

function firstValue(...values: unknown[]): string {
  for (const value of values) {
    const text = getString(value)
    if (text) return text
  }

  return ''
}

function getSavedMetadata(
  metadata: DocumentMetadata,
): MetadataRecord {
  const root = getRecord(metadata)

  return {
    ...getRecord(root.savedMetadata),
    ...root,
  }
}

function getExtractedFields(
  metadata: DocumentMetadata,
): MetadataRecord {
  const root = getRecord(metadata)
  const nested = getRecord(root.savedMetadata)

  return {
    ...getRecord(nested.extractedFields),
    ...getRecord(root.extractedFields),
  }
}

function normalizeAccessLevel(
  value: unknown,
): AccessLevel {
  const normalized = getString(value)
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

function accessLevelLabel(
  value: AccessLevel,
): string {
  return value === 'public'
    ? 'General Institution'
    : 'Department-Specific'
}

function getInitialAccessLevel(
  metadata: DocumentMetadata,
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
      fields.access_level,
    ),
  )
}

function getInitialCategory(
  metadata: DocumentMetadata,
): string {
  const saved = getSavedMetadata(metadata)
  const fields = getExtractedFields(metadata)

  return firstValue(
    saved.category,
    fields.category,
  )
}

function getInitialFolderId(
  metadata: DocumentMetadata,
): string {
  const saved = getSavedMetadata(metadata)
  const fields = getExtractedFields(metadata)

  return firstValue(
    saved.categoryFolderId,
    fields.categoryFolderId,
    saved.folderId,
    fields.folderId,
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
  return /^\(*\s*(?:sgd\.?|signed|signature|e-signed)\s*\)*$/i.test(
    line.trim(),
  )
}

function isSectionLabel(line: string): boolean {
  return /^(?:prepared by|noted by|approved by|reviewed by|certified by|received by|signed by)\s*:?\s*$/i.test(
    line.trim(),
  )
}

function getSignatoryFromOCR(
  ocrText: string,
  label: 'prepared by' | 'noted by',
): { name: string; role: string } {
  const lines = normalizeOCRLines(ocrText)

  const pattern =
    label === 'prepared by'
      ? /^prepared\s+by\s*:?\s*(.*)$/i
      : /^noted\s+by\s*:?\s*(.*)$/i

  const labelIndex = lines.findIndex(line =>
    pattern.test(line),
  )

  if (labelIndex >= 0) {
    const inlineName =
      lines[labelIndex].match(pattern)?.[1]?.trim() || ''

    const candidates: string[] = []

    for (
      let index = labelIndex + 1;
      index < Math.min(lines.length, labelIndex + 7);
      index++
    ) {
      const line = lines[index]

      if (isSectionLabel(line)) break
      if (isSignatureMarker(line)) continue
      if (line.length > 120) break

      candidates.push(line)

      if (
        candidates.length >=
        (inlineName ? 1 : 2)
      ) {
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

  const markers = lines
    .map((line, index) =>
      isSignatureMarker(line) ? index : -1,
    )
    .filter(index => index >= 0)

  const markerIndex =
    markers[label === 'prepared by' ? 0 : 1]

  if (markerIndex === undefined) {
    return { name: '', role: '' }
  }

  const candidates: string[] = []

  for (
    let index = markerIndex + 1;
    index < Math.min(lines.length, markerIndex + 5);
    index++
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

function extractExplicitFrom(
  ocrText: string,
): string {
  const lines = normalizeOCRLines(ocrText)

  const index = lines.findIndex(line =>
    /^FROM\s*(?::|-|$)/i.test(line),
  )

  if (index < 0) return ''

  const inline = lines[index]
    .replace(/^FROM\s*(?::|-)?\s*/i, '')
    .trim()

  if (inline) return inline

  const nextLine = lines[index + 1] || ''

  if (
    /^(?:TO|SUBJECT|DATE|PREPARED BY|NOTED BY)\s*:/i.test(
      nextLine,
    )
  ) {
    return ''
  }

  return nextLine
}

function getMemoFields(
  metadata: DocumentMetadata,
  ocrText: string,
): MemoFields {
  const saved = getSavedMetadata(metadata)
  const fields = getExtractedFields(metadata)

  const prepared = getSignatoryFromOCR(
    ocrText,
    'prepared by',
  )

  const noted = getSignatoryFromOCR(
    ocrText,
    'noted by',
  )

  return {
    date: firstValue(
      fields.date,
      fields.publicationDate,
      fields.dateIssued,
      fields.dates,
      saved.date,
      saved.dateIssued,
    ),

    memorandumNo: firstValue(
      fields.referenceNumber,
      fields.memorandumNo,
      fields.communicationNo,
      fields.referenceNumbers,
      saved.referenceNumber,
      saved.memorandumNo,
    ),

    to: firstValue(
      fields.to,
      fields.recipient,
      saved.to,
      saved.recipient,
    ),

    from: firstValue(
      fields.from,
      saved.from,
      extractExplicitFrom(ocrText),
    ),

    subject: firstValue(
      fields.subject,
      saved.subject,
      fields.title,
      saved.title,
    ),

    body: firstValue(
      fields.body,
      saved.body,
      ocrText,
    ),

    author: firstValue(
      fields.author,
      fields.preparedBy,
      fields.prepared_by,
      saved.author,
      saved.preparedBy,
      prepared.name,
    ),

    authorRole: firstValue(
      fields.authorRole,
      fields.preparedByRole,
      fields.rolePositionPreparedBy,
      saved.authorRole,
      saved.preparedByRole,
      prepared.role,
    ),

    notedBy: firstValue(
      fields.notedBy,
      fields.noted_by,
      saved.notedBy,
      noted.name,
    ),

    notedByRole: firstValue(
      fields.notedByRole,
      fields.rolePositionNotedBy,
      saved.notedByRole,
      noted.role,
    ),
  }
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message
  }

  const record = getRecord(error)

  return firstValue(
    record.message,
    record.details,
    record.hint,
    String(error ?? 'Unknown error'),
  )
}

function formatAuditValue(
  value: string,
): string {
  const normalized = value
    .replace(/\s+/g, ' ')
    .trim()

  if (!normalized) return '(empty)'

  return normalized.length > 150
    ? `"${normalized.slice(0, 150)}..."`
    : `"${normalized}"`
}

function normalizeDepartment(
  value: unknown,
): string {
  return getString(value)
    .split('(')[0]
    .trim()
    .toLowerCase()
}

function folderIdentity(
  selection: FolderSelection,
): string {
  if (selection.folder) {
    return selection.folder.id
  }

  return `new:${selection.name.trim().toLowerCase()}`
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
    'w-full min-w-0 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500'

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
            onChange={event =>
              onChange(event.target.value)
            }
            placeholder={placeholder}
            rows={rows}
            disabled={disabled}
            className={`${inputClass} resize-y`}
          />
        ) : (
          <input
            type="text"
            value={value}
            onChange={event =>
              onChange(event.target.value)
            }
            placeholder={placeholder}
            disabled={disabled}
            className={inputClass}
          />
        )
      ) : (
        <div className="min-h-12 w-full whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
          {value || (
            <span className="italic text-slate-400 dark:text-slate-500">
              Not detected
            </span>
          )}
        </div>
      )}
    </div>
  )
}

export default function AdminOCRMetadataReview({
  documentId,
  fileName,
  documentUrl,
  storagePath,
  metadata,
  ocrText,
  ocrConfidence,
  userId,
  userName,
  onSaved,
  readOnly = false,
}: AdminOCRMetadataReviewProps) {
  const { logAction } = useAuditLog()

  const initialFields = useMemo(
    () => getMemoFields(metadata, ocrText),
    [metadata, ocrText],
  )

  const initialAccessLevel = useMemo(
    () => getInitialAccessLevel(metadata),
    [metadata],
  )

  const initialCategory = useMemo(
    () => getInitialCategory(metadata),
    [metadata],
  )

  const initialFolderId = useMemo(
    () => getInitialFolderId(metadata),
    [metadata],
  )

  const [categoryFolders, setCategoryFolders] =
    useState<CategoryFolderOption[]>([])

  const [foldersLoading, setFoldersLoading] =
    useState(false)

  const [foldersError, setFoldersError] =
    useState('')

  const [folderSelection, setFolderSelection] =
    useState<FolderSelection>({
      name: initialCategory,
      folder: null,
    })

  const [baselineFolderSelection, setBaselineFolderSelection] =
    useState<FolderSelection>({
      name: initialCategory,
      folder: null,
    })

  const [memoFields, setMemoFields] =
    useState<MemoFields>(initialFields)

  const [baselineFields, setBaselineFields] =
    useState<MemoFields>(initialFields)

  const [rawOcrText, setRawOcrText] =
    useState(ocrText)

  const [baselineOcrText, setBaselineOcrText] =
    useState(ocrText)

  const [accessLevel, setAccessLevel] =
    useState<AccessLevel>(initialAccessLevel)

  const [baselineAccessLevel, setBaselineAccessLevel] =
    useState<AccessLevel>(initialAccessLevel)

  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)

  const [viewingDocument, setViewingDocument] =
    useState(false)

  const [saved, setSaved] = useState(false)
  const [hasConfirmed, setHasConfirmed] =
    useState(false)

  const [errorMessage, setErrorMessage] =
    useState('')

  const awaitingRefreshRef = useRef(false)
  const lastDocumentIdRef = useRef(documentId)

  const savedFolderIdRef = useRef(initialFolderId)

  const category = folderSelection.name

  const folderChanged =
    folderIdentity(folderSelection) !==
    folderIdentity(baselineFolderSelection)

  // Load existing Staff and Admin folders.

  useEffect(() => {
    let cancelled = false

    const loadFolders = async () => {
      setFoldersLoading(true)
      setFoldersError('')

      try {
        const {
          data: document,
          error: documentError,
        } = await supabase
          .from('documents')
          .select('department_id')
          .eq('id', documentId)
          .single()

        if (documentError) throw documentError

        const department = normalizeDepartment(
          document?.department_id,
        )

        if (!department) {
          throw new Error(
            'The document department is unavailable.',
          )
        }

        const { data, error } = await supabase
          .from('document_folders')
          .select(
            'id, name, created_by, folder_ownership, department_id',
          )
          .eq('is_deleted', false)
          .in('folder_ownership', [
            'staff',
            'admin',
          ])
          .order('name', {
            ascending: true,
          })

        if (error) throw error
        if (cancelled) return

        const options: CategoryFolderOption[] = (
          data || []
        )
          .filter(folder => {
            return (
              normalizeDepartment(
                folder.department_id,
              ) === department
            )
          })
          .map(folder => ({
            id: folder.id,
            name: folder.name,
            ownership:
              folder.folder_ownership === 'admin'
                ? 'admin'
                : 'staff',
            createdBy: folder.created_by,
          }))

        setCategoryFolders(options)

        const savedId = savedFolderIdRef.current

        const matchingFolder = options.find(
          folder => folder.id === savedId,
        )

        if (matchingFolder) {
          setFolderSelection(current => {
            if (
              current.name !== initialCategory
            ) {
              return current
            }

            return {
              name: matchingFolder.name,
              folder: matchingFolder,
            }
          })

          setBaselineFolderSelection({
            name: matchingFolder.name,
            folder: matchingFolder,
          })
        }
      } catch (error) {
        if (cancelled) return

        console.error(
          '[AdminOCRMetadataReview] Folder loading failed:',
          error,
        )

        setFoldersError(
          getErrorMessage(error),
        )
      } finally {
        if (!cancelled) {
          setFoldersLoading(false)
        }
      }
    }

    void loadFolders()

    return () => {
      cancelled = true
    }
  }, [documentId, initialCategory])

  // Synchronize document metadata.

  useEffect(() => {
    if (
      lastDocumentIdRef.current !== documentId
    ) {
      lastDocumentIdRef.current = documentId
      awaitingRefreshRef.current = false
      savedFolderIdRef.current = initialFolderId

      setMemoFields(initialFields)
      setBaselineFields(initialFields)

      setRawOcrText(ocrText)
      setBaselineOcrText(ocrText)

      setAccessLevel(initialAccessLevel)
      setBaselineAccessLevel(
        initialAccessLevel,
      )

      const nextFolder: FolderSelection = {
        name: initialCategory,
        folder: null,
      }

      setFolderSelection(nextFolder)
      setBaselineFolderSelection(nextFolder)

      setCategoryFolders([])
      setEditing(false)
      setSaving(false)
      setSaved(false)
      setHasConfirmed(false)
      setErrorMessage('')

      return
    }

    if (editing || saving) return

    if (awaitingRefreshRef.current) {
      const matchesFields = (
        Object.keys(initialFields) as Array<
          keyof MemoFields
        >
      ).every(
        field =>
          initialFields[field] ===
          baselineFields[field],
      )

      const matchesAccess =
        initialAccessLevel ===
        baselineAccessLevel

      const matchesCategory =
        initialCategory ===
        baselineFolderSelection.name

      const matchesOCR =
        ocrText === baselineOcrText

      if (
        !matchesFields ||
        !matchesAccess ||
        !matchesCategory ||
        !matchesOCR
      ) {
        return
      }

      awaitingRefreshRef.current = false
    }

    setMemoFields(initialFields)
    setBaselineFields(initialFields)

    setRawOcrText(ocrText)
    setBaselineOcrText(ocrText)

    setAccessLevel(initialAccessLevel)
    setBaselineAccessLevel(
      initialAccessLevel,
    )

    const matchingFolder = categoryFolders.find(
      folder => folder.id === initialFolderId,
    )

    const nextFolder: FolderSelection = {
      name:
        matchingFolder?.name ||
        initialCategory,
      folder: matchingFolder || null,
    }

    setFolderSelection(nextFolder)
    setBaselineFolderSelection(nextFolder)

    savedFolderIdRef.current =
      initialFolderId
  }, [
    documentId,
    initialFields,
    initialAccessLevel,
    initialCategory,
    initialFolderId,
    ocrText,
    editing,
    saving,
    baselineFields,
    baselineAccessLevel,
    baselineFolderSelection.name,
    baselineOcrText,
    categoryFolders,
  ])

  useEffect(() => {
    if (!readOnly) return

    setEditing(false)
    setSaved(false)
    setHasConfirmed(false)
    setErrorMessage('')
  }, [readOnly])

  const hasChanges = useMemo(() => {
    const fieldsChanged = (
      Object.keys(baselineFields) as Array<
        keyof MemoFields
      >
    ).some(
      field =>
        memoFields[field] !==
        baselineFields[field],
    )

    return (
      fieldsChanged ||
      rawOcrText !== baselineOcrText ||
      accessLevel !== baselineAccessLevel ||
      folderChanged
    )
  }, [
    memoFields,
    baselineFields,
    rawOcrText,
    baselineOcrText,
    accessLevel,
    baselineAccessLevel,
    folderChanged,
  ])

  const confidence =
    typeof ocrConfidence === 'number' &&
    Number.isFinite(ocrConfidence)
      ? Math.max(
          0,
          Math.min(100, ocrConfidence),
        )
      : null

  const canEdit = !readOnly && !saving
  const isEditing = editing && !readOnly

  const changeField = (
    field: keyof MemoFields,
    value: string,
  ) => {
    if (readOnly || saving) return

    setMemoFields(current => ({
      ...current,
      [field]: value,
    }))

    setSaved(false)
    setHasConfirmed(false)
    setErrorMessage('')
  }

  // The dropdown supplies the actual folder object
  // for existing folders, or null for new folders.

  const changeCategory = (
    name: string,
    folder: CategoryFolderOption | null,
  ) => {
    if (readOnly || saving) return

    setFolderSelection({
      name: name.trim(),
      folder,
    })

    setSaved(false)
    setHasConfirmed(false)
    setErrorMessage('')
  }

  const startEditing = () => {
    if (readOnly || saving) return

    setEditing(true)
    setSaved(false)
    setHasConfirmed(false)
    setErrorMessage('')
  }

  const cancelEditing = () => {
    setMemoFields({
      ...baselineFields,
    })

    setRawOcrText(baselineOcrText)

    setAccessLevel(
      baselineAccessLevel,
    )

    setFolderSelection({
      ...baselineFolderSelection,
    })

    setEditing(false)
    setErrorMessage('')
  }

  const getLegacyStoragePath = (
    url: string | null | undefined,
  ): string => {
    if (!url) return ''

    try {
      const parsed = new URL(url)

      const prefixes = [
        `/storage/v1/object/sign/${STORAGE_BUCKET}/`,
        `/storage/v1/object/public/${STORAGE_BUCKET}/`,
        `/storage/v1/object/authenticated/${STORAGE_BUCKET}/`,
      ]

      const prefix = prefixes.find(value =>
        parsed.pathname.includes(value),
      )

      if (!prefix) return ''

      const path = decodeURIComponent(
        parsed.pathname.split(prefix)[1] || '',
      )

      return path &&
        !path.split('/').includes('..')
        ? path
        : ''
    } catch {
      return ''
    }
  }

  const handleViewDocument = async () => {
    if (viewingDocument || saving) return

    const tab = window.open(
      '',
      '_blank',
    )

    if (!tab) {
      setErrorMessage(
        'Please allow pop-ups to view the original document.',
      )
      return
    }

    setViewingDocument(true)
    setErrorMessage('')

    try {
      let path = storagePath?.trim() || ''

      if (!path) {
        const { data, error } = await supabase
          .from('documents')
          .select('storage_path')
          .eq('id', documentId)
          .maybeSingle()

        if (error) {
          console.warn(
            '[AdminOCRMetadataReview] Storage lookup failed:',
            error,
          )
        }

        if (
          typeof data?.storage_path ===
          'string'
        ) {
          path = data.storage_path.trim()
        }
      }

      if (!path) {
        path = getLegacyStoragePath(
          documentUrl,
        )
      }

      if (!path) {
        throw new Error(
          'The document Storage path could not be found.',
        )
      }

      const { data, error } =
        await supabase.storage
          .from(STORAGE_BUCKET)
          .download(path)

      if (error) throw error

      if (!data) {
        throw new Error(
          'The original document could not be downloaded.',
        )
      }

      const objectUrl =
        URL.createObjectURL(data)

      tab.location.replace(objectUrl)

      window.setTimeout(
        () => URL.revokeObjectURL(objectUrl),
        5 * 60 * 1000,
      )
    } catch (error) {
      tab.close()

      console.error(
        '[AdminOCRMetadataReview] Document view failed:',
        error,
      )

      setErrorMessage(
        `Unable to view document: ${getErrorMessage(error)}`,
      )
    } finally {
      setViewingDocument(false)
    }
  }

  // Prepare OCR metadata without changing the
  // existing folder identity.
  // Folder identity is handled by the RPC.

  const createUpdatedMetadata =
    (): Partial<DocumentMetadata> => {
      const existingSaved =
        getSavedMetadata(metadata)

      const existingFields =
        getExtractedFields(metadata)

      const clean = (value: string) =>
        value.trim()

      const reference = clean(
        memoFields.memorandumNo,
      )

      const date = clean(memoFields.date)
      const author = clean(memoFields.author)

      const authorRole = clean(
        memoFields.authorRole,
      )

      const notedBy = clean(
        memoFields.notedBy,
      )

      const notedByRole = clean(
        memoFields.notedByRole,
      )

      const subject = clean(
        memoFields.subject,
      )

      const to = clean(memoFields.to)
      const from = clean(memoFields.from)

      const body = memoFields.body

      // Preserve the saved category until the
      // folder-assignment RPC succeeds.
      const persistedCategory =
        baselineFolderSelection.name

      const updatedExtractedFields:
        MetadataRecord = {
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

        category: persistedCategory,

        suggestedAccessLevel: accessLevel,
        suggested_access_level: accessLevel,

        accessLevel,
        access_level: accessLevel,
      }

      return {
        ...existingSaved,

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

        category: persistedCategory,

        department: metadata.department,

        suggestedAccessLevel: accessLevel,
        suggested_access_level: accessLevel,

        accessLevel,
        access_level: accessLevel,

        extractedFields:
          updatedExtractedFields,
      }
    }

  const writeAuditEntries = async (
    previousFields: MemoFields,
    previousOCR: string,
    previousAccess: AccessLevel,
    previousCategory: string,
    previousFolderId: string,
  ) => {
    const documentName =
      fileName || documentId

    const entries: Array<{
      field: ReviewAuditField
      oldValue: string
      newValue: string
    }> = []

    for (
      const field of Object.keys(
        FIELD_LABELS,
      ) as Array<keyof MemoFields>
    ) {
      if (
        previousFields[field] !==
        memoFields[field]
      ) {
        entries.push({
          field,
          oldValue: previousFields[field],
          newValue: memoFields[field],
        })
      }
    }

    if (previousOCR !== rawOcrText) {
      entries.push({
        field: 'rawOcrText',
        oldValue: previousOCR,
        newValue: rawOcrText,
      })
    }

    if (previousAccess !== accessLevel) {
      entries.push({
        field: 'suggestedAccessLevel',
        oldValue:
          accessLevelLabel(previousAccess),
        newValue:
          accessLevelLabel(accessLevel),
      })
    }

    if (
      previousCategory !== category ||
      previousFolderId !==
        savedFolderIdRef.current
    ) {
      entries.push({
        field: 'category',
        oldValue: previousCategory,
        newValue: category,
      })
    }

    const results = await Promise.allSettled(
      entries.map(entry => {
        const label =
          entry.field === 'rawOcrText'
            ? 'Raw OCR Result'
            : entry.field ===
                'suggestedAccessLevel'
              ? 'Suggested Access Level'
              : entry.field === 'category'
                ? 'Category'
                : FIELD_LABELS[entry.field]

        const isLongText =
          entry.field === 'body' ||
          entry.field === 'rawOcrText'

        const details = isLongText
          ? `Updated ${label} for "${documentName}". Previous length: ${entry.oldValue.length} characters. New length: ${entry.newValue.length} characters.`
          : `Updated ${label} for "${documentName}". Previous value: ${formatAuditValue(entry.oldValue)}. New value: ${formatAuditValue(entry.newValue)}.`

        return logAction(
          AUDIT_ACTIONS[entry.field],
          'document',
          details,
          {
            documentId,
            documentName,
            target: documentName,
            userId,
            userName: userName || userId,
            source:
              'Admin OCR Document Review',
            fieldName: label,

            oldValue: isLongText
              ? undefined
              : entry.oldValue,

            newValue: isLongText
              ? undefined
              : entry.newValue,

            oldCharacterCount:
              entry.oldValue.length,

            newCharacterCount:
              entry.newValue.length,
          },
        )
      }),
    )

    if (
      results.some(
        result =>
          result.status === 'rejected',
      )
    ) {
      console.error(
        '[AdminOCRMetadataReview] Some audit entries failed.',
        results,
      )
    }
  }

  // Assign an existing folder or create an
  // Admin-owned folder using the Supabase RPC.

  const assignCategoryFolder =
    async (): Promise<{
      folderId: string
      folder: CategoryFolderOption
    }> => {
      const selectedFolder =
        folderSelection.folder

      const { data, error } =
        await supabase.rpc(
          'assign_admin_ocr_folder',
          {
            p_document_id: documentId,

            p_folder_id:
              selectedFolder?.id || null,

            p_new_folder_name:
              selectedFolder
                ? null
                : category.trim(),
          },
        )

      if (error) throw error

      const folderId = getString(data)

      if (!folderId) {
        throw new Error(
          'Folder assignment did not return a folder ID.',
        )
      }

      if (
        selectedFolder &&
        selectedFolder.id === folderId
      ) {
        return {
          folderId,
          folder: selectedFolder,
        }
      }

      const {
        data: folderData,
        error: folderError,
      } = await supabase
        .from('document_folders')
        .select(
          'id, name, folder_ownership, created_by',
        )
        .eq('id', folderId)
        .single()

      if (folderError) throw folderError

      if (!folderData) {
        throw new Error(
          'Assigned folder could not be retrieved.',
        )
      }

      const resolvedFolder:
        CategoryFolderOption = {
        id: folderData.id,
        name: folderData.name,

        ownership:
          folderData.folder_ownership ===
          'staff'
            ? 'staff'
            : 'admin',

        createdBy:
          folderData.created_by,
      }

      return {
        folderId,
        folder: resolvedFolder,
      }
    }

  const handleSaveChanges = async () => {
    if (readOnly) {
      setErrorMessage(
        'This document is in Trash. Restore its folder before editing or saving OCR information.',
      )
      return
    }

    if (saving) return

    if (!editing) {
      setErrorMessage(
        'Click Edit OCR Result before saving changes.',
      )
      return
    }

    if (!userId || !documentId) {
      setErrorMessage(
        'Your user session or document ID is unavailable.',
      )
      return
    }

    if (!hasChanges) {
      setErrorMessage(
        'There are no changes to save.',
      )
      return
    }

    if (!category.trim()) {
      setErrorMessage(
        'Category is required.',
      )
      return
    }

    if (folderChanged && foldersError) {
      setErrorMessage(
        'Category folders could not be loaded. Please refresh and try again.',
      )
      return
    }

    setSaving(true)
    setSaved(false)
    setErrorMessage('')

    try {
      const previousFields = {
        ...baselineFields,
      }

      const previousOCR =
        baselineOcrText

      const previousAccess =
        baselineAccessLevel

      const previousCategory =
        baselineFolderSelection.name

      const previousFolderId =
        savedFolderIdRef.current

      const updatedMetadata =
        createUpdatedMetadata()

      // Step 1: Save OCR metadata.
      await updateDocumentMetadata(
        documentId,
        updatedMetadata,
        userId,
        userName,
      )

      // Step 2: Save corrected OCR text.
      if (
        rawOcrText !== baselineOcrText
      ) {
        await updateDocumentExtractedText(
          documentId,
          rawOcrText,
          userId,
          userName,
        )
      }

      // Step 3: Assign category folder.
      // The RPC updates the category and
      // folder identity together.
      let finalSelection = folderSelection

      if (folderChanged) {
        const assignment =
          await assignCategoryFolder()

        finalSelection = {
          name: assignment.folder.name,
          folder: assignment.folder,
        }

        savedFolderIdRef.current =
          assignment.folderId

        setCategoryFolders(current => {
          const exists = current.some(
            folder =>
              folder.id ===
              assignment.folderId,
          )

          return exists
            ? current
            : [
                ...current,
                assignment.folder,
              ]
        })

        setFolderSelection(
          finalSelection,
        )
      }

      // Step 4: Record changes.
      await writeAuditEntries(
        previousFields,
        previousOCR,
        previousAccess,
        previousCategory,
        previousFolderId,
      )

      awaitingRefreshRef.current = true

      setBaselineFields({
        ...memoFields,
      })

      setBaselineOcrText(rawOcrText)

      setBaselineAccessLevel(
        accessLevel,
      )

      setBaselineFolderSelection(
        finalSelection,
      )

      setEditing(false)
      setSaved(true)
      setHasConfirmed(false)
      setErrorMessage('')

      onSaved?.()
    } catch (error) {
      console.error(
        '[AdminOCRMetadataReview] Save failed:',
        error,
      )

      setErrorMessage(
        `Failed to save OCR corrections or assign category folder: ${getErrorMessage(error)}. Some earlier changes may already have been saved.`,
      )
    } finally {
      setSaving(false)
    }
  }

  const handleConfirmOCR = async () => {
    if (readOnly) {
      setErrorMessage(
        'OCR confirmation is unavailable while this document is in Trash. Restore its folder first.',
      )
      return
    }

    if (saving) return

    if (!userId || !documentId) {
      setErrorMessage(
        'Your user session or document ID is unavailable.',
      )
      return
    }

    if (editing || hasChanges) {
      setErrorMessage(
        'Please save your changes before confirming the OCR result.',
      )
      return
    }

    if (!category.trim()) {
      setErrorMessage(
        'Category is required before confirming OCR.',
      )
      return
    }

    if (hasConfirmed) return

    setSaving(true)
    setErrorMessage('')

    try {
      await updateDocumentStatus(
        documentId,
        'Verified',
        'admin_ocr_confirmed',
        userId,
        userName,
        'Admin confirmed the OCR metadata for this verified document.',
      )

      try {
        await logAction(
          'OCR Review Confirmed',
          'document',
          `Admin confirmed OCR corrections for "${fileName || documentId}". The verified document OCR review is complete.`,
          {
            documentId,
            documentName:
              fileName || documentId,
            target:
              fileName || documentId,
            userId,
            userName:
              userName || userId,
            source:
              'Admin OCR Document Review',
            status: 'Verified',
            currentStage:
              'admin_ocr_confirmed',
            confirmedAt:
              new Date().toISOString(),
          },
        )
      } catch (auditError) {
        console.error(
          '[AdminOCRMetadataReview] Confirmation audit failed:',
          auditError,
        )
      }

      setHasConfirmed(true)
      setSaved(true)
      setErrorMessage('')

      onSaved?.()
    } catch (error) {
      console.error(
        '[AdminOCRMetadataReview] Confirmation failed:',
        error,
      )

      setErrorMessage(
        `Failed to confirm OCR: ${getErrorMessage(error)}`,
      )
    } finally {
      setSaving(false)
    }
  }

  const fields: Array<{
    field: keyof MemoFields
    label: string
    placeholder: string
    icon: ReactNode
  }> = [
    {
      field: 'memorandumNo',
      label: 'Reference',
      placeholder:
        'Enter complete reference including prefix',
      icon: (
        <Hash className="h-4 w-4 text-blue-500" />
      ),
    },
    {
      field: 'author',
      label: 'Author (Prepared By)',
      placeholder:
        'Enter author name',
      icon: (
        <UserRound className="h-4 w-4 text-blue-500" />
      ),
    },
    {
      field: 'date',
      label: 'Date',
      placeholder:
        'Enter document date',
      icon: (
        <Calendar className="h-4 w-4 text-blue-500" />
      ),
    },
    {
      field: 'authorRole',
      label:
        'Role / Position (Prepared By)',
      placeholder:
        'Enter prepared by role',
      icon: (
        <BriefcaseBusiness className="h-4 w-4 text-blue-500" />
      ),
    },
    {
      field: 'from',
      label: 'From',
      placeholder:
        'Enter sender',
      icon: (
        <User className="h-4 w-4 text-blue-500" />
      ),
    },
    {
      field: 'notedBy',
      label: 'Noted By',
      placeholder:
        'Enter noting signatory',
      icon: (
        <UserRound className="h-4 w-4 text-blue-500" />
      ),
    },
    {
      field: 'to',
      label: 'To',
      placeholder:
        'Enter recipient',
      icon: (
        <User className="h-4 w-4 text-blue-500" />
      ),
    },
    {
      field: 'notedByRole',
      label:
        'Role / Position (Noted By)',
      placeholder:
        'Enter noting signatory role',
      icon: (
        <BriefcaseBusiness className="h-4 w-4 text-blue-500" />
      ),
    },
  ]

  return (
    <div className="min-w-0 space-y-6">
      {/* DOCUMENT HEADER */}

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <div
              className={`shrink-0 rounded-xl p-3 ${
                readOnly
                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                  : 'bg-blue-100 text-blue-600 dark:bg-blue-950/50 dark:text-blue-300'
              }`}
            >
              {readOnly ? (
                <LockKeyhole className="h-6 w-6" />
              ) : (
                <FileText className="h-6 w-6" />
              )}
            </div>

            <div className="min-w-0">
              <h2 className="break-words text-xl font-semibold leading-7 text-slate-900 dark:text-white">
                {fileName ||
                  'OCR Document Review'}
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
                {readOnly
                  ? 'This document is currently in Trash. Its OCR information is available for viewing only.'
                  : 'Review, correct, and confirm the OCR information for this verified document.'}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                    readOnly
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                      : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                  }`}
                >
                  {readOnly ? (
                    <LockKeyhole className="h-3.5 w-3.5" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}

                  {readOnly
                    ? 'In Trash'
                    : 'Verified'}
                </span>

                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                  <Shield className="h-3.5 w-3.5" />

                  OCR{' '}

                  {confidence === null
                    ? 'Unavailable'
                    : `${confidence.toFixed(1)}%`}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              void handleViewDocument()
            }
            disabled={
              viewingDocument || saving
            }
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {viewingDocument ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Eye className="h-4 w-4" />
            )}

            View Document
          </button>
        </div>
      </div>

      {/* TRASH NOTICE */}

      {readOnly && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-5 dark:border-amber-800 dark:bg-amber-950/20"
        >
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400" />

          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-amber-900 dark:text-amber-200">
              Read-Only Document — In Trash
            </h3>

            <p className="mt-1 text-sm leading-6 text-amber-800 dark:text-amber-300">
              The folder containing this
              document has been moved to
              Trash. You can review its saved
              OCR information and view the
              original document, but editing,
              saving corrections, and
              confirming OCR are unavailable.
            </p>

            <p className="mt-2 text-sm font-medium text-amber-900 dark:text-amber-200">
              Restore the folder from Admin
              Trash Management to enable
              editing again.
            </p>
          </div>
        </div>
      )}

      {/* ERROR MESSAGE */}

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />

          <div className="min-w-0 flex-1">
            <p className="font-semibold">
              Something went wrong
            </p>

            <p className="mt-1 break-words leading-6">
              {errorMessage}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              setErrorMessage('')
            }
            aria-label="Dismiss error"
            className="rounded-lg p-1 hover:bg-red-100 dark:hover:bg-red-900/30"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* SUCCESS MESSAGE */}

      {!readOnly && saved && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />

          <div>
            <p className="font-semibold">
              {hasConfirmed
                ? 'OCR Confirmed'
                : 'OCR Corrections Saved'}
            </p>

            <p className="mt-1 leading-6">
              {hasConfirmed
                ? 'The corrected OCR information has been confirmed for this verified document.'
                : 'Your corrections and category assignment have been saved. Click Confirm OCR to complete the review.'}
            </p>
          </div>
        </div>
      )}

      {/* DOCUMENT INFORMATION */}

      <section className="min-w-0 overflow-visible rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-col gap-4 border-b border-slate-200 px-5 py-5 dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />

              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                Document Information
              </h3>
            </div>

            <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
              {readOnly
                ? 'Saved document information is displayed below in read-only mode.'
                : 'Review the extracted information and correct any inaccurate fields.'}
            </p>
          </div>

          {!readOnly && !isEditing && (
            <button
              type="button"
              onClick={startEditing}
              disabled={!canEdit}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-950/60"
            >
              <Pencil className="h-4 w-4" />
              Edit OCR Result
            </button>
          )}

          {readOnly && (
            <span className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
              <LockKeyhole className="h-4 w-4" />
              Viewing Only
            </span>
          )}
        </div>

        <div className="space-y-7 p-5 sm:p-6">
          {/* ACCESS LEVEL AND CATEGORY */}

          <div className="grid grid-cols-1 gap-x-6 gap-y-5 xl:grid-cols-2">
            <div className="min-w-0">
              <label
                htmlFor="ocr-suggested-access-level"
                className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                <Shield className="h-4 w-4 text-blue-500" />
                Suggested Access Level
              </label>

              {isEditing ? (
                <select
                  id="ocr-suggested-access-level"
                  value={accessLevel}
                  disabled={!canEdit}
                  onChange={event => {
                    if (readOnly) return

                    setAccessLevel(
                      normalizeAccessLevel(
                        event.target.value,
                      ),
                    )

                    setSaved(false)
                    setHasConfirmed(false)
                    setErrorMessage('')
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm leading-6 text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                >
                  <option value="department">
                    Department-Specific
                  </option>

                  <option value="public">
                    General Institution
                  </option>
                </select>
              ) : (
                <div className="min-h-12 w-full break-words rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
                  {accessLevelLabel(
                    accessLevel,
                  )}
                </div>
              )}
            </div>

            {/* CATEGORY FOLDER */}

            <div className="relative z-20 min-w-0">
              <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                <Tag className="h-4 w-4 text-blue-500" />
                Category
              </label>

              {isEditing ? (
                <>
                  <CategoryFolderDropdown
                    value={category}
                    options={categoryFolders}
                    disabled={
                      !canEdit ||
                      foldersLoading ||
                      Boolean(foldersError)
                    }
                    onChange={changeCategory}
                  />

                  {foldersLoading && (
                    <p className="mt-2 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Loading Staff and Admin
                      folders...
                    </p>
                  )}

                  {foldersError && (
                    <p className="mt-2 text-xs text-red-600 dark:text-red-400">
                      Unable to load category
                      folders: {foldersError}
                    </p>
                  )}

                  {!foldersLoading &&
                    !foldersError && (
                      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                        Select an existing Staff
                        or Admin folder, or enter
                        a new category name.
                        New folders will be
                        Admin-owned.
                      </p>
                    )}

                  {folderSelection.folder && (
                    <p className="mt-2 text-xs font-medium text-blue-600 dark:text-blue-400">
                      Selected:{' '}
                      {folderSelection.folder
                        .ownership === 'staff'
                        ? 'Staff Folder'
                        : 'Admin Folder'}
                    </p>
                  )}

                  {folderChanged &&
                    !folderSelection.folder &&
                    category.trim() && (
                      <p className="mt-2 text-xs font-medium text-blue-600 dark:text-blue-400">
                        New Admin-owned folder
                        will be created when
                        you save.
                      </p>
                    )}
                </>
              ) : (
                <div className="min-h-12 w-full break-words rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
                  {category || (
                    <span className="italic text-slate-400 dark:text-slate-500">
                      Not detected
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* EXTRACTED METADATA */}

          <div className="border-t border-slate-200 pt-6 dark:border-slate-700">
            <h4 className="mb-5 text-base font-semibold text-slate-900 dark:text-white">
              Extracted Metadata
            </h4>

            <div className="grid grid-cols-1 gap-x-6 gap-y-5 xl:grid-cols-2">
              {fields.map(item => (
                <MemoField
                  key={item.field}
                  label={item.label}
                  value={
                    memoFields[item.field]
                  }
                  editing={isEditing}
                  disabled={!canEdit}
                  onChange={value =>
                    changeField(
                      item.field,
                      value,
                    )
                  }
                  placeholder={
                    item.placeholder
                  }
                  icon={item.icon}
                />
              ))}
            </div>
          </div>

          {/* SUBJECT */}

          <div className="border-t border-slate-200 pt-6 dark:border-slate-700">
            <MemoField
              label="Subject"
              value={memoFields.subject}
              editing={isEditing}
              disabled={!canEdit}
              onChange={value =>
                changeField(
                  'subject',
                  value,
                )
              }
              placeholder="Enter document subject"
              icon={
                <Tag className="h-4 w-4 text-blue-500" />
              }
              multiline
              rows={3}
            />
          </div>

          {/* TEXT BODY */}

          <div className="border-t border-slate-200 pt-6 dark:border-slate-700">
            <div className="max-h-80 overflow-y-auto rounded-xl">
              <MemoField
                label="Text Body"
                value={memoFields.body}
                editing={isEditing}
                disabled={!canEdit}
                onChange={value =>
                  changeField(
                    'body',
                    value,
                  )
                }
                placeholder="Enter corrected document text"
                icon={
                  <FileText className="h-4 w-4 text-blue-500" />
                }
                multiline
                rows={8}
              />
            </div>
          </div>
        </div>
      </section>

      {/* RAW OCR RESULT */}

      <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="border-b border-slate-200 px-5 py-5 dark:border-slate-700 sm:px-6">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-blue-600 dark:text-blue-400" />

            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              Raw OCR Result
            </h3>
          </div>

          <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
            {readOnly
              ? 'The extracted text is available for viewing. Editing is disabled while the document is in Trash.'
              : 'Full extracted text. Corrections here are saved separately from the original uploaded file.'}
          </p>
        </div>

        <div className="p-5 sm:p-6">
          {isEditing ? (
            <textarea
              value={rawOcrText}
              disabled={!canEdit}
              onChange={event => {
                if (readOnly) return

                setRawOcrText(
                  event.target.value,
                )

                setSaved(false)
                setHasConfirmed(false)
                setErrorMessage('')
              }}
              rows={12}
              placeholder="Raw OCR text will appear here."
              className="w-full resize-y rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm leading-7 text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
            />
          ) : (
            <div className="max-h-80 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm leading-7 text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
              {rawOcrText || (
                <span className="italic text-slate-400 dark:text-slate-500">
                  No OCR text available.
                </span>
              )}
            </div>
          )}
        </div>
      </section>

      {/* ACTIONS */}

      {!readOnly && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-6">
          <div className="mb-5 flex items-start gap-3">
            <Send className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />

            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                Actions
              </h3>

              <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">
                Save your corrections and
                category folder assignment
                first, then confirm the OCR
                result.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-3">
            {isEditing ? (
              <>
                <button
                  type="button"
                  onClick={cancelEditing}
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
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
                    saving || !hasChanges
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}

                  {saving
                    ? 'Saving...'
                    : 'Save Changes'}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={startEditing}
                  disabled={!canEdit}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-5 py-3 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-950/60"
                >
                  <Pencil className="h-4 w-4" />
                  Edit OCR Result
                </button>

                <button
                  type="button"
                  onClick={() =>
                    void handleConfirmOCR()
                  }
                  disabled={
                    saving ||
                    hasConfirmed ||
                    hasChanges
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}

                  {hasConfirmed
                    ? 'OCR Confirmed'
                    : 'Confirm OCR'}
                </button>
              </>
            )}
          </div>
        </section>
      )}
    </div>
  )
}