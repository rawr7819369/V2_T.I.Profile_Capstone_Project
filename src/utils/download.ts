
/**
 * Secure document download utilities.
 *
 * The caller must supply a currently valid, authorized URL.
 * These functions do not reuse or refresh expired signed URLs.
 */

export async function downloadFile(
  url: string,
  filename: string,
): Promise<void> {
  if (!url || !url.trim()) {
    throw new Error('Document URL is missing.')
  }

  const response = await fetch(url, {
    method: 'GET',
    cache: 'no-store',
  })

  if (!response.ok) {
    let message = `Download failed (HTTP ${response.status}).`

    try {
      const body = await response.json()

      if (body?.code === 'InvalidJWT') {
        message =
          'The document access link has expired. Please try downloading again.'
      } else if (
        typeof body?.message === 'string' &&
        body.message.trim()
      ) {
        message = body.message
      }
    } catch {
      // Keep the HTTP error if the response is not JSON.
    }

    throw new Error(message)
  }

  const blob = await response.blob()
  const objectUrl = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href = objectUrl
  link.download = filename || 'document'
  link.style.display = 'none'

  document.body.appendChild(link)

  try {
    link.click()
  } finally {
    link.remove()

    setTimeout(() => {
      URL.revokeObjectURL(objectUrl)
    }, 1000)
  }
}

/**
 * Direct download for a valid URL.
 *
 * This is retained for compatibility with existing callers,
 * but should not be used to retry an expired or denied URL.
 */
export function downloadFileDirect(
  url: string,
  filename: string,
): void {
  if (!url || !url.trim()) {
    throw new Error('Document URL is missing.')
  }

  const link = document.createElement('a')
  link.href = url
  link.download = filename || 'document'
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  link.style.display = 'none'

  document.body.appendChild(link)

  try {
    link.click()
  } finally {
    link.remove()
  }
}

/**
 * Download using a validated response.
 *
 * Do not retry a failed signed URL directly.
 * The caller should request a new signed URL if needed.
 */
export async function downloadFileWithFallback(
  url: string,
  filename: string,
): Promise<void> {
  await downloadFile(url, filename)
}
