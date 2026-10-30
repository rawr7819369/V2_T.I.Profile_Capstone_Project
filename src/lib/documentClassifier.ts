
import type { OCRResult } from './tesseract'
import {
  extractPublicationDate,
  extractTitleFromText,
  generateDocumentSummary,
} from './tesseract'

export interface MemoExtractedFields {
  dates?: string[]
  amounts?: string[]
  names?: string[]
  referenceNumbers?: string[]
  departments?: string[]
  author?: string | null
  authorRole?: string | null
  notedBy?: string | null
  notedByRole?: string | null
  publicationDate?: string | null
  documentSummary?: string
  memorandumNo?: string | null
  to?: string | null
  from?: string | null
  subject?: string | null
  body?: string | null
}

export interface DocumentMetadata {
  title: string
  category: string
  department: string
  documentType: string
  tags: string[]
  confidence: number
  suggestedAccessLevel: 'department' | 'public'
  accessLevelDetected: boolean
  extractedFields: MemoExtractedFields
  referenceNumber?: string
  dateIssued?: string
  author?: string
  recipient?: string
}

export interface ClassificationResult {
  metadata: DocumentMetadata
  confidence: number
  reasoning: string[]
}

export interface DepartmentClassificationResult {
  suggestedDepartment: string
  suggestedAccessLevel:
    | 'Department-only'
    | 'General/Institution-wide'
  suggestedCategory: string
  matchedKeywords: string[]
}

export const DEPARTMENT_KEYWORDS: Record<string, string[]> = {
  'College of Computer Studies': [
    'computer studies',
    'programming',
    'software',
    'computing',
    'coding',
  ],
  'College of Engineering': [
    'engineering',
    'mechanical engineering',
    'civil engineering',
    'electrical engineering',
  ],
  'College of Business': [
    'business',
    'accounting',
    'marketing',
    'economics',
  ],
  'College of Arts and Sciences': [
    'arts and sciences',
    'physics',
    'chemistry',
    'biology',
  ],
  'College of Health Sciences': [
    'health sciences',
    'nursing',
    'clinical',
    'pharmacy',
  ],
  'College of Education': [
    'education',
    'teaching',
    'curriculum',
    'pedagogy',
  ],
  'HR Department': [
    'human resources',
    'recruitment',
    'personnel',
    'hiring',
  ],
  'Finance Department': [
    'finance',
    'accounting',
    'budget',
    'revenue',
  ],
  Library: [
    'library',
    'catalog',
    'library resources',
  ],
  Admissions: [
    'admissions',
    'enrollment',
    'entrance examination',
  ],
  Registrar: [
    'registrar',
    'transcript',
    'academic records',
  ],
  'IT Administration': [
    'network administration',
    'server infrastructure',
    'system administration',
  ],
}

const DOCUMENT_CATEGORIES: Record<string, string[]> = {
  'Academic Records': [
    'transcript',
    'academic record',
    'certificate',
    'diploma',
  ],
  'Financial Documents': [
    'invoice',
    'receipt',
    'payment',
    'budget',
  ],
  'HR Documents': [
    'employee',
    'personnel',
    'contract',
    'leave',
  ],
  Administrative: [
    'memorandum',
    'memo',
    'communication',
    'circular',
    'notice',
    'advisory',
    'policy',
    'announcement',
  ],
  Research: [
    'research',
    'thesis',
    'dissertation',
    'journal',
  ],
  Legal: [
    'legal',
    'compliance',
    'regulation',
    'agreement',
    'permit',
  ],
  Technical: [
    'manual',
    'specification',
    'blueprint',
    'technical',
  ],
  Correspondence: [
    'letter',
    'email',
    'correspondence',
  ],
}

interface MemoFields {
  date: string | null
  memorandumNo: string | null
  to: string | null
  from: string | null
  subject: string | null
  body: string | null
  author: string | null
  authorRole: string | null
  notedBy: string | null
  notedByRole: string | null
}

interface Signatory {
  name: string
  role: string | null
  lineIndex: number
}

interface SignatureGroup {
  people: Signatory[]
  lineIndex: number
  label: 'prepared' | 'noted' | null
}

const MONTH =
  '(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)'

