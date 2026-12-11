import { deflateSync } from 'node:zlib'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url))
const outputDirectory = path.resolve(
  process.argv[2] ?? path.join(scriptDirectory, '..', 'public', 'ocr-benchmark'),
)
const pageCounts = [10, 50, 100, 150]
const scannedPageInterval = 5

const glyphs = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
  6: ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  ':': ['00000', '00100', '00100', '00000', '00100', '00100', '00000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '00110', '00110'],
}

function escapePdfText(value) {
  return value.replaceAll('\\', '\\\\').replaceAll('(', '\\(').replaceAll(')', '\\)')
}

function pageLines(pageNumber) {
  const paddedPage = String(pageNumber).padStart(4, '0')
  return [
    `CAPSTONE DOCUMENT PAGE ${paddedPage}`,
    `REFERENCE MEMO-${paddedPage}`,
    `DATE: 2025-01-${String((pageNumber % 28) + 1).padStart(2, '0')}`,
    'DEPARTMENT: INFORMATION TECHNOLOGY',
    'OCR PERFORMANCE TEST DOCUMENT',
  ]
}

function makeVectorContent(lines) {
  const commands = ['BT', '/F1 15 Tf', '50 740 Td']
  lines.forEach((line, index) => {
    if (index > 0) commands.push('0 -30 Td')
    commands.push(`(${escapePdfText(line)}) Tj`)
  })
  commands.push('ET')
  return Buffer.from(commands.join('\n'), 'ascii')
}

function setPixel(image, x, y, scale) {
  const width = 1020
  const height = 1320
  for (let dy = 0; dy < scale; dy += 1) {
    for (let dx = 0; dx < scale; dx += 1) {
      const px = x + dx
      const py = y + dy
      if (px >= 0 && px < width && py >= 0 && py < height) {
        const offset = (py * width + px) * 3
        image[offset] = 20
        image[offset + 1] = 20
        image[offset + 2] = 20
      }
    }
  }
}

function drawRasterText(image, text, startX, startY, scale = 4) {
  let x = startX
  for (const character of text) {
    if (character === ' ') {
      x += 6 * scale
      continue
    }
    const bitmap = glyphs[character] ?? glyphs['-']
    bitmap.forEach((row, rowIndex) => {
      for (let column = 0; column < row.length; column += 1) {
        if (row[column] === '1') {
          setPixel(image, x + column * scale, startY + rowIndex * scale, scale)
        }
      }
    })
    x += 6 * scale
  }
}

function makeRasterImage(lines) {
  const width = 1020
  const height = 1320
  const image = Buffer.alloc(width * height * 3, 255)
  lines.forEach((line, index) => {
    drawRasterText(image, line, 70, 120 + index * 75)
  })
  return deflateSync(image)
}

function wrapObject(id, body) {
  return Buffer.concat([
    Buffer.from(`${id} 0 obj\n`, 'ascii'),
    body,
    Buffer.from('\nendobj\n', 'ascii'),
  ])
}

function makeStream(dictionary, data) {
  return Buffer.concat([
    Buffer.from(`${dictionary}\nstream\n`, 'ascii'),
    data,
    Buffer.from('\nendstream', 'ascii'),
  ])
}

function buildPdf(pageCount) {
  const objects = new Map()
  const pageObjectIds = []
  let nextId = 4

  objects.set(1, Buffer.from('<< /Type /Catalog /Pages 2 0 R >>', 'ascii'))
  objects.set(3, Buffer.from('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>', 'ascii'))

  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
    const pageId = nextId++
    const contentId = nextId++
    const isScannedPage = pageNumber % scannedPageInterval === 0
    const imageId = isScannedPage ? nextId++ : undefined
    const lines = pageLines(pageNumber)

    pageObjectIds.push(pageId)

    if (imageId) {
      const imageData = makeRasterImage(lines)
      const imageContent = Buffer.from(
        'q\n612 0 0 792 0 0 cm\n/Im0 Do\nQ',
        'ascii',
      )
      objects.set(
        imageId,
        makeStream(
          `<< /Type /XObject /Subtype /Image /Width 1020 /Height 1320 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /Length ${imageData.length} >>`,
          imageData,
        ),
      )
      objects.set(
        contentId,
        makeStream(
          `<< /Length ${imageContent.length} >>`,
          imageContent,
        ),
      )
      objects.set(
        pageId,
        Buffer.from(
          `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /XObject << /Im0 ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`,
          'ascii',
        ),
      )
    } else {
      const content = makeVectorContent(lines)
      objects.set(contentId, makeStream(`<< /Length ${content.length} >>`, content))
      objects.set(
        pageId,
        Buffer.from(
          `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>`,
          'ascii',
        ),
      )
    }
  }

  objects.set(
    2,
    Buffer.from(
      `<< /Type /Pages /Kids [${pageObjectIds.map(id => `${id} 0 R`).join(' ')}] /Count ${pageCount} >>`,
      'ascii',
    ),
  )

  const maxId = Math.max(...objects.keys())
  const chunks = [Buffer.from('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n', 'binary')]
  const offsets = Array(maxId + 1).fill(0)
  let length = chunks[0].length

  for (let id = 1; id <= maxId; id += 1) {
    const wrapped = wrapObject(id, objects.get(id))
    offsets[id] = length
    chunks.push(wrapped)
    length += wrapped.length
  }

  const xrefOffset = length
  const xref = [
    `xref\n0 ${maxId + 1}\n`,
    '0000000000 65535 f \n',
    ...offsets.slice(1).map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`),
  ].join('')
  chunks.push(Buffer.from(xref, 'ascii'))
  chunks.push(
    Buffer.from(
      `trailer\n<< /Size ${maxId + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`,
      'ascii',
    ),
  )

  return Buffer.concat(chunks)
}

await mkdir(outputDirectory, { recursive: true })

for (const pageCount of pageCounts) {
  const filePath = path.join(outputDirectory, `ocr-benchmark-${pageCount}.pdf`)
  const pdf = buildPdf(pageCount)
  await writeFile(filePath, pdf)
  console.log(`${filePath} (${pageCount} pages, ${(pdf.length / 1024 / 1024).toFixed(2)} MiB)`)
}
