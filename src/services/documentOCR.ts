import { classifyDocument } from '../lib/documentClassifier'
import type { ClassificationResult } from '../lib/documentClassifier'
import { recognizeImage } from '../lib/tesseract'
import type {
  OCRProgress,
  OCRRecognitionOptions,
  OCRResult,
} from '../lib/tesseract'

export type AccessLevel = 'department' | 'public'

export function normalizeAccessLevel(value: unknown): AccessLevel {
  if (typeof value !== 'string') {
    return 'department'
  }

  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')

  if (
    [
      'public',
      'general institution',
      'general department',
      'general departments',
      'institution wide',
      'all departments',
    ].includes(normalized)
  ) {
    return 'public'
  }

  return 'department'
}

export function recognizeDocument(
  file: File,
  onProgress?: (progress: OCRProgress) => void,
  options: OCRRecognitionOptions = {},
): Promise<OCRResult> {
  return recognizeImage(file, onProgress, options)
}

export function classifyOCRResult(
  result: OCRResult,
  department?: string,
): ClassificationResult {
  const initialClassification = classifyDocument(result, department)
  const normalizedDepartment = department?.trim()

  return {
    ...initialClassification,
    metadata: {
      ...initialClassification.metadata,
      ...(normalizedDepartment
        ? {
            department: normalizedDepartment,
            category: normalizedDepartment,
          }
        : {}),
      suggestedAccessLevel: normalizeAccessLevel(
        initialClassification.metadata.suggestedAccessLevel,
      ),
    },
  }
}
