export function escapeSearchTerm(value: string): string {
  return value.replace(/[\\,%_()]/g, '\\$&')
}
