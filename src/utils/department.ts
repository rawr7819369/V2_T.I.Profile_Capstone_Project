const DEPARTMENT_NAME_TO_CODE: Record<string, string> = {
  'College of Computer Studies': 'ccs',
  'College of Engineering': 'cea',
  'College of Business': 'cbe',
  'College of Arts and Sciences': 'cas',
  'College of Health Sciences': 'chs',
  'College of Education': 'coe',
  'HR Department': 'hr',
  'Finance Department': 'finance',
  'Library': 'library',
  'Admissions': 'admissions',
  'Registrar': 'registrar',
  'IT Administration': 'it-admin',
  'ITSO': 'itso',
  'Executive Office': 'executive-office',
  'Graduate School': 'graduate-school',
  'Guidance and Counseling Center': 'guidance-center',
  'CLINIC(MEDICAL/DENTAL)': 'clinic',
  'ALUMNI Office': 'alumni-office',
  'Math and Physics': 'math-physics',
}

export function normalizeDepartmentId(raw: string): string {
  const value = typeof raw === 'string' ? raw.trim() : ''
  if (!value) return 'general'

  const codeMatch = value.match(/^\s*([A-Za-z0-9]+)\s*\(([^)]+)\)\s*$/)
  if (codeMatch) {
    return codeMatch[1].trim().toLowerCase()
  }

  const normalized = value.toLowerCase().trim()
  const directMatch = Object.entries(DEPARTMENT_NAME_TO_CODE).find(
    ([name]) => name.toLowerCase().trim() === normalized,
  )
  if (directMatch) {
    return directMatch[1]
  }

  const compactInput = normalized.replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim()
  const fuzzyMatch = Object.entries(DEPARTMENT_NAME_TO_CODE).find(([name]) => {
    const compactName = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim()
    return compactName === compactInput
  })

  if (fuzzyMatch) {
    return fuzzyMatch[1]
  }

  return normalized || 'general'
}
