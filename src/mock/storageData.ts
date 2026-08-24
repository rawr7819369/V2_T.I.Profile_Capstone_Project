export interface StorageFileItem {
  id: number
  name: string
  type: 'PDF' | 'DOCX' | 'PNG' | 'XLSX' | 'JPG' | 'PPTX'
  sizeGB: number
  owner: string
  department?: string
  status?: 'Active' | 'Archived' | 'Pending'
  uploadedAt: string
  modifiedAt: string
}

export interface StorageSummary {
  usedGB: number
  capacityGB: number
  lastUpdated: string
}

export const storageFiles: StorageFileItem[] = [
  { id: 1, name: 'Department_Annual_Report.pdf', type: 'PDF', sizeGB: 2.4, owner: 'Registrar Office', department: 'Registrar', status: 'Active', uploadedAt: '2026-06-12', modifiedAt: '2026-06-28' },
  { id: 2, name: 'Academic_Program_Brief.docx', type: 'DOCX', sizeGB: 1.8, owner: 'Admissions', department: 'Admissions', status: 'Active', uploadedAt: '2026-06-08', modifiedAt: '2026-06-26' },
  { id: 3, name: 'Campus_Map_2026.png', type: 'PNG', sizeGB: 4.7, owner: 'Facilities', department: 'IT', status: 'Pending', uploadedAt: '2026-06-05', modifiedAt: '2026-06-24' },
  { id: 4, name: 'Budget_Approval_Sheet.xlsx', type: 'XLSX', sizeGB: 3.1, owner: 'Finance', department: 'Finance', status: 'Archived', uploadedAt: '2026-05-29', modifiedAt: '2026-06-22' },
  { id: 5, name: 'Meeting_Notes.jpg', type: 'JPG', sizeGB: 1.2, owner: 'Admin Office', department: 'Admin', status: 'Active', uploadedAt: '2026-05-18', modifiedAt: '2026-06-20' },
  { id: 6, name: 'Policy_Manual_v2.pptx', type: 'PPTX', sizeGB: 5.3, owner: 'HR', department: 'HR', status: 'Active', uploadedAt: '2026-05-10', modifiedAt: '2026-06-18' },
]

export const storageSummary: StorageSummary = {
  usedGB: 18.4,
  capacityGB: 50,
  lastUpdated: '2 hours ago',
}
