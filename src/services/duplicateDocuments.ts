import { supabase } from '../supabase/config'
import { normalizeDepartmentId } from '../utils/department'
import { getDisplayName, normalizeForCompare } from '../utils/fileNames'
import { calculateFileHash } from '../utils/fileHash'
import { matchesDuplicateMetadata } from '../utils/duplicateMetadata'

const DOCUMENT_PAGE_SIZE = 500

export interface DuplicateDocumentMatch {
  id: string
  fileName: string
  reason: 'content' | 'metadata'
}

export interface DuplicateCandidate {
  file: File
  fileHash?: string
  fileName: string
  metadata?: unknown
}

export interface DuplicateCheckResult {
  fileHash: string
  duplicate: DuplicateDocumentMatch | null
}

interface DocumentRow {
  id: string
  file_name: string
  file_hash: string | null
  metadata: unknown
}

function getErrorDetails(error: unknown): {
  code: string
  message: string
} {
  if (!error || typeof error !== 'object') {
    return { code: '', message: String(error ?? '') }
  }

  const value = error as Record<string, unknown>
  return {
    code: typeof value.code === 'string' ? value.code : '',
    message: [
      value.message,
      value.details,
      value.hint,
    ].filter(item => typeof item === 'string').join(' '),
  }
}

function createCheckError(error: unknown): Error {
  const details = getErrorDetails(error)
  const missingHashColumn =
    details.code === '42703' ||
    details.code === 'PGRST204' ||
    (/file_hash/i.test(details.message) &&
      /column|schema cache|field/i.test(details.message))

  console.error('[duplicateDocuments] Department duplicate lookup failed:', error)

  if (missingHashColumn) {
    return new Error(
      'Duplicate checking is unavailable because the database is missing documents.file_hash. No upload was saved. Ask an administrator to review the pending migration.',
      { cause: error },
    )
  }

  return new Error(
    'Duplicate checking could not complete, so the upload was not saved. Please retry or contact an administrator.',
    { cause: error },
  )
}

function findCandidateMatch(
  candidate: DuplicateCandidate,
  fileHash: string,
  metadata: unknown,
  currentFileName: string,
  id = '',
): DuplicateDocumentMatch | null {
  if (candidate.fileHash?.toLowerCase() === fileHash) {
    return {
      id,
      fileName: candidate.fileName,
      reason: 'content',
    }
  }

  const sameNormalizedFileName =
    normalizeForCompare(candidate.fileName) ===
    normalizeForCompare(currentFileName)

  if (
    matchesDuplicateMetadata(
      metadata,
      candidate.metadata,
      sameNormalizedFileName,
    )
  ) {
    return {
      id,
      fileName: candidate.fileName,
      reason: 'metadata',
    }
  }

  return null
}

export async function checkForDuplicateDocument(options: {
  file: File
  department: string
  metadata?: unknown
  candidates?: DuplicateCandidate[]
}): Promise<DuplicateCheckResult> {
  const departmentId = normalizeDepartmentId(options.department)
  if (!departmentId) {
    throw new Error('A department is required to check for duplicates.')
  }
  const departmentAliases = Array.from(new Set([
    departmentId,
    departmentId.toUpperCase(),
    departmentId.replace(/[^a-z0-9]/gi, ''),
    options.department.trim(),
    options.department.trim().toLowerCase(),
    options.department.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
  ].filter(Boolean)))

  const fileHash = await calculateFileHash(options.file)

  for (const candidate of options.candidates ?? []) {
    const candidateHash =
      candidate.fileHash ?? await calculateFileHash(candidate.file)
    const match = findCandidateMatch(
      { ...candidate, fileHash: candidateHash },
      fileHash,
      options.metadata,
      options.file.name,
    )
    if (match) return { fileHash, duplicate: match }
  }

  try {
    let offset = 0

    while (true) {
      const { data, error } = await supabase
        .from('documents')
        .select('id, file_name, file_hash, metadata')
        .in('department_id', departmentAliases)
        .range(offset, offset + DOCUMENT_PAGE_SIZE - 1)

      if (error) throw error

      const rows = (data ?? []) as DocumentRow[]
      for (const row of rows) {
        const candidate: DuplicateCandidate = {
          file: options.file,
          fileHash: row.file_hash ?? undefined,
          fileName: row.file_name,
          metadata: row.metadata,
        }
        const match = findCandidateMatch(
          candidate,
          fileHash,
          options.metadata,
          options.file.name,
          row.id,
        )
        if (match) return { fileHash, duplicate: match }
      }

      if (rows.length < DOCUMENT_PAGE_SIZE) break
      offset += DOCUMENT_PAGE_SIZE
    }
  } catch (error) {
    throw createCheckError(error)
  }

  return { fileHash, duplicate: null }
}

export function getDuplicateWarning(
  duplicate?: DuplicateDocumentMatch,
): string {
  if (!duplicate) {
    return 'Duplicate blocked: a matching document already exists in this department.'
  }

  const displayName = getDisplayName({ fileName: duplicate.fileName })
  return `Duplicate blocked: "${displayName}" matches a document already in this department.`
}

export function isDuplicateConstraintError(error: unknown): boolean {
  const details = getErrorDetails(error)
  return (
    details.code === '23505' &&
    /file_hash|duplicate/i.test(details.message)
  )
}

export function getDuplicateConstraintWarning(): string {
  return 'The database rejected this file hash as a duplicate after the department-scoped check. This may be a concurrent upload or a legacy system-wide unique index. No document was saved; ask an administrator to review the file_hash index before retrying.'
}