const DATE_PATTERNS = [
  new RegExp(
    `\\b${MONTH}\\.?\\s+\\d{1,2},?\\s+\\d{4}\\b`,
    'i',
  ),
  new RegExp(
    `\\b\\d{1,2}\\s+${MONTH}\\.?\\s+\\d{4}\\b`,
    'i',
  ),
  /\b\d{4}[-/.]\d{1,2}[-/.]\d{1,2}\b/,
  /\b\d{1,2}[-/.]\d{1,2}[-/.]\d{4}\b/,
]

const REFERENCE_PATTERN =
  /(?:JOINT\s+)?(?:MEMORANDUM|MEMO|COMMUNICATION)\s+(?:NO\.?|NUMBER)\s*[:#-]?\s*[A-Z][A-Z0-9-]*(?:\s+s\.?\s*\d{4}\s*[-–]\s*\d{4})?/i

const LABEL_PATTERNS = {
  date: /^D\s*A\s*T\s*E\b\s*[:.\-]?\s*/i,
  to: /^(?:TO|T0|FOR)\b\s*[:.\-]?\s*/i,
  from: /^(?:FROM|FR0M)\b\s*[:.\-]?\s*/i,
  subject: /^SUBJ\s*ECT\b\s*[:.\-]?\s*/i,
}

const SIGNATURE_MARKER =
  /\(?\s*(?:sgd\.?|signed)\s*\)?/gi

const SIGNATURE_ONLY =
  /^\(?\s*(?:sgd\.?|signed)\s*\)?$/i

const SIGNATURE_LABEL =
  /^(prepared|noted|approved)\s+by\s*:?\s*$/i

const NAME_PREFIX =
  /^(?:DR|ENGR|MR|MS|MRS|ATTY|PROF)\.?\s+/i

function normalizeOCRText(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/\u00a0/g, ' ')
    .replace(/[\u200b-\u200d\uFEFF]/g, '')
    .split('\n')
    .map(line => line.trimEnd())
    .join('\n')
    .trim()
}

function cleanValue(value: string): string {
  return value
    .replace(/^[\s:;.\-–—]+/, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function unique(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))]
}

function keywordMatches(
  text: string,
  keyword: string,
): boolean {
  const escaped = keyword
    .trim()
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\s+/g, '\\s+')

  return new RegExp(`\\b${escaped}\\b`, 'i').test(text)
}

function matchKeywords(
  text: string,
  keywords: string[],
): string[] {
  return keywords.filter(keyword =>
    keywordMatches(text, keyword),
  )
}

function findDate(text: string): string | null {
  for (const pattern of DATE_PATTERNS) {
    const match = text.match(pattern)

    if (match) {
      return cleanValue(match[0])
    }
  }

  return null
}

function extractDates(text: string): string[] {
  const results: string[] = []

  for (const pattern of DATE_PATTERNS) {
    const globalPattern = new RegExp(
      pattern.source,
      'gi',
    )

    results.push(
      ...[...text.matchAll(globalPattern)].map(
        match => match[0],
      ),
    )
  }

  return unique(results)
}

function extractAmounts(text: string): string[] {
  return unique(
    text.match(
      /(?:₱|\$)\s*\d[\d,]*(?:\.\d{2})?|\b\d[\d,]*(?:\.\d{2})?\s*(?:PHP|USD|EUR)\b/gi,
    ) || [],
  )
}

function extractNames(text: string): string[] {
  return unique(
    text.match(
      /\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,4}\b/g,
    ) || [],
  )
}

function extractReferenceNumbers(
  text: string,
): string[] {
  const matches = text.match(
    new RegExp(REFERENCE_PATTERN.source, 'gi'),
  )

  return unique(
    (matches || []).map(cleanValue),
  )
}

function isHeader(line: string): boolean {
  const value = line.trim()

  return (
    Object.values(LABEL_PATTERNS).some(
      pattern => pattern.test(value),
    ) ||
    /^(?:JOINT\s+)?(?:MEMORANDUM|MEMO|COMMUNICATION)\s+(?:NO\.?|NUMBER)\b/i.test(
      value,
    ) ||
    /^(?:PREPARED|NOTED|APPROVED)\s+BY\b/i.test(
      value,
    )
  )
}

function isBodyStart(line: string): boolean {
  return /^(?:Dear\b|Please\b|We\b|I\b|To ensure\b|This\b|The\b|In view\b|\d+[.)]\s|_{4,})/i.test(
    line.trim(),
  )
}

