import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { readdir, readFile } from 'node:fs/promises'
import { dirname, extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const mocks = vi.hoisted(() => ({
  rows: [] as Array<Record<string, unknown>>,
  queryError: null as { code?: string; message?: string } | null,
  departmentFilter: null as string[] | null,
  documentRecord: {
    storage_path: 'cea/sample.pdf',
    status: 'Verified',
  } as Record<string, unknown>,
  singleError: null as { message?: string } | null,
  count: 0,
  selectCalls: [] as unknown[][],
  orCalls: [] as string[],
  download: vi.fn(),
  refreshSession: vi.fn(),
  from: vi.fn(),
  storageFrom: vi.fn(),
}))

vi.mock('../src/supabase/config', () => ({
  STORAGE_BUCKET: 'documents',
  supabase: {
    from: mocks.from,
    storage: { from: mocks.storageFrom },
    auth: { refreshSession: mocks.refreshSession },
  },
}))

import {
  checkForDuplicateDocument,
} from '../src/services/duplicateDocuments'
import { searchDocuments } from '../src/supabase/documents'
import {
  openStoredDocument,
} from '../src/utils/openStoredDocument'
import { escapeSearchTerm } from '../src/utils/searchTerms'
import {
  OCR_PDF_MAX_PAGES,
  OCR_PDF_MAX_SIZE_BYTES,
  validateOCRFileSize,
  validatePDFPageCount,
} from '../src/lib/ocrLimits'
import {
  getDisplayName,
  normalizeForCompare,
  sanitizeStorageName,
} from '../src/utils/fileNames'
import { calculateFileHash } from '../src/utils/fileHash'
import { normalizeDepartmentId } from '../src/utils/department'
import {
  getScannedDocumentSummary,
  getScannedPageLabel,
  moveScannedPage,
  removeScannedPage,
  rotateScannedPage,
} from '../src/utils/scannedPageList'

let classifyOCRResult: typeof import('../src/services/documentOCR').classifyOCRResult

function createQuery() {
  const query = {
    select: vi.fn(),
    order: vi.fn(),
    or: vi.fn(),
    eq: vi.fn(),
    in: vi.fn(),
    gte: vi.fn(),
    lte: vi.fn(),
    range: vi.fn(),
    single: vi.fn(),
  }

  query.select.mockImplementation((...args: unknown[]) => {
    mocks.selectCalls.push(args)
    return query
  })
  query.order.mockReturnValue(query)
  query.or.mockImplementation((value: string) => {
    mocks.orCalls.push(value)
    return query
  })
  query.eq.mockReturnValue(query)
  query.in.mockImplementation((_column: string, values: string[]) => {
    mocks.departmentFilter = values
    return query
  })
  query.gte.mockReturnValue(query)
  query.lte.mockReturnValue(query)
  query.range.mockImplementation(async () => {
    const rows = mocks.departmentFilter
      ? mocks.rows.filter(row =>
          mocks.departmentFilter?.includes(String(row.department_id)),
        )
      : mocks.rows
    return {
      data: rows,
      error: mocks.queryError,
      count: mocks.count,
    }
  })
  query.single.mockImplementation(async () => ({
    data: mocks.documentRecord,
    error: mocks.singleError,
  }))

  return query
}

async function listSourceFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true })
  const nested = await Promise.all(
    entries.map(async entry => {
      const path = resolve(directory, entry.name)
      if (entry.isDirectory()) return listSourceFiles(path)
      return ['.ts', '.tsx'].includes(extname(entry.name)) ? [path] : []
    }),
  )

  return nested.flat()
}

