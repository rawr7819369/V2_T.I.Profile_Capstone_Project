/**
 * Download utility functions for handling file downloads
 * Handles cross-origin URLs and ensures proper local download
 */

/**
 * Download a file from a URL to local PC
 * @param url - The URL of the file to download
 * @param filename - The name to save the file as
 * @returns Promise that resolves when download is complete
 */
export async function downloadFile(url: string, filename: string): Promise<void> {
  try {
    // Fetch the file as a blob to handle cross-origin URLs
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error(`Failed to fetch file: ${response.statusText}`)
    }
    
    const blob = await response.blob()
    
    // Create a local object URL
    const objectUrl = URL.createObjectURL(blob)
    
    // Create a temporary anchor element to trigger download
    const link = document.createElement('a')
    link.href = objectUrl
    link.download = filename
    link.style.display = 'none'
    
    // Append to document, click, and remove
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    
    // Clean up the object URL after a short delay
    setTimeout(() => {
      URL.revokeObjectURL(objectUrl)
    }, 100)
  } catch (error) {
    console.error('Download failed:', error)
    throw error
  }
}

/**
 * Download a file as a fallback using direct link
 * Use this when blob approach fails or for same-origin URLs
 * @param url - The URL of the file to download
 * @param filename - The name to save the file as
 */
export function downloadFileDirect(url: string, filename: string): void {
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.target = '_blank'
  link.style.display = 'none'
  
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

/**
 * Download with automatic fallback
 * Tries blob approach first, falls back to direct download
 * @param url - The URL of the file to download
 * @param filename - The name to save the file as
 */
export async function downloadFileWithFallback(url: string, filename: string): Promise<void> {
  try {
    await downloadFile(url, filename)
  } catch (error) {
    console.warn('Blob download failed, falling back to direct download:', error)
    downloadFileDirect(url, filename)
  }
}