/**
 * Extract multiline header fields.
 *
 * SUBJECT is collected until:
 * - another header,
 * - an empty separator after the subject,
 * - the beginning of the body,
 * - or a signature section.
 *
 * This supports long subjects across multiple lines.
 */

function extractHeaderField(
  lines: string[],
  field: keyof typeof LABEL_PATTERNS,
): string | null {
  const pattern = LABEL_PATTERNS[field]

  const index = lines
    .slice(0, 45)
    .findIndex(line => pattern.test(line.trim()))

  if (index < 0) {
    return null
  }

  const values: string[] = []

  const initial = cleanValue(
    lines[index].trim().replace(pattern, ''),
  )

  if (initial) {
    values.push(initial)
  }

  if (field === 'date') {
    return initial || null
  }

  const maxLines = field === 'subject' ? 8 : 4

  for (
    let i = index + 1;
    i < Math.min(lines.length, index + maxLines + 1);
    i++
  ) {
    const line = lines[i].trim()

    if (!line) {
      if (values.length) break
      continue
    }

    if (
      isHeader(line) ||
      isBodyStart(line) ||
      isSignatureMarker(line) ||
      /^(?:cc:|distribution|best regards)/i.test(line)
    ) {
      break
    }

    if (line.length > 150) {
      break
    }

    // Continue collecting uppercase subject/header lines.
    // The Joint Memorandum has its SUBJECT on two lines.
    if (
      values.length &&
      /[a-z]/.test(line) &&
      line !== line.toUpperCase()
    ) {
      break
    }

    values.push(cleanValue(line))
  }

  return values.length
    ? cleanValue(values.join(' '))
    : null
}

function extractMemoDate(
  lines: string[],
): string | null {
  const header = lines.slice(0, 30)

  for (let i = 0; i < header.length; i++) {
    if (LABEL_PATTERNS.date.test(header[i].trim())) {
      const value = header[i]
        .trim()
        .replace(LABEL_PATTERNS.date, '')

      const date =
        findDate(value) ||
        findDate(header[i + 1] || '')

      if (date) {
        return date
      }
    }
  }

  const firstFieldIndex = header.findIndex(
    line =>
      /^(?:TO|FOR|FROM|SUBJECT)\b/i.test(
        line.trim(),
      ),
  )

  const preamble = header.slice(
    0,
    firstFieldIndex >= 0
      ? firstFieldIndex
      : 8,
  )

  for (const line of preamble) {
    const date = findDate(line)

    if (date) {
      return date
    }
  }

  return null
}

function extractMemoNumber(
  lines: string[],
): string | null {
  for (const line of lines.slice(0, 30)) {
    const match = line.match(REFERENCE_PATTERN)

    if (match) {
      return cleanValue(match[0])
    }
  }

  return null
}

/**
 * Keep wide gaps between signature columns.
 *
 * Do not normalize all spaces before this function,
 * because that would merge two different people.
 */
function splitSignatureColumns(
  line: string,
): string[] {
  return line
    .split(/\s{3,}|\t+/)
    .map(value => cleanValue(value))
    .filter(Boolean)
}

function countSignatureMarkers(
  line: string,
): number {
  return [...line.matchAll(SIGNATURE_MARKER)].length
}

function isSignatureMarker(
  line: string,
): boolean {
  return SIGNATURE_ONLY.test(line.trim())
}

function isSignatureLabel(
  line: string,
): boolean {
  return SIGNATURE_LABEL.test(line.trim())
}

function isPersonName(
  line: string,
): boolean {
  const value = cleanValue(line)

  if (
    !value ||
    value.length > 90 ||
    isHeader(value) ||
    isSignatureLabel(value) ||
    isSignatureMarker(value)
  ) {
    return false
  }

  if (
    /^(?:cc:|distribution|thank you|best regards|page\s+\d+)/i.test(
      value,
    )
  ) {
    return false
  }

  if (/^\d+[.)]/.test(value)) {
    return false
  }

  const withoutPrefix = value.replace(
    NAME_PREFIX,
    '',
  )

  const words = withoutPrefix.split(/\s+/)

  if (words.length < 2 || words.length > 7) {
    return false
  }

  if (
    /^(?:VPAA|AVPAA|DIRECTOR|DEAN|PRESIDENT|VICE|SENIOR|ASSISTANT|OFFICE|COLLEGE|DEPARTMENT|QUEZON|MANILA)\b/i.test(
      withoutPrefix,
    )
  ) {
    return false
  }

  const nameWord =
    /^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ.'-]*$/

  if (!words.every(word => nameWord.test(word))) {
    return false
  }

  // A printed signature name is generally uppercase
  // or starts with an honorific.
  return (
    NAME_PREFIX.test(value) ||
    value === value.toUpperCase()
  )
}

