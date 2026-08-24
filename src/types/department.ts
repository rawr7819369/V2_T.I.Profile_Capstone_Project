export interface Department {
  id: string
  name: string
  code: string
  office: string
  administrator: string
  administratorEmail: string
  administratorPhone: string
  administratorAvatar: string
  staffCount: number
  files: number
  storageUsed: string
  status: 'Active' | 'Archived' | 'Pending' | 'Maintenance' | 'Inactive'
  departmentType: 'Academic' | 'Administrative' | 'Research' | 'Student Services'
  createdAt: string
  description: string
  storageQuota: string
  retentionPolicy: string
  maxUploadSize: string
  color: string
  workspace: string
  folderCount: number
  teamMembers: number
  ocrJobs: number
  archiveFiles: number
  sharedWorkspace: boolean
}

export interface DepartmentAdmin {
  id: string
  name: string
  email: string
  department: string
  phone: string
  role: 'Department Administrator' | 'Department Staff'
  avatar: string
  status: 'Active' | 'Pending' | 'Suspended' | 'Inactive'
  lastLogin: string
}

export interface DepartmentStaff {
  id: string
  name: string
  position: string
  department: string
  reportsTo: string
  email: string
  phone: string
  avatar: string
  status: 'Active' | 'Pending' | 'Inactive'
}
