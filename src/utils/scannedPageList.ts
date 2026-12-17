export function moveScannedPage<T>(
  pages: T[],
  index: number,
  offset: number,
): T[] {
  const target = index + offset
  if (target < 0 || target >= pages.length) return pages

  const updated = [...pages]
  ;[updated[index], updated[target]] = [updated[target], updated[index]]
  return updated
}

export function removeScannedPage<T extends { id: string }>(
  pages: T[],
  pageId: string,
): T[] {
  return pages.filter(page => page.id !== pageId)
}

export function rotateScannedPage(rotation: number): number {
  return (rotation + 90) % 360
}

export function getScannedPageLabel(
  pageIndex: number,
  pageCount: number,
): string {
  return `Page ${pageIndex + 1} of ${pageCount}`
}

export function getScannedDocumentSummary(pageCount: number): string {
  return `1 document - ${pageCount} ${pageCount === 1 ? 'page' : 'pages'}`
}
