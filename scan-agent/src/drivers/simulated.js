function createSamplePdf(pageCount, options) {
  const objects = []
  objects.push('<< /Type /Catalog /Pages 2 0 R >>')
  const pageIds = Array.from({ length: pageCount }, (_, index) => 4 + index * 2)
  objects.push(
    `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] /Count ${pageCount} >>`,
  )
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')

  for (let index = 0; index < pageCount; index += 1) {
    const pageId = pageIds[index]
    const contentId = pageId + 1
    const stream = [
      'BT',
      '/F1 24 Tf',
      '72 720 Td',
      `(Simulated scanner page ${index + 1}) Tj`,
      '0 -42 Td',
      '(T.I.Pro-File local scan agent test document) Tj',
      '0 -42 Td',
      `(Resolution requested: ${options.dpi} DPI; ${options.colorMode}) Tj`,
      'ET',
    ].join('\n')
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>`,
    )
    objects.push(
      `<< /Length ${Buffer.byteLength(stream, 'ascii')} >>\nstream\n${stream}\nendstream`,
    )
  }

  const chunks = [Buffer.from('%PDF-1.4\n%ScanAgent\n', 'ascii')]
  const offsets = [0]
  let length = chunks[0].length

  for (let index = 0; index < objects.length; index += 1) {
    offsets.push(length)
    const objectChunk = Buffer.from(
      `${index + 1} 0 obj\n${objects[index]}\nendobj\n`,
      'ascii',
    )
    chunks.push(objectChunk)
    length += objectChunk.length
  }

  const xrefOffset = length
  const xref = [
    `xref\n0 ${objects.length + 1}`,
    '0000000000 65535 f ',
    ...offsets.slice(1).map(offset => `${String(offset).padStart(10, '0')} 00000 n `),
  ].join('\n')
  chunks.push(
    Buffer.from(
      `${xref}\ntrailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`,
      'ascii',
    ),
  )

  return Buffer.concat(chunks)
}

function waitForPage(signal) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Scan cancelled.', 'AbortError'))
      return
    }

    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort)
      resolve()
    }, 60)
    const abort = () => {
      clearTimeout(timer)
      reject(new DOMException('Scan cancelled.', 'AbortError'))
    }
    signal.addEventListener(
      'abort',
      abort,
      { once: true },
    )
  })
}

export function createSimulatedDriver({ pageCount = 2 } = {}) {
  return {
    name: 'simulated',

    async listDevices() {
      return [{
        id: 'simulated-document-scanner',
        name: 'Simulated Document Scanner',
        online: true,
        capabilities: SIMULATED_SCANNER_CAPABILITIES,
      }]
    },

    async scan(options, signal) {
      for (let page = 0; page < pageCount; page += 1) {
        await waitForPage(signal)
      }

      const pdf = createSamplePdf(pageCount, options)
      return [{
        name: `simulated-scan-${Date.now()}.pdf`,
        mimeType: 'application/pdf',
        data: pdf,
      }]
    },

    async cancel() {},
  }
}

export { createSamplePdf }
import { SIMULATED_SCANNER_CAPABILITIES } from '../capabilities.js'