function isLikelyRole(line: string): boolean {
  const value = cleanValue(line)

  if (!value || value.length > 100) {
    return false
  }

  if (
    isHeader(value) ||
    isSignatureLabel(value) ||
    isSignatureMarker(value) ||
    isPersonName(value)
  ) {
    return false
  }

  if (
    /^(?:cc:|distribution|page\s+\d+|thank you)/i.test(
      value,
    )
  ) {
    return false
  }

  return (
    /\b(?:VPAA|AVPAA|DIRECTOR|DEAN|PRESIDENT|VICE|CHAIR|COORDINATOR|HEAD|OFFICER|MANAGER|PROFESSOR|ADMINISTRATOR|ACADEMIC|AFFAIRS|ADMINISTRATION|QUEZON|MANILA)\b/i.test(
      value,
    ) ||
    value === value.toUpperCase()
  )
}

function signatureLabelBefore(
  lines: string[],
  index: number,
): 'prepared' | 'noted' | null {
  for (
    let i = index - 1;
    i >= Math.max(0, index - 7);
    i--
  ) {
    const value = lines[i].trim()

    if (!value) {
      continue
    }

    if (/^noted\s+by\s*:?$/i.test(value)) {
      return 'noted'
    }

    if (/^prepared\s+by\s*:?$/i.test(value)) {
      return 'prepared'
    }

    if (
      /^approved\s+by\s*:?$/i.test(value)
    ) {
      return 'noted'
    }

    if (
      isPersonName(value) ||
      isSignatureMarker(value)
    ) {
      break
    }
  }

  return null
}

/**
 * Extract names and corresponding positions from
 * lines immediately below a signature marker.
 */

function readSignatureGroup(
  lines: string[],
  markerIndex: number,
  markerCount: number,
  nextMarkerIndex: number,
): SignatureGroup | null {
  const candidateLines: string[][] = []

  for (
    let i = markerIndex + 1;
    i < Math.min(
      nextMarkerIndex,
      markerIndex + 9,
      lines.length,
    );
    i++
  ) {
    const value = lines[i].trim()

    if (!value) continue

    if (
      isSignatureLabel(value) ||
      /^(?:cc:|distribution|page\s+\d+)/i.test(value)
    ) {
      break
    }

    const columns = splitSignatureColumns(lines[i])

    if (columns.length) {
      candidateLines.push(columns)
    }

    if (candidateLines.length >= 4) {
      break
    }
  }

  if (!candidateLines.length) {
    return null
  }

  const people: Signatory[] = []

  // Prefer a complete side-by-side name row.
  const nameRowIndex = candidateLines.findIndex(
    row =>
      row.length === markerCount &&
      row.every(isPersonName),
  )

  if (nameRowIndex >= 0) {
    const names = candidateLines[nameRowIndex]

    const roleRow = candidateLines
      .slice(nameRowIndex + 1)
      .find(
        row =>
          row.length === markerCount &&
          row.every(isLikelyRole),
      )

    for (let column = 0; column < names.length; column++) {
      people.push({
        name: cleanValue(names[column]),
        role: roleRow
          ? cleanValue(roleRow[column])
          : null,
        lineIndex: markerIndex,
      })
    }
  } else if (markerCount === 1) {
    const nameIndex = candidateLines.findIndex(
      row => row.some(isPersonName),
    )

    if (nameIndex >= 0) {
      const name = candidateLines[nameIndex].find(
        isPersonName,
      )

      const role = candidateLines
        .slice(nameIndex + 1)
        .flat()
        .find(isLikelyRole)

      if (name) {
        people.push({
          name: cleanValue(name),
          role: role ? cleanValue(role) : null,
          lineIndex: markerIndex,
        })
      }
    }
  }

  if (!people.length) {
    return null
  }

  return {
    people,
    lineIndex: markerIndex,
    label: signatureLabelBefore(lines, markerIndex),
  }
}

