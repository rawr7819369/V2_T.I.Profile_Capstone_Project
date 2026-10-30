export interface RoleRecord {
  id: string
  name: string
  description: string
  permissionCount: number
  accessLevel: string
  status: string
}

export interface AssignedUser {
  id: string
  initials: string
  name: string
  department: string
  status: string
  email: string
}

export interface PermissionDefinition {
  key: string
  label: string
  description: string
}
