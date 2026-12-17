import { expect, test } from 'vitest'
import {
  getDisplayName,
  normalizeForCompare,
  sanitizeStorageName,
} from '../src/utils/fileNames.ts'
import { matchesDuplicateMetadata } from '../src/utils/duplicateMetadata.ts'
import { normalizeDepartmentId } from '../src/utils/department.ts'
import { calculateFileHash } from '../src/utils/fileHash.ts'

test('sanitizes a storage filename and keeps one lowercase extension', () => {
  expect(sanitizeStorageName('  Annual Report (Final).PDF.pdf  ')).toBe(
    'Annual_Report_Final.pdf',
  )
})

test('uses the original filename as the display name', () => {
  expect(
    getDisplayName({
      file_name: 'Budget Memo.PDF',
      metadata: { title: 'Revised Budget Instructions' },
    }),
  ).toBe('Budget Memo.PDF')
})

test('normalizes filename case and punctuation for comparison', () => {
  expect(normalizeForCompare('Memo-2026.PDF')).toBe(
    normalizeForCompare(' memo 2026.pdf '),
  )
  expect(normalizeForCompare('Memo-2026.pdf.pdf')).toBe(
    normalizeForCompare('Memo-2026.pdf'),
  )
  expect(
    normalizeForCompare('Memo-2026.PDF'),
  ).not.toBe(normalizeForCompare('Memo-2025.PDF'))
})

test.each([
  ['code immediately before parenthesis', 'CCS(College of Computer Studies)'],
  ['code with a space before parenthesis', 'CCS (College of Computer Studies)'],
  ['code after department name', 'College of Computer Studies (CCS)'],
])('normalizes department values with %s', (_format, value) => {
  expect(normalizeDepartmentId(value)).toBe('ccs')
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

  expect(matchesDuplicateMetadata(firstScan, rescannedCopy)).toBe(true)
  expect(
    matchesDuplicateMetadata(firstScan, {
      title: 'Faculty Development Workshop Schedule',
      referenceNumber: 'CCS-2026-014',
      dateIssued: '2026-03-15',
    }),
  ).toBe(false)
})

test('uses the normalized filename only as corroboration, never by itself', () => {
  expect(
    matchesDuplicateMetadata(
      { title: 'Policy Update' },
      { title: 'Policy Update' },
      true,
    ),
  ).toBe(true)
  expect(
    matchesDuplicateMetadata(
      { title: 'Policy Update' },
      { title: 'Policy Update' },
    ),
  ).toBe(false)
  expect(
    matchesDuplicateMetadata(
      { title: 'Policy Update', dateIssued: '2026-03-01' },
      { title: 'Policy Update', dateIssued: '2026-04-01' },
      true,
    ),
  ).toBe(false)
})

test('hashes identical bytes equally regardless of filename and distinguishes changed bytes', async () => {
  const original = new File(['same document bytes'], 'memo.pdf')
  const renamedCopy = new File(['same document bytes'], 'renamed-copy.pdf')
  const differentContent = new File(['different document bytes'], 'memo.pdf')

  expect(await calculateFileHash(original)).toBe(
    await calculateFileHash(renamedCopy),
  )
  expect(await calculateFileHash(original)).not.toBe(
    await calculateFileHash(differentContent),
  )
})
