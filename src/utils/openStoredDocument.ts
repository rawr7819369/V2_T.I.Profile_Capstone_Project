import { STORAGE_BUCKET, supabase } from '../supabase/config'

function isAuthExpiryError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false

  const record = error as Record<string, unknown>
  const values = [
    record.error,
    record.code,
    record.message,
  ].filter((value): value is string => typeof value === 'string')

  return /invalidjwt|jwt|token.*expired|expired.*token|exp.*claim|claim.*timestamp/i.test(
    values.join(' '),
  )
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (error && typeof error === 'object') {
    const message = (error as Record<string, unknown>).message
    if (typeof message === 'string' && message.trim()) return message
  }

  return 'Unable to open this document. Please try again.'
}

function getUserFacingError(error: unknown): Error {
  if (isAuthExpiryError(error)) {
    return new Error(
      'Your session expired while opening the document. Sign in again, then retry.',
      { cause: error },
    )
  }

  const message = getErrorMessage(error)

  if (message.trimStart().startsWith('{')) {
    return new Error('Unable to open this document. Please try again.', {
      cause: error,
    })
  }

  return new Error(message, { cause: error })
}

function getLegacyStoragePath(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) return ''

  try {
    const parsed = new URL(value)
    const prefixes = [
      `/storage/v1/object/sign/${STORAGE_BUCKET}/`,
      `/storage/v1/object/public/${STORAGE_BUCKET}/`,
      `/storage/v1/object/authenticated/${STORAGE_BUCKET}/`,
    ]
    const prefix = prefixes.find(candidate =>
      parsed.pathname.startsWith(candidate),
    )

    if (!prefix) return ''

    const path = decodeURIComponent(parsed.pathname.slice(prefix.length))

    return path && !path.split('/').includes('..') ? path : ''
  } catch {
    return ''
  }
}

async function loadDocumentFile(
  documentId: string,
  requiredStatus?: string,
): Promise<Blob> {
  const loadFile = async (): Promise<Blob> => {
    const { data: record, error: recordError } = await supabase
      .from('documents')
      .select('storage_path, file_url, staff_file_url, admin_file_url, status')
      .eq('id', documentId)
      .single()

    if (recordError) throw recordError

    if (requiredStatus && record?.status !== requiredStatus) {
      throw new Error('This document is no longer available to view.')
    }

    const storagePath =
      typeof record?.storage_path === 'string' &&
      record.storage_path.trim()
        ? record.storage_path.trim()
        : [
            record?.file_url,
            record?.staff_file_url,
            record?.admin_file_url,
          ]
            .map(getLegacyStoragePath)
            .find(Boolean)

    if (!storagePath) {
      throw new Error('The document does not have a Storage path.')
    }

    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .download(storagePath)

    if (error) throw error
    if (!data) throw new Error('The document file could not be loaded.')

    return data
  }

  try {
    return await loadFile()
  } catch (error) {
    if (!isAuthExpiryError(error)) throw error

    const { data, error: refreshError } =
      await supabase.auth.refreshSession()

    if (refreshError || !data.session) {
      throw new Error(
        'Your session expired while opening the document. Sign in again, then retry.',
        { cause: error },
      )
    }

    return loadFile()
  }
}

export async function getStoredDocumentFile(
  documentId: string,
  options: { requiredStatus?: string } = {},
): Promise<Blob> {
  const normalizedDocumentId = documentId.trim()

  if (!normalizedDocumentId) {
    throw new Error('This document does not have a valid ID.')
  }

  try {
    return await loadDocumentFile(
      normalizedDocumentId,
      options.requiredStatus,
    )
  } catch (error) {
    throw getUserFacingError(error)
  }
}

export async function downloadStoredDocument(
  documentId: string,
  fileName: string,
  options: { requiredStatus?: string } = {},
): Promise<void> {
  const file = await getStoredDocumentFile(documentId, options)
  const objectUrl = URL.createObjectURL(file)
  const anchor = window.document.createElement('a')
  anchor.href = objectUrl
  anchor.download = fileName || 'document'
  anchor.style.display = 'none'
  window.document.body.appendChild(anchor)

  try {
    anchor.click()
  } finally {
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000)
  }
}

export async function openStoredDocument(
  documentId: string,
  options: { requiredStatus?: string } = {},
): Promise<void> {
  const tab = window.open('about:blank', '_blank')

  if (!tab) {
    throw new Error('Please allow pop-ups to open this document.')
  }

  tab.opener = null
  tab.document.title = 'Opening document'
  tab.document.body.textContent = 'Opening document…'

  try {
    const file = await getStoredDocumentFile(documentId, options)

    if (tab.closed) return

    const objectUrl = URL.createObjectURL(file)
    tab.location.replace(objectUrl)

    const cleanupTimer = window.setInterval(() => {
      if (tab.closed) {
        window.clearInterval(cleanupTimer)
        URL.revokeObjectURL(objectUrl)
      }
    }, 5000)
  } catch (error) {
    if (!tab.closed) tab.close()
    throw error
  }
}
