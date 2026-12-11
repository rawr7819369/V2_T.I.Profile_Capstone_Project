const KNOWN_FILE_EXTENSIONS = new Set([
  'bmp',
  'doc',
  'docx',
  'jpeg',
  'jpg',
  'pdf',
  'png',
  'ppt',
  'pptx',
  'tif',
  'tiff',
  'txt',
  'xls',
  'xlsx',
])

export interface DisplayNameDocument {
  fileName?: unknown
  file_name?: unknown
  metadata?: unknown
}

function readName(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

export function sanitizeStorageName(fileName: string): string {
  const trimmed = fileName.normalize('NFKC').trim()
  const dot = trimmed.lastIndexOf('.')
  const hasExtension = dot > 0 && dot < trimmed.length - 1
  let baseName = hasExtension ? trimmed.slice(0, dot) : trimmed
  const extension = hasExtension
    ? trimmed.slice(dot + 1).replace(/[^a-zA-Z0-9]/g, '').toLowerCase()
    : ''

  if (extension) {
    const duplicateExtension = new RegExp(
      `\\.${extension.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
      'i',
    )
    while (duplicateExtension.test(baseName)) {
      baseName = baseName.replace(duplicateExtension, '')
    }
  }

  const safeBaseName = baseName
    .replace(/[\\/]/g, '_')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[._-]+|[._-]+$/g, '')

  const normalizedBaseName = safeBaseName || 'document'
  return extension
    ? `${normalizedBaseName}.${extension}`
    : normalizedBaseName
}

export function normalizeForCompare(value: string): string {
  const normalized = value.normalize('NFKC').trim().toLowerCase()
  const dot = normalized.lastIndexOf('.')
  const extension = dot > 0 ? normalized.slice(dot + 1) : ''
  let withoutKnownExtension =
    dot > 0 && KNOWN_FILE_EXTENSIONS.has(extension)
      ? normalized.slice(0, dot)
      : normalized

  if (dot > 0 && KNOWN_FILE_EXTENSIONS.has(extension)) {
    const duplicateExtension = new RegExp(
      `\\.${extension.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
      'i',
    )
    while (duplicateExtension.test(withoutKnownExtension)) {
      withoutKnownExtension = withoutKnownExtension.replace(
        duplicateExtension,
        '',
      )
    }
  }

  return withoutKnownExtension
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

export function getDisplayName(doc: DisplayNameDocument): string {
  const name = readName(doc.fileName) || readName(doc.file_name)
  return name || 'Untitled Document'
}

export function getSecondaryTitle(
  doc: DisplayNameDocument,
): string | undefined {
  if (!doc.metadata || typeof doc.metadata !== 'object') return undefined

  const title = readName(
    (doc.metadata as Record<string, unknown>).title,
  ).trim()
  if (!title || title === 'Untitled Document') return undefined

  return normalizeForCompare(title) ===
    normalizeForCompare(getDisplayName(doc))
    ? undefined
    : title
}
