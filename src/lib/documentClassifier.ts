import type { OCRResult } from './tesseract'
import { extractAuthorFromText, extractPublicationDate, extractTitleFromText, generateDocumentSummary } from './tesseract'

export interface DocumentMetadata {
  title: string
  category: string
  department: string
  documentType: string
  tags: string[]
  confidence: number
  suggestedAccessLevel: 'public' | 'department' | 'private' | 'confidential'
  suggestedArchiveCategory: 'permanent' | '5-year' | '10-year' | 'temporary'
  extractedFields: {
    dates?: string[]
    amounts?: string[]
    names?: string[]
    referenceNumbers?: string[]
    departments?: string[]
    author?: string | null
    publicationDate?: string | null
    documentSummary?: string
  }
}

export interface ClassificationResult {
  metadata: DocumentMetadata
  confidence: number
  reasoning: string[]
}

const DEPARTMENT_KEYWORDS = {
  'College of Computer Studies': ['computer', 'it', 'programming', 'software', 'technology', 'coding', 'development', 'cs', 'computing'],
  'College of Engineering': ['engineering', 'mechanical', 'civil', 'electrical', 'structural', 'design', 'technical'],
  'College of Business': ['business', 'finance', 'accounting', 'marketing', 'management', 'economics', 'commerce'],
  'College of Arts and Sciences': ['arts', 'science', 'mathematics', 'physics', 'chemistry', 'biology', 'literature'],
  'College of Health Sciences': ['health', 'medical', 'nursing', 'medicine', 'pharmacy', 'clinical'],
  'College of Education': ['education', 'teaching', 'curriculum', 'pedagogy', 'academic', 'instruction'],
  'HR Department': ['hr', 'human resources', 'personnel', 'recruitment', 'hiring', 'employee', 'staff'],
  'Finance Department': ['finance', 'budget', 'financial', 'accounting', 'payment', 'expense', 'revenue'],
  'Library': ['library', 'book', 'catalog', 'resource', 'reading', 'journal'],
  'Admissions': ['admission', 'enrollment', 'application', 'student', 'registration', 'entrance'],
  'Registrar': ['registrar', 'record', 'transcript', 'grade', 'academic record', 'certificate'],
  'IT Administration': ['it admin', 'system', 'network', 'server', 'infrastructure', 'security'],
}

const DOCUMENT_CATEGORIES = {
  'Academic Records': ['transcript', 'grade', 'academic', 'record', 'certificate', 'diploma', 'degree'],
  'Financial Documents': ['invoice', 'receipt', 'payment', 'budget', 'expense', 'financial', 'account'],
  'HR Documents': ['employee', 'personnel', 'contract', 'leave', 'attendance', 'hiring', 'termination'],
  'Administrative': ['memo', 'notice', 'announcement', 'policy', 'procedure', 'guideline'],
  'Research': ['research', 'thesis', 'dissertation', 'study', 'paper', 'publication', 'journal'],
  'Legal': ['contract', 'agreement', 'legal', 'compliance', 'regulation', 'permit'],
  'Technical': ['manual', 'specification', 'technical', 'blueprint', 'design', 'schematic'],
  'Correspondence': ['letter', 'email', 'correspondence', 'communication', 'message'],
}

const ACCESS_LEVEL_KEYWORDS = {
  'confidential': ['confidential', 'secret', 'private', 'sensitive', 'restricted', 'internal only'],
  'private': ['personal', 'individual', 'private', 'personnel', 'staff only'],
  'department': ['department', 'internal', 'team', 'division', 'unit'],
  'public': ['public', 'open', 'general', 'announcement', 'notice', 'published'],
}

const ARCHIVE_CATEGORIES = {
  'permanent': ['permanent', 'indefinite', 'forever', 'permanent record', 'archival'],
  '10-year': ['10 year', 'ten year', 'decade', 'long-term', '10 years'],
  '5-year': ['5 year', 'five year', 'medium-term', '5 years'],
  'temporary': ['temporary', 'short-term', 'draft', 'working', 'preliminary'],
}

/**
 * Extract dates from text using regex patterns
 */
function extractDates(text: string): string[] {
  const datePatterns = [
    /\b\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}\b/g, // MM/DD/YYYY, MM-DD-YYYY
    /\b\d{4}[\/\-\.]\d{1,2}[\/\-\.]\d{1,2}\b/g, // YYYY-MM-DD
    /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4}\b/gi, // January 15, 2024
  ]
  
  const dates: string[] = []
  for (const pattern of datePatterns) {
    const matches = text.match(pattern)
    if (matches) {
      dates.push(...matches)
    }
  }
  return [...new Set(dates)] // Remove duplicates
}

/**
 * Extract monetary amounts from text
 */
function extractAmounts(text: string): string[] {
  const amountPatterns = [
    /\$\s*\d{1,3}(?:,\d{3})*(?:\.\d{2})?/g, // $1,234.56
    /\d{1,3}(?:,'\d{3})*(?:\.\d{2})?\s*(?:USD|PHP|EUR|GBP)/gi, // 1,234.56 USD
  ]
  
  const amounts: string[] = []
  for (const pattern of amountPatterns) {
    const matches = text.match(pattern)
    if (matches) {
      amounts.push(...matches)
    }
  }
  return [...new Set(amounts)]
}

/**
 * Extract names from text (simple pattern matching)
 */
function extractNames(text: string): string[] {
  const namePattern = /\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)+\b/g
  const matches = text.match(namePattern)
  return matches ? [...new Set(matches)] : []
}

/**
 * Extract reference numbers from text
 */
