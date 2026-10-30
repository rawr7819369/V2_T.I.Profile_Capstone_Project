import type { User as SupabaseUser } from '@supabase/supabase-js'

export type UserRole = 'super-admin' | 'admin' | 'staff'

export type UserStatus =
  | 'active'
  | 'deactivated'
  | 'suspended'
  | 'locked'
  | 'pending'

/**
 * Application-level user profile.
 *
 * `uid` corresponds to the Supabase Auth user's `id`.
 * We keep the `uid` property so the existing application
 * components do not need to be rewritten during migration.
 */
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
  createdAt: string | null
  updatedAt: string | null
  lastLoginAt?: string | null
  avatar?: string
  officeLocation?: string
  gender?: string
  birthdate?: string
  institution?: string
}

export interface AuthContextValue {
  currentUser: SupabaseUser | null
  userProfile: FirestoreUser | null
  loading: boolean
  signIn: (
    email: string,
    password: string
  ) => Promise<{
    user: SupabaseUser
    profile: FirestoreUser
  }>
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
