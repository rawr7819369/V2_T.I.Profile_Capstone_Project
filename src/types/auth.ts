import type { Timestamp } from 'firebase/firestore'

export type UserRole = 'super-admin' | 'admin' | 'staff'
export type UserStatus = 'active' | 'deactivated' | 'suspended' | 'locked' | 'pending'

export interface FirestoreUser {
  uid: string
  email: string
  role: UserRole
  fullName: string
  position: string
  department: string
  employeeId: string
  phone: string
  status: UserStatus
  createdBy: string
  createdAt: Timestamp | object
  updatedAt: Timestamp | object
  lastLoginAt?: Timestamp | object
  avatar?: string
  officeLocation?: string
  gender?: string
  birthdate?: string
  institution?: string
}

export interface AuthContextValue {
  currentUser: import('firebase/auth').User | null
  userProfile: FirestoreUser | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ user: import('firebase/auth').User; profile: FirestoreUser }>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

export interface CreateUserPayload {
  email: string
  password: string
  role: UserRole
  fullName: string
  position: string
  department: string
  employeeId?: string
  phone?: string
}
