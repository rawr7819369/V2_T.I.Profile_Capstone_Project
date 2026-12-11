import assert from 'node:assert/strict'
import test from 'node:test'
import {
  getDisplayName,
  normalizeForCompare,
  sanitizeStorageName,
} from '../src/utils/fileNames.ts'
import { matchesDuplicateMetadata } from '../src/utils/duplicateMetadata.ts'
import { normalizeDepartmentId } from '../src/utils/department.ts'
import { calculateFileHash } from '../src/utils/fileHash.ts'

test('sanitizes a storage filename and keeps one lowercase extension', () => {
  assert.equal(
    sanitizeStorageName('  Annual Report (Final).PDF.pdf  '),
    'Annual_Report_Final.pdf',
  )
})

test('uses the original filename as the display name', () => {
  assert.equal(
    getDisplayName({
      file_name: 'Budget Memo.PDF',
      metadata: { title: 'Revised Budget Instructions' },
    }),
    'Budget Memo.PDF',
  )
})

test('normalizes filename case and punctuation for comparison', () => {
  assert.equal(
    normalizeForCompare('Memo-2026.PDF'),
    normalizeForCompare(' memo 2026.pdf '),
  )
  assert.equal(
    normalizeForCompare('Memo-2026.pdf.pdf'),
    normalizeForCompare('Memo-2026.pdf'),
  )
  assert.notEqual(
    normalizeForCompare('Memo-2026.PDF'),
    normalizeForCompare('Memo-2025.PDF'),
  )
})

test('normalizes department labels and either parenthetical code format', () => {
  assert.equal(normalizeDepartmentId('College of Engineering'), 'cea')
  assert.equal(normalizeDepartmentId('College of Engineering (CEA)'), 'cea')
  assert.equal(normalizeDepartmentId('CEA (College of Engineering)'), 'cea')
})

test('matches OCR identity across formats, but not similar title/date metadata', () => {
  const firstScan = {
    title: 'Faculty Development Workshop',
    referenceNumber: 'CCS-2026-014',
    dateIssued: '2026-03-14',
  }
  const rescannedCopy = {
    title: 'Faculty Development Workshop',
    referenceNumber: 'CCS 2026 014',
    dateIssued: 'March 14, 2026',
  }

  assert.equal(matchesDuplicateMetadata(firstScan, rescannedCopy), true)
  assert.equal(
    matchesDuplicateMetadata(firstScan, {
      title: 'Faculty Development Workshop Schedule',
      referenceNumber: 'CCS-2026-014',
      dateIssued: '2026-03-15',
    }),
    false,
  )
})

test('uses the normalized filename only as corroboration, never by itself', () => {
  assert.equal(
    matchesDuplicateMetadata(
      { title: 'Policy Update' },
      { title: 'Policy Update' },
      true,
    ),
    true,
  )
  assert.equal(
    matchesDuplicateMetadata(
      { title: 'Policy Update' },
      { title: 'Policy Update' },
    ),
    false,
  )
  assert.equal(
    matchesDuplicateMetadata(
      { title: 'Policy Update', dateIssued: '2026-03-01' },
      { title: 'Policy Update', dateIssued: '2026-04-01' },
      true,
    ),
    false,
  )
})

test('hashes identical bytes equally regardless of filename and distinguishes changed bytes', async () => {
  const original = new File(['same document bytes'], 'memo.pdf')
  const renamedCopy = new File(['same document bytes'], 'renamed-copy.pdf')
  const differentContent = new File(['different document bytes'], 'memo.pdf')

  assert.equal(
    await calculateFileHash(original),
    await calculateFileHash(renamedCopy),
  )
  assert.notEqual(
    await calculateFileHash(original),
    await calculateFileHash(differentContent),
  )
})
