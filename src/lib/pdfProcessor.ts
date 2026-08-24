import * as pdfjsLib from 'pdfjs-dist'
import type { OCRResult, OCRProgress } from './tesseract'
import { recognizeImage } from './tesseract'

// Set up PDF.js worker with jsdelivr CDN
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`

export interface PDFPageResult {
  pageNumber: number
  text: string
  confidence: number
  words: Array<{ text: string; confidence: number }>
}

export interface PDFProcessingResult {
  fullText: string
  pages: PDFPageResult[]
  totalPages: number
  overallConfidence: number
  metadata: {
    author?: string
    title?: string
    subject?: string
    keywords?: string
    creator?: string
    producer?: string
    creationDate?: string
    modificationDate?: string
  }
}

/**
 * Convert PDF page to canvas image for OCR processing
 */
async function convertPageToImage(
  pdf: pdfjsLib.PDFDocumentProxy,
  pageNumber: number,
  scale: number = 2.0
): Promise<HTMLCanvasElement> {
  const page = await pdf.getPage(pageNumber)
  
  const viewport = page.getViewport({ scale })
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  
  if (!context) {
    throw new Error('Could not get canvas context')
  }
  
  canvas.height = viewport.height
  canvas.width = viewport.width
  
  await page.render({
    canvasContext: context,
    viewport: viewport,
    canvas: canvas
  }).promise
  
  return canvas
}

/**
 * Extract metadata from PDF document
 */
async function extractPDFMetadata(pdf: pdfjsLib.PDFDocumentProxy): Promise<PDFProcessingResult['metadata']> {
  try {
    const metadata = await pdf.getMetadata()
    const info = metadata.info as any
    
    return {
      author: info?.Author,
      title: info?.Title,
      subject: info?.Subject,
      keywords: info?.Keywords,
      creator: info?.Creator,
      producer: info?.Producer,
      creationDate: info?.CreationDate,
      modificationDate: info?.ModDate,
    }
  } catch (error) {
    console.error('Error extracting PDF metadata:', error)
    return {}
  }
}

/**
 * Process a single PDF page with OCR
 */
async function processPDFPage(
  pdf: pdfjsLib.PDFDocumentProxy,
  pageNumber: number,
  onProgress?: (progress: OCRProgress) => void
): Promise<PDFPageResult> {
  const canvas = await convertPageToImage(pdf, pageNumber)
  
  // Convert canvas to blob
  const blob = await new Promise<Blob>((resolve) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else resolve(new Blob())
    }, 'image/png')
  })
  
  // Create File object from blob
  const file = new File([blob], `page-${pageNumber}.png`, { type: 'image/png' })
  
  // Run OCR on the page
  const result = await recognizeImage(file, onProgress)
  
  return {
    pageNumber,
    text: result.text,
    confidence: result.confidence,
    words: result.words,
  }
}

/**
 * Process entire PDF with OCR
 */
export async function processPDFWithOCR(
  file: File,
  onProgress?: (progress: OCRProgress) => void
): Promise<PDFProcessingResult> {
  console.log('Starting PDF OCR processing for:', file.name)
  
  if (onProgress) {
    onProgress({ status: 'Loading PDF...', progress: 0.05 })
  }
  
  // Load PDF document
  const arrayBuffer = await file.arrayBuffer()
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer })
  const pdf = await loadingTask.promise
  
  const totalPages = pdf.numPages
  console.log('PDF loaded with', totalPages, 'pages')
  
  if (onProgress) {
    onProgress({ status: `Extracting metadata...`, progress: 0.1 })
  }
  
  // Extract PDF metadata
  const metadata = await extractPDFMetadata(pdf)
  console.log('PDF metadata:', metadata)
  
  // Process each page
  const pages: PDFPageResult[] = []
  let fullText = ''
  let totalConfidence = 0
  
  for (let i = 1; i <= totalPages; i++) {
    const pageProgress = 0.1 + ((i - 1) / totalPages) * 0.8
    
    if (onProgress) {
      onProgress({ 
        status: `Processing page ${i} of ${totalPages}...`, 
        progress: pageProgress 
      })
    }
    
    const pageResult = await processPDFPage(pdf, i, (pageProgress) => {
      if (onProgress) {
        onProgress({
          status: `OCR on page ${i} of ${totalPages}...`,
          progress: pageProgress.progress + ((i - 1) / totalPages) * 0.8
        })
      }
    })
    
    pages.push(pageResult)
    fullText += pageResult.text + '\n\n'
    totalConfidence += pageResult.confidence
  }
  
  const overallConfidence = totalPages > 0 ? totalConfidence / totalPages : 0
  
  if (onProgress) {
    onProgress({ status: 'Complete', progress: 1 })
  }
  
  console.log('PDF OCR processing complete. Overall confidence:', overallConfidence)
  
  return {
    fullText,
    pages,
    totalPages,
    overallConfidence,
    metadata,
  }
}

/**
 * Convert PDF processing result to OCRResult format for compatibility
 */
export function pdfResultToOCRResult(pdfResult: PDFProcessingResult): OCRResult {
  return {
    text: pdfResult.fullText,
    confidence: pdfResult.overallConfidence,
    words: pdfResult.pages.flatMap(page => page.words),
  }
}

/**
 * Extract author information from text content
 */
export function extractAuthorFromText(text: string, pdfMetadata?: PDFProcessingResult['metadata']): string | null {
  // First check PDF metadata
  if (pdfMetadata?.author) {
    return pdfMetadata.author
  }
  
  // Try to extract from text using common patterns
  const authorPatterns = [
    /(?:author|by|written by|created by)\s*[:\s]+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)/gi,
    /^(.+)\n.+$/gm, // First line might be author
  ]
  
  for (const pattern of authorPatterns) {
    const match = text.match(pattern)
    if (match && match[1]) {
      return match[1].trim()
    }
  }
  
  return null
}

/**
 * Extract publication date from text content
 */
export function extractPublicationDate(text: string, pdfMetadata?: PDFProcessingResult['metadata']): string | null {
  // First check PDF metadata
  if (pdfMetadata?.creationDate) {
    return pdfMetadata.creationDate
  }
  
  // Try to extract from text using common patterns
  const datePatterns = [
    /\b(?:published|date|publication date|released)\s*[:\s]+(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})\b/gi,
    /\b(\d{4})\b/g, // Look for 4-digit years
    /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4}\b/gi,
  ]
  
  for (const pattern of datePatterns) {
    const match = text.match(pattern)
    if (match && match[1]) {
      return match[1].trim()
    }
  }
  
  return null
}

/**
 * Extract document title from text content
 */
export function extractTitleFromText(text: string, pdfMetadata?: PDFProcessingResult['metadata']): string | null {
  // First check PDF metadata
  if (pdfMetadata?.title) {
    return pdfMetadata.title
  }
  
  // Try to extract from text - first significant line
  const lines = text.split('\n').filter(line => line.trim().length > 10)
  if (lines.length > 0) {
    return lines[0].trim()
  }
  
  return null
}

/**
 * Generate document summary from content
 */
export function generateDocumentSummary(text: string): string {
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20)
  
  if (sentences.length === 0) {
    return 'No content available for summary.'
  }
  
  // Take first few sentences as summary
  const summaryLength = Math.min(3, sentences.length)
  const summary = sentences.slice(0, summaryLength).join('. ').trim()
  
  return summary + (sentences.length > summaryLength ? '...' : '')
}
