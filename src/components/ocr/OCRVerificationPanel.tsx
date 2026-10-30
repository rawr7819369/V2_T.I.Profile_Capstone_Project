import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  AlertTriangle, BookOpen, BriefcaseBusiness, Calendar, CheckCircle2,
  FileText, Hash, Pencil, Send, Shield, Tag, User, UserRound, X,
} from 'lucide-react'
import type { ClassificationResult } from '../../lib/documentClassifier'
type AccessLevel = 'department' | 'public'
type RecordValue = Record<string, unknown>
type Metadata = ClassificationResult['metadata']
type OCRMetadataEdit = Partial<Metadata> & {
  suggestedAccessLevel?: AccessLevel
  accessLevel?: AccessLevel
  access_level?: AccessLevel
}
interface OCRVerificationPanelProps {
  classification: ClassificationResult
  fileName: string
  ocrText?: string
  ocrConfidence?: number | null
  onAccept: () => void
  onEdit: (editedData: OCRMetadataEdit) => void
  isAdmin?: boolean
  staffDepartment?: string
}
interface MemoFields {
  date: string
  memorandumNo: string
  to: string
  from: string
  author: string
  authorRole: string
  notedBy: string
  notedByRole: string
  subject: string
  body: string
}
interface Signatory { name: string; role: string }
function asRecord(value: unknown): RecordValue {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as RecordValue : {}
}
function getString(value: unknown): string {
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  if (Array.isArray(value)) return value.map(getString).filter(Boolean).join(' / ')
  return ''
}
function savedValue(fields: RecordValue, keys: string[], fallback = ''): string {
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(fields, key)) return getString(fields[key])
  }
  return fallback
}
function normalizeAccessLevel(value: unknown): AccessLevel {
  const normalized = getString(value).toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ')
  return [
    'public', 'general institution', 'general department', 'general departments',
    'institution wide', 'all departments',
  ].includes(normalized) ? 'public' : 'department'
}
function getAccessLevel(metadata: Metadata): AccessLevel {
  const record = asRecord(metadata)
  const fields = asRecord(record.extractedFields)
  return normalizeAccessLevel(
    record.suggestedAccessLevel ?? record.accessLevel ?? record.access_level ??
    fields.suggestedAccessLevel ?? fields.accessLevel,
  )
}
function getCategory(metadata: Metadata, staffDepartment: string, notedByRole: string): string {
  return notedByRole.trim() || staffDepartment.trim() || getString(metadata.department) || getString(metadata.category)
}
function getSignatories(ocrText: string): { prepared: Signatory; noted: Signatory } {
  const lines = ocrText.replace(/\r\n?/g, '\n').split('\n')
    .map(line => line.replace(/\s+/g, ' ').trim()).filter(Boolean)
  const extract = (label: 'prepared' | 'noted'): Signatory => {
    const pattern = label === 'prepared'
      ? /^prepared\s+by\s*:?\s*(.*)$/i
      : /^noted\s+by\s*:?\s*(.*)$/i
    const index = lines.findIndex(line => pattern.test(line))
    if (index < 0) return { name: '', role: '' }
    let name = lines[index].match(pattern)?.[1]?.trim() ?? ''
    let role = ''
    for (let i = index + 1; i < Math.min(lines.length, index + 7); i += 1) {
      const line = lines[i]
      if (/^(?:prepared|noted|approved|reviewed|certified)\s+by\s*:/i.test(line)) break
      if (/^\(?\s*(?:sgd\.?|signed|signature|e-signed)\s*\)?$/i.test(line)) continue
      if (!name) name = line
      else { role = line; break }
    }
    return { name, role }
  }
  return { prepared: extract('prepared'), noted: extract('noted') }
}
function getMemoFields(classification: ClassificationResult, ocrText: string): MemoFields {
  const metadata = classification.metadata
  const fields = asRecord(metadata.extractedFields)
  const signatures = getSignatories(ocrText)
  return {
    date: savedValue(fields, ['date', 'publicationDate', 'dateIssued', 'dates'], getString(metadata.dateIssued)),
    memorandumNo: savedValue(fields, ['referenceNumber', 'memorandumNo', 'communicationNo', 'referenceNumbers'], getString(metadata.referenceNumber)),
    to: savedValue(fields, ['to', 'recipient'], getString(metadata.recipient)),
    from: savedValue(fields, ['from']),
    author: savedValue(fields, ['author', 'preparedBy'], getString(metadata.author) || signatures.prepared.name),
    authorRole: savedValue(fields, ['authorRole', 'preparedByRole', 'rolePositionPreparedBy'], signatures.prepared.role),
    notedBy: savedValue(fields, ['notedBy', 'noted_by'], signatures.noted.name),
    notedByRole: savedValue(fields, ['notedByRole', 'noted_by_role', 'rolePositionNotedBy'], signatures.noted.role),
    subject: savedValue(fields, ['subject'], getString(metadata.title)),
    body: savedValue(fields, ['body'], ocrText),
  }
}
interface TextFieldProps {
  label: string
  value: string
  editing: boolean
  onChange: (value: string) => void
  icon?: ReactNode
  placeholder?: string
}
function TextField({ label, value, editing, onChange, icon, placeholder }: TextFieldProps) {
  return (
    <div className="min-w-0">
      <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">{icon}{label}</label>
      <input type="text" value={value} disabled={!editing} placeholder={placeholder}
        onChange={event => onChange(event.target.value)}
        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 disabled:cursor-default dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" />
    </div>
  )
}
interface TextAreaFieldProps extends TextFieldProps { rows?: number }
function TextAreaField({ label, value, editing, onChange, rows = 4, icon, placeholder }: TextAreaFieldProps) {
  return (
    <div className="md:col-span-2">
      <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">{icon}{label}</label>
      <textarea value={value} disabled={!editing} rows={rows} placeholder={placeholder}
        onChange={event => onChange(event.target.value)}
        className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 disabled:cursor-default dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500" />
    </div>
  )
}
export default function OCRVerificationPanel({
  classification, fileName, ocrText = '', ocrConfidence, onAccept, onEdit,
  isAdmin = false, staffDepartment = '',
}: OCRVerificationPanelProps) {
  const [memoFields, setMemoFields] = useState<MemoFields>(() => getMemoFields(classification, ocrText))
  const [category, setCategory] = useState(() => getCategory(classification.metadata, staffDepartment, getMemoFields(classification, ocrText).notedByRole))
  const [accessLevel, setAccessLevel] = useState<AccessLevel>(() => getAccessLevel(classification.metadata))
  const [editing, setEditing] = useState(false)
  const [hasChanges, setHasChanges] = useState(false)
  const [hasConfirmed, setHasConfirmed] = useState(false)
  const [categoryError, setCategoryError] = useState(false)
  const [warning, setWarning] = useState<null | 'category' | 'save'>(null)
  const categoryInputRef = useRef<HTMLInputElement>(null)
  const warningCloseRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!warning) return
    warningCloseRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setWarning(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [warning])
  const editCategory = () => {
    setWarning(null)
    setEditing(true)
    setHasConfirmed(false)
    requestAnimationFrame(() => {
      categoryInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      categoryInputRef.current?.focus()
    })
  }
  const categoryManuallyEdited = useRef(false)
  const displayedDepartment =
    staffDepartment.trim() ||
    getString(classification.metadata.department)
  const confidence = typeof ocrConfidence === 'number' && Number.isFinite(ocrConfidence)
    ? Math.max(0, Math.min(100, ocrConfidence)) : null
  useEffect(() => {
    setMemoFields(getMemoFields(classification, ocrText))
    setCategory(categoryManuallyEdited.current
      ? getString(classification.metadata.category)
      : getCategory(classification.metadata, staffDepartment, getMemoFields(classification, ocrText).notedByRole))
    setAccessLevel(getAccessLevel(classification.metadata))
    setEditing(false)
    setHasChanges(false)
    setHasConfirmed(false)
  }, [classification, ocrText, staffDepartment, fileName])
  // Persist the initial category to the parent classification without changing Noted By.
  useEffect(() => {
    if (categoryManuallyEdited.current) return
    const initial = getCategory(classification.metadata, staffDepartment, memoFields.notedByRole)
    if (!initial || getString(classification.metadata.category) === initial) return
    const metadata = classification.metadata
    onEdit({
      ...metadata,
      category: initial,
    })
  }, [classification, staffDepartment, memoFields.notedByRole, onEdit])
  const markChanged = () => { setHasChanges(true); setHasConfirmed(false) }
  const updateField = (field: keyof MemoFields, value: string) => {
    setMemoFields(previous => ({ ...previous, [field]: value }))
    markChanged()
  }
  const updateAccessLevel = (value: string) => {
    if (value !== 'department' && value !== 'public') return
    setAccessLevel(value)
    markChanged()
  }
  const handleSaveChanges = () => {
    if (!category.trim()) {
      setCategoryError(true)
      setWarning('category')
      return
    }
    setCategoryError(false)
    const existingMetadata = classification.metadata
    const existingFields = asRecord(existingMetadata.extractedFields)
    const reference = memoFields.memorandumNo.trim()
    const notedByRole = memoFields.notedByRole.trim()
    const updatedExtractedFields: RecordValue = {
      ...existingFields,
      date: memoFields.date, dateIssued: memoFields.date, publicationDate: memoFields.date,
      dates: memoFields.date ? [memoFields.date] : [],
      referenceNumber: reference, memorandumNo: reference, communicationNo: reference,
      referenceNumbers: reference ? [reference] : [],
      to: memoFields.to, recipient: memoFields.to, from: memoFields.from,
      author: memoFields.author, preparedBy: memoFields.author,
      authorRole: memoFields.authorRole, preparedByRole: memoFields.authorRole,
      rolePositionPreparedBy: memoFields.authorRole,
      notedBy: memoFields.notedBy, noted_by: memoFields.notedBy,
      notedByRole, noted_by_role: notedByRole, rolePositionNotedBy: notedByRole,
      subject: memoFields.subject, body: memoFields.body,
      category: category.trim(), suggestedAccessLevel: accessLevel, accessLevel,
    }
    onEdit({
      ...existingMetadata,
      title: memoFields.subject,
      referenceNumber: reference,
      dateIssued: memoFields.date,
      author: memoFields.author,
      recipient: memoFields.to,
      category: category.trim(),
      department: displayedDepartment,
      suggestedAccessLevel: accessLevel, accessLevel, access_level: accessLevel,
      extractedFields: updatedExtractedFields,
    })
    setEditing(false)
    setHasChanges(false)
    setHasConfirmed(false)
  }
  const handleCancelEdit = () => {
    setMemoFields(getMemoFields(classification, ocrText))
    setCategory(getString(classification.metadata.category) || getCategory(classification.metadata, staffDepartment, getMemoFields(classification, ocrText).notedByRole))
    setAccessLevel(getAccessLevel(classification.metadata))
    setEditing(false)
    setHasChanges(false)
    setHasConfirmed(false)
  }
  const handleConfirmOCR = () => {
    if (!category.trim()) {
      setCategoryError(true)
      setWarning('category')
      return
    }
    if (editing || hasChanges) {
      setWarning('save')
      return
    }
    setHasConfirmed(true)
    onAccept()
  }
  return (
    <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div className="border-b border-slate-200 bg-slate-50 px-5 py-4 dark:border-slate-700 dark:bg-slate-800/60">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-center gap-2">
            <div className="rounded-xl bg-blue-100 p-2 text-blue-600 dark:bg-blue-400/10 dark:text-blue-300"><FileText className="h-5 w-5" /></div>
            <div className="min-w-0">
              <h3 className="font-semibold text-slate-900 dark:text-white">OCR Analysis Result</h3>
              <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">{fileName}</p>
            </div>
          </div>
          <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-400/10 dark:text-blue-300">
            OCR Confidence: {confidence === null ? 'Unavailable' : `${confidence.toFixed(1)}%`}
          </span>
        </div>
      </div>
      <div className="space-y-6 p-5">
        <section>
          <div className="mb-3 flex items-center gap-2"><Tag className="h-4 w-4 text-blue-600 dark:text-blue-300" /><h4 className="text-sm font-semibold text-slate-900 dark:text-white">Document Classification</h4></div>
          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
              <label htmlFor="document-category" className="text-xs font-medium text-slate-500 dark:text-slate-400">Category</label>
              <input ref={categoryInputRef} aria-invalid={categoryError} id="document-category" type="text" value={category} disabled={!editing}
                onChange={event => { categoryManuallyEdited.current = true; setCategory(event.target.value); setCategoryError(false); markChanged() }}
                placeholder="Enter document category"
                className={`mt-2 w-full rounded-xl border bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:ring-2 disabled:cursor-default dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500 ${categoryError ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20 dark:border-red-400' : 'border-slate-200 focus:border-blue-400 focus:ring-blue-400/20 dark:border-slate-700'}`} />
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">Saved as the document category; independent of the Noted By position.</p>
                {categoryError && <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400" role="alert">Category is required.</p>}
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Department</p>
              <p className="mt-2 break-words text-sm font-semibold text-slate-900 dark:text-white">{displayedDepartment || 'Department not assigned'}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
              <label htmlFor="document-access-level" className="text-xs font-medium text-slate-500 dark:text-slate-400">Suggested Access Level</label>
              <div className="mt-2 flex items-center gap-2">
                <Shield className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
                <select id="document-access-level" value={accessLevel} disabled={!editing}
                  onChange={event => updateAccessLevel(event.target.value)}
                  className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 disabled:cursor-default dark:border-slate-700 dark:bg-slate-900 dark:text-white">
                  <option value="department">Department-Specific</option>
                  <option value="public">General Institution</option>
                </select>
              </div>
            </div>
          </div>
        </section>
        <section>
          <div className="mb-3 flex items-center gap-2"><BookOpen className="h-4 w-4 text-blue-600 dark:text-blue-300" /><h4 className="text-sm font-semibold text-slate-900 dark:text-white">Document Information</h4></div>
          <div className="grid gap-4 md:grid-cols-2">
            <TextField label="REFERENCE" value={memoFields.memorandumNo} editing={editing} onChange={value => updateField('memorandumNo', value)} icon={<Hash className="h-3.5 w-3.5" />} placeholder="Enter complete reference, including prefix" />
            <TextField label="AUTHOR (PREPARED BY)" value={memoFields.author} editing={editing} onChange={value => updateField('author', value)} icon={<UserRound className="h-3.5 w-3.5" />} placeholder="Enter Prepared By author" />
            <TextField label="DATE" value={memoFields.date} editing={editing} onChange={value => updateField('date', value)} icon={<Calendar className="h-3.5 w-3.5" />} placeholder="Enter document date" />
            <TextField label="ROLE / POSITION (PREPARED BY)" value={memoFields.authorRole} editing={editing} onChange={value => updateField('authorRole', value)} icon={<BriefcaseBusiness className="h-3.5 w-3.5" />} placeholder="Enter Prepared By role or position" />
            <TextField label="FROM" value={memoFields.from} editing={editing} onChange={value => updateField('from', value)} icon={<User className="h-3.5 w-3.5" />} placeholder="Enter sender" />
            <TextField label="NOTED BY" value={memoFields.notedBy} editing={editing} onChange={value => updateField('notedBy', value)} icon={<UserRound className="h-3.5 w-3.5" />} placeholder="Enter Noted By name" />
            <TextField label="TO" value={memoFields.to} editing={editing} onChange={value => updateField('to', value)} icon={<User className="h-3.5 w-3.5" />} placeholder="Enter recipient" />
            <TextField label="ROLE / POSITION (NOTED BY)" value={memoFields.notedByRole} editing={editing} onChange={value => updateField('notedByRole', value)} icon={<BriefcaseBusiness className="h-3.5 w-3.5" />} placeholder="Enter Noted By role or position" />
            <TextAreaField label="SUBJECT" value={memoFields.subject} editing={editing} onChange={value => updateField('subject', value)} rows={3} icon={<FileText className="h-3.5 w-3.5" />} placeholder="Enter complete document subject" />
            <TextAreaField label="TEXT BODY" value={memoFields.body} editing={editing} onChange={value => updateField('body', value)} rows={12} icon={<BookOpen className="h-3.5 w-3.5" />} placeholder="Enter or correct document text" />
            {ocrText && <div className="md:col-span-2">
              <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300"><FileText className="h-3.5 w-3.5" />RAW OCR TEXT</label>
              <textarea value={ocrText} readOnly rows={8} className="w-full resize-y rounded-xl border border-slate-200 bg-slate-100 px-3 py-3 text-sm leading-6 text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300" />
            </div>}
          </div>
        </section>
        {hasConfirmed && <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/40 dark:bg-emerald-900/20">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-300" />
          <div><p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">OCR result confirmed</p><p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">The reviewed OCR information is ready to be submitted to Admin.</p></div>
        </div>}
        {!hasConfirmed && !editing && <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-900/40 dark:bg-blue-950/30">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-300" />
          <div><p className="text-sm font-semibold text-blue-800 dark:text-blue-300">Please verify the OCR result</p><p className="mt-1 text-xs text-blue-700 dark:text-blue-400">Review the extracted document information, reference, author, date, and signatory roles before submitting it to Admin.</p></div>
        </div>}
        <div className="flex flex-col gap-3 border-t border-slate-200 pt-5 dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {!editing && <button type="button" onClick={() => { setEditing(true); setHasConfirmed(false) }} className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 active:scale-[0.98] dark:border-blue-400/20 dark:bg-blue-400/10 dark:text-blue-300"><Pencil className="h-4 w-4" />Edit OCR Result</button>}
            {editing && <>
              <button type="button" onClick={handleSaveChanges} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 active:scale-[0.98]"><CheckCircle2 className="h-4 w-4" />Save Changes</button>
              <button type="button" onClick={handleCancelEdit} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"><X className="h-4 w-4" />Cancel</button>
            </>}
          </div>
          {!editing && <button type="button" onClick={handleConfirmOCR} disabled={hasConfirmed}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition active:scale-[0.98] ${hasConfirmed ? 'cursor-not-allowed bg-emerald-500' : 'bg-gradient-to-r from-emerald-500 to-green-600 hover:-translate-y-0.5 hover:from-emerald-600 hover:to-green-700'}`}>
            {hasConfirmed ? <><CheckCircle2 className="h-4 w-4" />OCR Confirmed</> : <><Send className="h-4 w-4" />{isAdmin ? 'Process Document' : 'Confirm OCR'}</>}
          </button>}
        </div>
      </div>
      {warning && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-[3px]" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setWarning(null) }}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="ocr-warning-title" aria-describedby="ocr-warning-description" className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="p-6">
              <div className="flex items-start gap-4">
                <div className="rounded-xl bg-amber-100 p-3 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400"><AlertTriangle className="h-6 w-6" /></div>
                <div className="min-w-0 flex-1">
                  <h3 id="ocr-warning-title" className="text-lg font-bold text-slate-900 dark:text-white">{warning === 'category' ? 'Category Required' : 'Unsaved Changes'}</h3>
                  <p className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">OCR Metadata Validation</p>
                </div>
                <button type="button" aria-label="Close warning" onClick={() => setWarning(null)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"><X className="h-5 w-5" /></button>
              </div>
              <p id="ocr-warning-description" className="mt-5 text-sm leading-6 text-slate-600 dark:text-slate-300">
                {warning === 'category' ? 'Please enter a valid document category before saving or confirming the OCR metadata.' : 'Please save your changes before confirming the OCR result.'}
              </p>
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">Your other OCR information will remain unchanged.</div>
              <div className="mt-6 flex justify-end gap-2">
                <button ref={warningCloseRef} type="button" onClick={() => setWarning(null)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">Close</button>
                <button type="button" onClick={warning === 'category' ? editCategory : () => setWarning(null)} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">{warning === 'category' ? 'Edit Category' : 'Continue Editing'}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
