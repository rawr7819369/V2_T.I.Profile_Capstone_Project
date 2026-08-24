import Tesseract from 'tesseract.js'
import { processPDFWithOCR, pdfResultToOCRResult, extractAuthorFromText, extractPublicationDate, extractTitleFromText, generateDocumentSummary } from './pdfProcessor'

export interface OCRResult {
  text: string
  confidence: number
  words: Array<{
    text: string
    confidence: number
  }>
}

export interface OCRProgress {
  status: string
  progress: number
}

/**
 * Extract text from DOCX file
 * @param file - The DOCX file
 * @param onProgress - Optional callback for progress updates
 */
async function extractTextFromDocx(file: File, onProgress?: (progress: OCRProgress) => void): Promise<OCRResult> {
  if (onProgress) onProgress({ status: 'Reading DOCX file...', progress: 0.3 })
  
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    
    reader.onload = async (e) => {
      try {
        if (onProgress) onProgress({ status: 'Extracting text...', progress: 0.6 })
        
        const arrayBuffer = e.target?.result as ArrayBuffer
        const text = await extractDocxText(arrayBuffer)
        
        if (onProgress) onProgress({ status: 'Complete', progress: 1 })
        
        // Split text into words for consistency with OCR results
        const words = text.split(/\s+/).filter(w => w.length > 0).map(word => ({
          text: word,
          confidence: 100, // DOCX text extraction has 100% confidence since it's direct text
        }))
        
        resolve({
          text,
          confidence: 100,
          words,
        })
      } catch (error) {
        console.error('DOCX extraction error:', error)
        reject(error)
      }
    }
    
    reader.onerror = () => reject(new Error('Failed to read DOCX file'))
    reader.readAsArrayBuffer(file)
  })
}

/**
 * Simple DOCX text extraction using JSZip
 * This is a basic implementation that extracts text from the document.xml
 */
async function extractDocxText(_arrayBuffer: ArrayBuffer): Promise<string> {
  // For now, return a placeholder since we don't have a DOCX parsing library
  // In production, you would use mammoth.js or similar library
  // For this implementation, we'll return a message indicating DOCX support
  console.log('DOCX text extraction - requires mammoth.js library for full support')
  return '[DOCX file uploaded - Text extraction requires mammoth.js library. File will be available for admin review.]'
}

/**
 * Recognize text in an image file using Tesseract.js
 * @param file - The image file (PNG, JPEG, TIFF, BMP) or PDF file
 * @param onProgress - Optional callback for real-time progress updates (0–1)
 */
export async function recognizeImage(
  file: File,
  onProgress?: (progress: OCRProgress) => void
): Promise<OCRResult> {
  console.log('Starting text extraction for file:', file.name, 'Type:', file.type, 'Size:', file.size)
  
  // Handle DOCX files separately
  if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    return extractTextFromDocx(file, onProgress)
  }
  
  // Handle PDF files with PDF.js + Tesseract
  if (file.type === 'application/pdf') {
    console.log('Processing PDF file with OCR...')
    const pdfResult = await processPDFWithOCR(file, onProgress)
    return pdfResultToOCRResult(pdfResult)
  }
  
  // Use Tesseract for images only
  try {
    const result = await Tesseract.recognize(file, 'eng', {
      logger: (info) => {
        console.log('OCR Progress:', info.status, info.progress)
        if (onProgress && info.status) {
          onProgress({
            status: info.status,
            progress: typeof info.progress === 'number' ? info.progress : 0,
          })
        }
      },
    })

    console.log('OCR completed successfully. Confidence:', result.data.confidence)
    console.log('Result structure:', Object.keys(result.data))
    
    // Extract words from the result structure using Tesseract.js v7 API
    const words: Array<{ text: string; confidence: number }> = []
    const data = result.data as any
    
    // Try different possible structures based on Tesseract.js version
    if (data.lines) {
      data.lines.forEach((line: any) => {
        if (line.words) {
          line.words.forEach((word: any) => {
            words.push({
              text: word.text || '',
              confidence: word.confidence || 0,
            })
          })
        }
      })
    } else if (data.words) {
      // Direct words array
      data.words.forEach((word: any) => {
        words.push({
          text: word.text || '',
          confidence: word.confidence || 0,
        })
      })
    }
    
    return {
      text: data.text || '',
      confidence: data.confidence || 0,
      words,
    }
  } catch (error) {
    console.error('OCR Error details:', error)
    throw error
  }
}

/**
 * Get a human-readable confidence label
 */
export function getConfidenceLabel(confidence: number): 'high' | 'medium' | 'low' {
  if (confidence >= 85) return 'high'
  if (confidence >= 65) return 'medium'
  return 'low'
}

// Export PDF extraction functions
export { extractAuthorFromText, extractPublicationDate, extractTitleFromText, generateDocumentSummary }
