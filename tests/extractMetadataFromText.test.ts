import { expect, test } from 'vitest'

// PDF.js is imported by the OCR module and expects these browser globals in Node.
Object.assign(globalThis, {
  DOMMatrix: class DOMMatrix {},
  ImageData: class ImageData {},
  Path2D: class Path2D {},
})

const { extractMemoFields, classifyDocument } = await import(
  '../src/lib/documentClassifier'
)

test('extracts the reference number and date from memo OCR text', () => {
  const fields = extractMemoFields(`
    MEMORANDUM
    Memo No.: CCS-2026-014
    Date: March 14, 2026
    From: College of Computer Studies
    Subject: Faculty Development Workshop
  `)

  expect(fields.memorandumNo).toContain('CCS-2026-014')
  expect(fields.date).toBeTruthy()
})

test('classifies a document from metadata and OCR department matches', () => {
  const classification = classifyDocument(
    { title: 'Programming Workshop', documentType: 'memo' },
    'This memo covers software development training for faculty.',
    {
      'College of Computer Studies': ['programming', 'software', 'development'],
      Registrar: ['transcript', 'registration'],
    }
  )

  expect(classification).toEqual({
    suggestedDepartment: 'College of Computer Studies',
    suggestedAccessLevel: 'Department-only',
    suggestedCategory: 'Administrative',
    matchedKeywords: ['programming', 'software', 'development'],
  })
})

test('falls back to institution-wide access when no department matches', () => {
  const classification = classifyDocument(
    { title: 'Campus Holiday Notice' },
    'The institution will be closed on Friday.',
    { Registrar: ['transcript'], Library: ['catalog'] }
  )

  expect(classification.suggestedDepartment).toBe('General/Institution-wide')
  expect(classification.suggestedAccessLevel).toBe('General/Institution-wide')
  expect(classification.matchedKeywords).toEqual([])
})

test('uses department keyword map insertion order to break ties', () => {
  const classification = classifyDocument(
    { title: 'Shared Systems Notice' },
    'The system update affects network operations.',
    { Registrar: ['system'], 'IT Administration': ['network'] }
  )

  expect(classification.suggestedDepartment).toBe('Registrar')
  expect(classification.matchedKeywords).toEqual(['system'])
})