export type LibraryViewMode = 'table' | 'grid' | 'list'

export type LibraryFileType = 'PDF' | 'DOCX' | 'PPTX' | 'XLSX' | 'PNG' | 'ZIP' | 'TXT'

export type LibraryOcrStatus = 'Ready' | 'Processing' | 'Needs Review'

export type LibraryRiskLevel = 'Low' | 'Medium' | 'High' | 'Critical'

export interface LibraryFile {
  id: string
  name: string
  owner: string
  department: string
  type: LibraryFileType
  tags: string[]
  previewLabel: string
  description: string
  size: string
  folder: string
  permission?: 'View' | 'Edit' | 'Comment' | 'Review'
  ocrStatus: LibraryOcrStatus
  ocrText: string
  sharedDate?: string
  lastOpened?: string
  lastModified?: string
  openedCount?: number
  starDate?: string
  flaggedDate?: string
  deletedDate?: string
  deletedBy?: string
  daysRemaining?: number
  riskLevel?: LibraryRiskLevel
  status?: 'Suspicious' | 'Unknown Source' | 'Duplicate' | 'Flagged' | 'Malware Detected'
  source?: string
  isStarred?: boolean
  isShared?: boolean
  versions?: string[]
  activity?: Array<{ time: string; action: string }>
  metadata?: Array<{ label: string; value: string }>
}

export interface FilterOption {
  key: string
  title: string
  values: string[]
}

export interface LibraryFilterState {
  department: string[]
  user: string[]
  tags: string[]
  ocrStatus: string[]
  fileType: string[]
  date: string[]
  favorites: boolean
}