/**
 * Find explicit (sgd.) signature groups.
 *
 * Multiple markers on one line represent
 * side-by-side signature columns.
 */
function extractMarkedSignatureGroups(
  lines: string[],
): SignatureGroup[] {
  const markers: Array<{
    index: number
    count: number
  }> = []

  for (
    let i = 0;
    i < lines.length;
    i++
  ) {
    const count = countSignatureMarkers(
      lines[i],
    )

    if (count > 0) {
      markers.push({
        index: i,
        count,
      })
    }
  }

  const groups: SignatureGroup[] = []

  for (
    let i = 0;
    i < markers.length;
    i++
  ) {
    const marker = markers[i]

    const nextMarkerIndex =
      markers[i + 1]?.index ??
      lines.length

    const group = readSignatureGroup(
      lines,
      marker.index,
      marker.count,
      nextMarkerIndex,
    )

    if (group) {
      groups.push(group)
    }
  }

  return groups
}

/**
 * Detect printed names at the end of a memorandum
 * even when (sgd.) is not present.
 *
 * The scan is restricted to the final portion of
 * the document to avoid reading body names.
 */
function extractUnmarkedFinalSignatories(
  lines: string[],
): Signatory[] {
  const start = Math.max(
    0,
    Math.floor(lines.length * 0.65),
    lines.length - 35,
  )

  const candidates: Signatory[] = []

  for (
    let i = start;
    i < lines.length - 1;
    i++
  ) {
    const columns = splitSignatureColumns(
      lines[i],
    )

    const nextColumns = splitSignatureColumns(
      lines[i + 1],
    )

    if (
      !columns.length ||
      columns.length !== nextColumns.length ||
      columns.length > 3
    ) {
      continue
    }

    if (
      !columns.every(isPersonName) ||
      !nextColumns.every(isLikelyRole)
    ) {
      continue
    }

    for (
      let column = 0;
      column < columns.length;
      column++
    ) {
      candidates.push({
        name: cleanValue(columns[column]),
        role: cleanValue(
          nextColumns[column],
        ),
        lineIndex: i,
      })
    }

    // The final printed signature block is enough.
    if (candidates.length) {
      return candidates
    }
  }

  return []
}

function combineSignatories(
  values: Array<string | null>,
): string | null {
  const valid = values.filter(
    (value): value is string =>
      Boolean(value?.trim()),
  )

  return valid.length
    ? valid.join(' / ')
    : null
}

/**
 * Signature rules:
 *
 * 1 marker  -> Noted By
 * 2 markers -> first Prepared By, second Noted By
 * 3 markers -> first two Prepared By, third Noted By
 *
 * Explicit "Noted by:" overrides positional rules.
 *
 * No markers + final printed signature block:
 * all identified final signatories -> Noted By.
 */

function extractSignatories(
  ocrText: string,
): Pick<
  MemoFields,
  'author' | 'authorRole' | 'notedBy' | 'notedByRole'
> {
  const empty = {
    author: null,
    authorRole: null,
    notedBy: null,
    notedByRole: null,
  }

  const lines = normalizeOCRText(ocrText).split('\n')

  const groups = extractMarkedSignatureGroups(lines)

  const markedPeople = groups.flatMap(
    group => group.people,
  )

  if (!markedPeople.length) {
    const finalPeople =
      extractUnmarkedFinalSignatories(lines)

    if (!finalPeople.length) {
      return empty
    }

    return {
      author: null,
      authorRole: null,
      notedBy: combineSignatories(
        finalPeople.map(person => person.name),
      ),
      notedByRole: combineSignatories(
        finalPeople.map(person => person.role),
      ),
    }
  }

  const explicitlyNoted = groups
    .filter(group => group.label === 'noted')
    .flatMap(group => group.people)

  if (explicitlyNoted.length) {
    const notedSet = new Set(explicitlyNoted)

    const preparedPeople = markedPeople.filter(
      person => !notedSet.has(person),
    )

    return {
      author: combineSignatories(
        preparedPeople.map(person => person.name),
      ),
      authorRole: combineSignatories(
        preparedPeople.map(person => person.role),
      ),
      notedBy: combineSignatories(
        explicitlyNoted.map(person => person.name),
      ),
      notedByRole: combineSignatories(
        explicitlyNoted.map(person => person.role),
      ),
    }
  }

  if (markedPeople.length === 1) {
    return {
      ...empty,
      notedBy: markedPeople[0].name,
      notedByRole: markedPeople[0].role,
    }
  }

  if (markedPeople.length === 2) {
    return {
      author: markedPeople[0].name,
      authorRole: markedPeople[0].role,
      notedBy: markedPeople[1].name,
      notedByRole: markedPeople[1].role,
    }
  }

  if (markedPeople.length === 3) {
    return {
      author: combineSignatories(
        markedPeople.slice(0, 2).map(person => person.name),
      ),
      authorRole: combineSignatories(
        markedPeople.slice(0, 2).map(person => person.role),
      ),
      notedBy: markedPeople[2].name,
      notedByRole: markedPeople[2].role,
    }
  }

  return empty
}


