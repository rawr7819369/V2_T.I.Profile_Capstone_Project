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

  const normalized = value.toLowerCase().trim()
  const departmentMatch = value.match(/^\s*(.*?)\s*\(([^)]+)\)\s*$/)
  const candidates = departmentMatch
    ? [departmentMatch[1], departmentMatch[2]]
    : [value]

  for (const candidate of candidates) {
    const candidateNormalized = candidate.toLowerCase().trim()
    const codeMatch = Object.values(DEPARTMENT_NAME_TO_CODE).find(
      code => code.toLowerCase() === candidateNormalized,
    )
    if (codeMatch) return codeMatch

    const nameMatch = Object.entries(DEPARTMENT_NAME_TO_CODE).find(
      ([name]) => name.toLowerCase().trim() === candidateNormalized,
    )
    if (nameMatch) return nameMatch[1]
  }

  const compactInput = normalized.replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim()
  const fuzzyMatch = Object.entries(DEPARTMENT_NAME_TO_CODE).find(([name]) => {
    const compactName = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim()
    return compactName === compactInput
  })

  if (fuzzyMatch) {
    return fuzzyMatch[1]
  }

  return (
    (departmentMatch?.[1] || normalized).toLowerCase().trim() ||
    'general'
  )
}
