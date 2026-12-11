export async function calculateFileHash(file: File): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error(
      'Secure file fingerprinting is unavailable. Open the application through HTTPS or localhost and try again.',
    )
  }

  const digest = await globalThis.crypto.subtle.digest(
    'SHA-256',
    await file.arrayBuffer(),
  )

  return Array.from(new Uint8Array(digest))
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('')
}