function extractReferenceNumbers(text: string): string[] {
  const refPatterns = [
    /\b(?:REF|REF NO|REFERENCE|ID|NO)\s*[:#]?\s*[A-Z0-9\-]+/gi,
    /\b[A-Z]{2,4}-\d{4,6}\b/g, // Pattern like ABC-12345
  ]
  
  const refs: string[] = []
  for (const pattern of refPatterns) {
    const matches = text.match(pattern)
    if (matches) {
      refs.push(...matches)
    }
  }
  return [...new Set(refs)]
}

/**
 * Classify document based on extracted text
 */
export function classifyDocument(ocrResult: OCRResult, userDepartment?: string): ClassificationResult {
  const text = ocrResult.text.toLowerCase()
  const originalText = ocrResult.text // Keep original case for better extraction
  const words = ocrResult.words.map(w => w.text.toLowerCase())
  const reasoning: string[] = []
  
  // Extract PDF-specific metadata
  const author = extractAuthorFromText(originalText)
  const publicationDate = extractPublicationDate(originalText)
  const extractedTitle = extractTitleFromText(originalText)
  const documentSummary = generateDocumentSummary(originalText)
  
  // Extract fields
  const extractedFields = {
    dates: extractDates(originalText),
    amounts: extractAmounts(originalText),
    names: extractNames(originalText),
    referenceNumbers: extractReferenceNumbers(originalText),
    departments: [] as string[],
    author,
    publicationDate,
    documentSummary,
  }
  
  // Add PDF metadata to reasoning
  if (author) {
    reasoning.push(`Detected author: "${author}"`)
  }
  if (publicationDate) {
    reasoning.push(`Detected publication date: "${publicationDate}"`)
  }
  if (documentSummary) {
    reasoning.push(`Generated document summary from content`)
  }
  
  // Detect department
  let detectedDepartment = userDepartment || 'General'
  let departmentConfidence = 0
  
  for (const [dept, keywords] of Object.entries(DEPARTMENT_KEYWORDS)) {
    const matchCount = keywords.filter(keyword => text.includes(keyword)).length
    if (matchCount > departmentConfidence) {
      departmentConfidence = matchCount
      detectedDepartment = dept
    }
  }
  
  if (departmentConfidence > 0) {
    reasoning.push(`Detected department as "${detectedDepartment}" based on ${departmentConfidence} matching keywords`)
    extractedFields.departments.push(detectedDepartment)
  }
  
  // Detect document category
  let detectedCategory = 'Uncategorized'
  let categoryConfidence = 0
  
  for (const [category, keywords] of Object.entries(DOCUMENT_CATEGORIES)) {
    const matchCount = keywords.filter(keyword => text.includes(keyword)).length
    if (matchCount > categoryConfidence) {
      categoryConfidence = matchCount
      detectedCategory = category
    }
  }
  
  if (categoryConfidence > 0) {
    reasoning.push(`Classified as "${detectedCategory}" based on ${categoryConfidence} matching keywords`)
  }
  
  // Detect access level
  let suggestedAccessLevel: 'public' | 'department' | 'private' | 'confidential' = 'department'
  for (const [level, keywords] of Object.entries(ACCESS_LEVEL_KEYWORDS)) {
    if (keywords.some(keyword => text.includes(keyword))) {
      suggestedAccessLevel = level as any
      reasoning.push(`Suggested access level "${level}" based on keyword match`)
      break
    }
  }
  
  // Detect archive category
  let suggestedArchiveCategory: 'permanent' | '5-year' | '10-year' | 'temporary' = '5-year'
  for (const [category, keywords] of Object.entries(ARCHIVE_CATEGORIES)) {
    if (keywords.some(keyword => text.includes(keyword))) {
      suggestedArchiveCategory = category as any
      reasoning.push(`Suggested archive category "${category}" based on keyword match`)
      break
    }
  }
  
  // Generate tags from unique meaningful words
  const meaningfulWords = words.filter(w => w.length > 4)
  const uniqueWords = [...new Set(meaningfulWords)]
  const suggestedTags = uniqueWords.slice(0, 8).map(w => w.charAt(0).toUpperCase() + w.slice(1))
  
  // Use extracted title if available, otherwise generate from meaningful words
  const suggestedTitle = extractedTitle || (meaningfulWords.length > 0 
    ? meaningfulWords.slice(0, 5).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
    : 'Untitled Document')
  
  // Calculate overall confidence
  const baseConfidence = ocrResult.confidence
  const classificationBoost = (categoryConfidence + departmentConfidence) * 5
  const overallConfidence = Math.min(100, baseConfidence + classificationBoost)
  
  return {
    metadata: {
      title: suggestedTitle,
      category: detectedCategory,
      department: detectedDepartment,
      documentType: detectedCategory.toLowerCase().replace(/\s+/g, '-'),
      tags: suggestedTags,
      confidence: overallConfidence,
      suggestedAccessLevel,
      suggestedArchiveCategory,
      extractedFields,
    },
    confidence: overallConfidence,
    reasoning,
  }
}

/**
 * Get document type from file MIME type
 */
export function getDocumentTypeFromMimeType(mimeType: string): string {
  const typeMap: Record<string, string> = {
    'application/pdf': 'PDF Document',
    'image/jpeg': 'JPEG Image',
    'image/png': 'PNG Image',
    'image/tiff': 'TIFF Image',
    'image/bmp': 'BMP Image',
    'image/webp': 'WebP Image',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Word Document',
    'application/msword': 'Word Document',
  }
  return typeMap[mimeType] || 'Unknown Document'
}