function extractBody(
  lines: string[],
  subject: string | null,
): string | null {
  const subjectIndex = lines.findIndex(
    line =>
      LABEL_PATTERNS.subject.test(
        line.trim(),
      ),
  )

  if (subjectIndex < 0) {
    return null
  }

  const subjectWords = (
    subject || ''
  )
    .toLowerCase()
    .match(/[a-z0-9]+/g) || []

  let consumed = 0
  let end = subjectIndex

  for (
    let i = subjectIndex;
    i < Math.min(
      lines.length,
      subjectIndex + 10,
    );
    i++
  ) {
    const segment =
      i === subjectIndex
        ? lines[i]
            .trim()
            .replace(
              LABEL_PATTERNS.subject,
              '',
            )
        : lines[i]

    consumed += (
      segment
        .toLowerCase()
        .match(/[a-z0-9]+/g) || []
    ).length

    end = i

    if (
      consumed >= subjectWords.length
    ) {
      break
    }
  }

  const body = lines
    .slice(end + 1)
    .join('\n')
    .trim()

  return body || null
}

export function extractMemoFields(
  ocrText: string,
): MemoFields {
  const text = normalizeOCRText(
    ocrText,
  )

  const empty: MemoFields = {
    date: null,
    memorandumNo: null,
    to: null,
    from: null,
    subject: null,
    body: null,
    author: null,
    authorRole: null,
    notedBy: null,
    notedByRole: null,
  }

  if (!text) {
    return empty
  }

  const lines = text.split('\n')

  const subject = extractHeaderField(
    lines,
    'subject',
  )

  return {
    date: extractMemoDate(lines),
    memorandumNo:
      extractMemoNumber(lines),
    to: extractHeaderField(
      lines,
      'to',
    ),
    from: extractHeaderField(
      lines,
      'from',
    ),
    subject,
    body: extractBody(
      lines,
      subject,
    ),
    ...extractSignatories(
      ocrText,
    ),
  }
}

export function classifyDocument(
  metadata: Record<string, unknown>,
  ocrText: string,
  departmentKeywords: Record<string, string[]>,
): DepartmentClassificationResult

export function classifyDocument(
  ocrResult: OCRResult,
  userDepartment?: string,
): ClassificationResult

export function classifyDocument(
  metadataOrOCRResult:
    | Record<string, unknown>
    | OCRResult,
  ocrTextOrUserDepartment?: string,
  departmentKeywords?: Record<string, string[]>,
):
  | DepartmentClassificationResult
  | ClassificationResult {
  if (departmentKeywords) {
    return classifyDepartmentMetadata(
      metadataOrOCRResult as Record<
        string,
        unknown
      >,
      ocrTextOrUserDepartment || '',
      departmentKeywords,
    )
  }

  return classifyOCRDocument(
    metadataOrOCRResult as OCRResult,
    ocrTextOrUserDepartment,
  )
}

