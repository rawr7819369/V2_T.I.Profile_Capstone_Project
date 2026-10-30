import assert from 'node:assert/strict'
import test from 'node:test'

// PDF.js is imported by the OCR module and expects these browser globals in Node.
Object.assign(globalThis, {
  DOMMatrix: class DOMMatrix {},
  ImageData: class ImageData {},
  Path2D: class Path2D {},
})

const { extractMetadataFromText } = await import('../src/lib/tesseract')
const { classifyDocument } = await import('../src/lib/documentClassifier')

test('extracts the identifier after Memo No.', () => {
  const metadata = extractMetadataFromText(`
    MEMORANDUM
    Memo No.: CCS-2026-014
    Date: March 14, 2026
    From: College of Computer Studies
    Subject: Faculty Development Workshop
  `)

  assert.equal(metadata.referenceNumber, 'CCS-2026-014')
  assert.equal(metadata.referenceNumberConfidence, 0.95)
  assert.equal(metadata.keywords.includes('ccs-2026-014'), false)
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

  assert.deepEqual(classification, {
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

  assert.equal(classification.suggestedDepartment, 'General/Institution-wide')
  assert.equal(classification.suggestedAccessLevel, 'General/Institution-wide')
  assert.deepEqual(classification.matchedKeywords, [])
})

test('uses department keyword map insertion order to break ties', () => {
  const classification = classifyDocument(
    { title: 'Shared Systems Notice' },
    'The system update affects network operations.',
    { Registrar: ['system'], 'IT Administration': ['network'] }
  )

  assert.equal(classification.suggestedDepartment, 'Registrar')
  assert.deepEqual(classification.matchedKeywords, ['system'])
})