describe('shared utility and flow tests', () => {
  beforeAll(async () => {
    Object.assign(globalThis, {
      DOMMatrix: class DOMMatrix {},
      ImageData: class ImageData {},
      Path2D: class Path2D {},
    })
    ;({ classifyOCRResult } = await import('../src/services/documentOCR'))
  })

  beforeEach(() => {
    mocks.rows = []
    mocks.queryError = null
    mocks.departmentFilter = null
    mocks.documentRecord = {
      storage_path: 'cea/sample.pdf',
      status: 'Verified',
    }
    mocks.singleError = null
    mocks.count = 0
    mocks.selectCalls = []
    mocks.orCalls = []
    mocks.download.mockReset()
    mocks.refreshSession.mockReset()

    const query = createQuery()
    mocks.from.mockReset().mockReturnValue(query)
    mocks.storageFrom.mockReset().mockReturnValue({
      download: mocks.download,
    })
    mocks.refreshSession.mockResolvedValue({
      data: { session: { access_token: 'refreshed-for-test' } },
      error: null,
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('uses the original uploaded name for display and normalizes storage names', () => {
    expect(sanitizeStorageName('  Annual Report (Final).PDF.pdf  ')).toBe(
      'Annual_Report_Final.pdf',
    )
    expect(
      getDisplayName({
        file_name: 'Budget Memo.PDF',
        metadata: { title: 'Revised Budget Instructions' },
      }),
    ).toBe('Budget Memo.PDF')
    expect(normalizeForCompare('Memo-2026.PDF')).toBe('memo 2026')
  })

  it('normalizes known department labels and abbreviations', () => {
    expect(normalizeDepartmentId('College of Engineering')).toBe('cea')
    expect(normalizeDepartmentId('CEA (College of Engineering)')).toBe('cea')
    expect(normalizeDepartmentId('')).toBe('general')
  })

  it('reorders, rotates, and removes scan pages safely', () => {
    const pages = [{ id: 'one' }, { id: 'two' }, { id: 'three' }]

    expect(moveScannedPage(pages, 1, 1).map(page => page.id)).toEqual([
      'one',
      'three',
      'two',
    ])
    expect(moveScannedPage(pages, 0, -1)).toBe(pages)
    expect(removeScannedPage(pages, 'two').map(page => page.id)).toEqual([
      'one',
      'three',
    ])
    expect(rotateScannedPage(270)).toBe(0)
  })

  it('labels pages as one document with a clear page count', () => {
    expect(getScannedDocumentSummary(1)).toBe('1 document - 1 page')
    expect(getScannedDocumentSummary(3)).toBe('1 document - 3 pages')
    expect(getScannedPageLabel(0, 3)).toBe('Page 1 of 3')
    expect(getScannedPageLabel(2, 3)).toBe('Page 3 of 3')
  })

  it.each([
    ['memo', 'MEMORANDUM Memo No. CCS-2026-014'],
    ['manual', 'COMPUTER LABORATORY USER MANUAL'],
    ['policy', 'INFORMATION SECURITY POLICY'],
  ])('keeps OCR document type and reasoning for %s', (documentType, text) => {
    const classification = classifyOCRResult(
      { text, confidence: 99, words: [] },
      'College of Computer Studies',
    )

    expect(classification.metadata.documentType).toBe(documentType)
    expect(classification.metadata.department).toBe(
      'College of Computer Studies',
    )
    expect(classification.reasoning.length).toBeGreaterThan(0)
  })

  it('detects identical bytes under a renamed filename by SHA-256', async () => {
    const file = new File(['same document bytes'], 'original.pdf')
    const renamed = new File(['same document bytes'], 'renamed-copy.jpg')

    const result = await checkForDuplicateDocument({
      file,
      department: 'College of Engineering',
      candidates: [{ file: renamed, fileName: renamed.name }],
    })

    expect(result.duplicate).toMatchObject({
      fileName: 'renamed-copy.jpg',
      reason: 'content',
    })
  })

  it('does not flag similar names with different content and metadata', async () => {
    const file = new File(['new document'], 'Policy Update.pdf')
    const candidate = new File(['different document'], 'Policy-Update.PDF')

    const result = await checkForDuplicateDocument({
      file,
      department: 'College of Engineering',
      metadata: {
        title: 'Policy Update Schedule',
        dateIssued: '2026-03-15',
      },
      candidates: [{
        file: candidate,
        fileName: candidate.name,
        metadata: {
          title: 'Policy Update',
          dateIssued: '2026-03-14',
        },
      }],
    })

    expect(result.duplicate).toBeNull()
  })

  it('detects rescanned copies from matching OCR reference, title, and date', async () => {
    const original = new File(['first scan'], 'memo.pdf')
    const rescan = new File(['second scan with OCR noise'], 'memo-rescan.png')

    const result = await checkForDuplicateDocument({
      file: rescan,
      department: 'College of Computer Studies',
      metadata: {
        title: 'Faculty Development Workshop',
        referenceNumber: 'CCS 2026 014',
        dateIssued: 'March 14, 2026',
      },
      candidates: [{
        file: original,
        fileName: original.name,
        metadata: {
          title: 'Faculty Development Workshop',
          referenceNumber: 'CCS-2026-014',
          dateIssued: '2026-03-14',
        },
      }],
    })

    expect(result.duplicate?.reason).toBe('metadata')
  })

  it('scopes database duplicate lookups to normalized department aliases', async () => {
    const file = new File(['same hash across departments'], 'notice.pdf')
    mocks.rows = [{
      id: 'foreign-doc',
      file_name: 'notice.pdf',
      file_hash: await calculateFileHash(file),
      department_id: 'hr',
      metadata: {},
    }]

    const result = await checkForDuplicateDocument({
      file,
      department: 'College of Engineering',
    })

    expect(result.duplicate).toBeNull()
    expect(mocks.departmentFilter).toContain('cea')
    expect(mocks.departmentFilter).not.toContain('hr')
  })

  it('surfaces a missing file_hash column instead of treating it as no duplicate', async () => {
    mocks.queryError = {
      code: '42703',
      message: 'column documents.file_hash does not exist',
    }
    vi.spyOn(console, 'error').mockImplementation(() => {})

    await expect(
      checkForDuplicateDocument({
        file: new File(['new bytes'], 'new.pdf'),
        department: 'College of Engineering',
      }),
    ).rejects.toThrow(/missing documents\.file_hash/)
  })

  it('escapes LIKE wildcards and paginates search results with a narrow projection', async () => {
    const term = 'budget%_\\memo'
    const escaped = escapeSearchTerm(term)
    mocks.count = 14

    const result = await searchDocuments(term, {
      page: 3,
      pageSize: 5,
    })

    expect(escaped).toBe('budget\\%\\_\\\\memo')
    expect(mocks.orCalls[0]).toContain(
      `extracted_text.ilike.%${escaped}%`,
    )
    expect(mocks.selectCalls[0][0]).not.toContain('extracted_text')
    expect(result).toMatchObject({
      total: 14,
      page: 3,
      pageSize: 5,
    })
  })

  it('refreshes an expired session once and retries opening the stored file', async () => {
    const tab = {
      opener: {},
      document: { title: '', body: { textContent: '' } },
      location: { replace: vi.fn() },
      closed: false,
      close: vi.fn(),
    }
    vi.stubGlobal('window', {
      open: vi.fn(() => tab),
      setInterval: vi.fn(() => 1),
      clearInterval: vi.fn(),
    })
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-document')
    mocks.download
      .mockResolvedValueOnce({
        data: null,
        error: {
          code: 'InvalidJWT',
          message: '"exp" claim timestamp check failed',
        },
      })
      .mockResolvedValueOnce({
        data: new Blob(['mock PDF bytes'], { type: 'application/pdf' }),
        error: null,
      })

    await openStoredDocument('document-id')

    expect(mocks.refreshSession).toHaveBeenCalledOnce()
    expect(mocks.download).toHaveBeenCalledTimes(2)
    expect(tab.location.replace).toHaveBeenCalledWith('blob:mock-document')
    expect(tab.close).not.toHaveBeenCalled()
  })

  it('enforces the configured OCR file-size and page-count limits', () => {
    const oversizedPDF = new File([], 'oversized.pdf')
    Object.defineProperty(oversizedPDF, 'size', {
      value: OCR_PDF_MAX_SIZE_BYTES + 1,
    })

    expect(() => validateOCRFileSize(oversizedPDF)).toThrow(/above the .* MiB limit/)
    expect(() => validatePDFPageCount(OCR_PDF_MAX_PAGES + 1)).toThrow(
      /page limit/,
    )
    expect(() => validateOCRFileSize(new File([], 'scan.png'))).not.toThrow()
  })

  it('keeps document-expiry fields and status labels out of application source', async () => {
    const sourceRoot = resolve(
      dirname(fileURLToPath(import.meta.url)),
      '../src',
    )
    const sourceFiles = await listSourceFiles(sourceRoot)
    const source = (
      await Promise.all(sourceFiles.map(path => readFile(path, 'utf8')))
    ).join('\n')

    expect(source).not.toMatch(
      /\b(?:document[_-]?(?:expiry|expiration)|(?:expiry|expiration)[_-]?date|is[_-]?expired|is[_-]?expiring[_-]?soon|expires[_-]?at|expired[_-]?document|expiring[_-]?soon)\b/i,
    )
  })
})