function classifyDepartmentMetadata(
  metadata: Record<string, unknown>,
  ocrText: string,
  departmentKeywords: Record<string, string[]>,
): DepartmentClassificationResult {
  const metadataText = Object.values(
    metadata,
  )
    .filter(
      value =>
        typeof value === 'string' ||
        Array.isArray(value),
    )
    .flatMap(value =>
      Array.isArray(value)
        ? value
        : [value],
    )
    .filter(
      (value): value is string =>
        typeof value === 'string',
    )
    .join(' ')

  const text =
    `${metadataText} ${ocrText}`.toLowerCase()

  let suggestedDepartment =
    'General/Institution-wide'

  let bestCount = 0
  let matchedKeywords: string[] = []

  for (
    const [department, keywords]
    of Object.entries(
      departmentKeywords,
    )
  ) {
    const matches = matchKeywords(
      text,
      keywords,
    )

    if (
      matches.length > bestCount
    ) {
      bestCount = matches.length
      suggestedDepartment = department
      matchedKeywords = matches
    }
  }

  const category =
    typeof metadata.category === 'string'
      ? metadata.category.trim()
      : ''

  const documentType =
    typeof metadata.documentType === 'string'
      ? metadata.documentType.toLowerCase()
      : ''

  const suggestedCategory =
    category ||
    (
      [
        'memo',
        'circular',
        'advisory',
        'policy',
      ].includes(documentType)
        ? 'Administrative'
        : ''
    ) ||
    Object.entries(
      DOCUMENT_CATEGORIES,
    ).find(([, keywords]) =>
      matchKeywords(
        text,
        keywords,
      ).length > 0,
    )?.[0] ||
    'Uncategorized'

  return {
    suggestedDepartment,
    suggestedAccessLevel:
      bestCount > 0
        ? 'Department-only'
        : 'General/Institution-wide',
    suggestedCategory,
    matchedKeywords,
  }
}

