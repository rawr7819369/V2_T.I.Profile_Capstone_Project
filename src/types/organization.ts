export interface AcademicYearHistoryEntry {
  year: string
  semester: 'First Semester' | 'Second Semester' | 'Summer'
  status: 'Active' | 'Upcoming' | 'Closed'
}

export interface AcademicYearData {
  currentYear: string
  semester: 'First Semester' | 'Second Semester' | 'Summer'
  status: 'Active' | 'Upcoming' | 'Closed'
  history: AcademicYearHistoryEntry[]
}

export interface BrandingData {
  primaryColor: string
  secondaryColor: string
  accentColor: string
  sidebarStyle: 'Compact' | 'Expanded' | 'Glassy'
  theme: 'Light Theme' | 'Dark Theme'
  roundedCorners: 'Soft' | 'Rounded' | 'Sharp'
  typography: 'Inter' | 'Geist' | 'Inter + Geist'
  logoUrl?: string
  loginBackgroundUrl?: string
  landingBannerUrl?: string
}

export interface DocumentNumberingData {
  prefix: string
  padding: number
  startingNumber: number
  yearFormat: 'YYYY' | 'YY'
}

export interface RetentionPolicyData {
  defaultRetentionPeriod: string
  archiveAfter: string
  deletionRule:
    | 'Auto-delete after retention period'
    | 'Archive and review manually'
    | 'Keep indefinitely with legal hold'
  complianceMode: 'Standard' | 'Restricted' | 'Audit-first'
}

export interface InstitutionProfileData {
  name: string
  acronym: string
  campus: string
  address: string
  email: string
  contactNumber: string
  website: string
  vision: string
  mission: string
  description: string
  logoUrl?: string
  bannerUrl?: string
  faviconUrl?: string
}