function classifyOCRDocument(
  ocrResult: OCRResult,
  userDepartment?: string,
): ClassificationResult {
  const originalText =
    ocrResult.text || ''

  const text =
    originalText.toLowerCase()

  const reasoning: string[] = []

  const memo = extractMemoFields(
    originalText,
  )

  const publicationDate =
    extractPublicationDate(
      originalText,
    )

  const extractedTitle =
    extractTitleFromText(
      originalText,
    )

  const documentSummary =
    generateDocumentSummary(
      originalText,
    )

  const dates = unique([
    ...(memo.date
      ? [memo.date]
      : []),
    ...extractDates(
      originalText,
    ),
  ])

  const references = unique([
    ...(memo.memorandumNo
      ? [memo.memorandumNo]
      : []),
    ...extractReferenceNumbers(
      originalText,
    ),
  ])

  // Keep the staff department as the default.
  let detectedDepartment =
    userDepartment?.trim() || ''

  let departmentConfidence = 0

  for (
    const [department, keywords]
    of Object.entries(
      DEPARTMENT_KEYWORDS,
    )
  ) {
    const count = matchKeywords(
      text,
      keywords,
    ).length

    if (
      count > departmentConfidence
    ) {
      departmentConfidence = count

      if (
        !userDepartment?.trim()
      ) {
        detectedDepartment = department
      }
    }
  }

  let detectedCategory =
    'Uncategorized'

  let categoryConfidence = 0

  for (
    const [category, keywords]
    of Object.entries(
      DOCUMENT_CATEGORIES,
    )
  ) {
    const count = matchKeywords(
      text,
      keywords,
    ).length

    if (
      count > categoryConfidence
    ) {
      categoryConfidence = count
      detectedCategory = category
    }
  }

  if (memo.memorandumNo) {
    detectedCategory =
      'Administrative'

    categoryConfidence =
      Math.max(
        categoryConfidence,
        3,
      )
  }

  let detectedDocumentType =
    'document'

  if (
    /\bjoint\s+memorandum\b/i.test(
      originalText,
    )
  ) {
    detectedDocumentType = 'memo'
  } else if (
    /\bmemorandum\b|\bmemo\s+no\b/i.test(
      originalText,
    )
  ) {
    detectedDocumentType = 'memo'
  } else if (
    /\bcommunication\s+no\b/i.test(
      originalText,
    )
  ) {
    detectedDocumentType = 'memo'
  } else if (
    /\bcircular\b/i.test(
      originalText,
    )
  ) {
    detectedDocumentType = 'circular'
  } else if (
    /\badvisory\b/i.test(
      originalText,
    )
  ) {
    detectedDocumentType = 'advisory'
  } else if (
    /\bpolicy\b/i.test(
      originalText,
    )
  ) {
    detectedDocumentType = 'policy'
  } else if (
    /\bguidelines?\b/i.test(
      originalText,
    )
  ) {
    detectedDocumentType =
      'guidelines'
  } else if (
    /\bmanual\b/i.test(
      originalText,
    )
  ) {
    detectedDocumentType = 'manual'
  } else if (
    /\bletter\b/i.test(
      originalText,
    )
  ) {
    detectedDocumentType = 'letter'
  }

  let suggestedAccessLevel:
    | 'department'
    | 'public' = 'department'

  let accessLevelDetected =
    false

  const recipient =
    memo.to?.toLowerCase() || ''

  if (
    /\b(?:all students|all concerned|all employees|entire institution)\b/i.test(
      recipient,
    ) ||
    /(?:the\s+)?t\.?i\.?p\.?\s+community/i.test(
      recipient,
    )
  ) {
    suggestedAccessLevel = 'public'
    accessLevelDetected = true
  }

  const words = Array.isArray(
    ocrResult.words,
  )
    ? ocrResult.words.map(
        word =>
          word.text.toLowerCase(),
      )
    : originalText
        .toLowerCase()
        .split(/\s+/)

  const meaningfulWords = unique(
    words.filter(
      word => word.length > 4,
    ),
  )

  const tags = meaningfulWords
    .slice(0, 8)
    .map(
      word =>
        word.charAt(0).toUpperCase() +
        word.slice(1),
    )

  const title =
    memo.subject ||
    extractedTitle ||
    'Untitled Document'

  const overallConfidence =
    Number.isFinite(
      ocrResult.confidence,
    )
      ? Math.max(
          0,
          Math.min(
            100,
            ocrResult.confidence,
          ),
        )
      : 0

  if (memo.date) {
    reasoning.push(
      `Document issue date: ${memo.date}`,
    )
  }

  if (memo.memorandumNo) {
    reasoning.push(
      `Reference: ${memo.memorandumNo}`,
    )
  }

  if (memo.to) {
    reasoning.push(
      `Recipient: ${memo.to}`,
    )
  }

  if (memo.from) {
    reasoning.push(
      `Sender: ${memo.from}`,
    )
  }

  if (memo.subject) {
    reasoning.push(
      `Subject: ${memo.subject}`,
    )
  }

  if (memo.author) {
    reasoning.push(
      `Prepared by: ${memo.author}`,
    )
  }

  if (memo.notedBy) {
    reasoning.push(
      `Noted by: ${memo.notedBy}`,
    )
  }

  if (detectedDepartment) {
    reasoning.push(
      `Department: ${detectedDepartment}`,
    )
  }

  reasoning.push(
    `Category: ${detectedCategory}`,
  )

  const extractedFields:
    MemoExtractedFields = {
      dates,
      amounts: extractAmounts(
        originalText,
      ),
      names: extractNames(
        originalText,
      ),
      referenceNumbers: references,
      departments:
        detectedDepartment
          ? [detectedDepartment]
          : [],
      author: memo.author,
      authorRole: memo.authorRole,
      notedBy: memo.notedBy,
      notedByRole: memo.notedByRole,
      publicationDate:
        memo.date ||
        publicationDate,
      documentSummary,
      memorandumNo:
        memo.memorandumNo,
      to: memo.to,
      from: memo.from,
      subject: memo.subject,
      body: memo.body,
    }

  return {
    metadata: {
      title,
      category:
        detectedCategory,
      department:
        detectedDepartment,
      documentType:
        detectedDocumentType,
      tags,
      confidence:
        overallConfidence,
      suggestedAccessLevel,
      accessLevelDetected,
      extractedFields,
      referenceNumber:
        memo.memorandumNo ||
        undefined,
      dateIssued:
        memo.date ||
        undefined,
      author:
        memo.author ||
        undefined,
      recipient:
        memo.to ||
        undefined,
    },
    confidence:
      overallConfidence,
    reasoning,
  }
}

export function getDocumentTypeFromMimeType(
  mimeType: string,
): string {
  const typeMap:
    Record<string, string> = {
      'application/pdf':
        'PDF Document',
      'image/jpeg':
        'JPEG Image',
      'image/png':
        'PNG Image',
      'image/tiff':
        'TIFF Image',
      'image/bmp':
        'BMP Image',
      'image/webp':
        'WebP Image',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
        'Word Document',
      'application/msword':
        'Word Document',
    }

  return (
    typeMap[mimeType] ||
    'Unknown Document'
  )
}
