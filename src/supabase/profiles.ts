import { supabase } from './config'
import type { FirestoreUser, CreateUserPayload } from '../types/auth'

/**
 * Map a Supabase profiles row to the application's existing user shape.
 *
 * The FirestoreUser type name is kept temporarily for compatibility
 * with existing application modules.
 */
function mapProfile(row: Record<string, unknown>): FirestoreUser {
  return {
    uid: String(row.id ?? ''),
    email: String(row.email ?? ''),
    role: (row.role as FirestoreUser['role']) ?? 'staff',
    fullName: String(row.full_name ?? ''),
    position: String(row.position ?? ''),
    department: String(row.department ?? ''),
    employeeId: String(row.employee_id ?? ''),
    phone: String(row.phone ?? ''),
    status: (row.status as FirestoreUser['status']) ?? 'active',
    createdBy: String(row.created_by ?? ''),
    createdAt: row.created_at ? String(row.created_at) : null,
    updatedAt: row.updated_at ? String(row.updated_at) : null,
    lastLoginAt: row.last_login_at
      ? String(row.last_login_at)
      : null,
    avatar: row.avatar_url
      ? String(row.avatar_url)
      : undefined,
    officeLocation: row.office_location
      ? String(row.office_location)
      : undefined,
    gender: row.gender
      ? String(row.gender)
      : undefined,
    birthdate: row.birthdate
      ? String(row.birthdate)
      : undefined,
    institution: row.institution
      ? String(row.institution)
      : undefined,
  }
}

/**
 * Check whether an email already exists in the profiles table.
 */
export async function checkEmailExists(
  email: string
): Promise<boolean> {
  const normalizedEmail = email.trim().toLowerCase()

  const { data, error } = await supabase
    .from('profiles')
    .select('id')
    .eq('email', normalizedEmail)
    .maybeSingle()

  if (error) {
    throw error
  }

  return Boolean(data)
}

/**
 * Fetch a single user profile by Supabase Auth user ID.
 */
export async function getUser(
  uid: string
): Promise<FirestoreUser | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select(`
      id,
      email,
      role,
      full_name,
      position,
      department,
      employee_id,
      phone,
      status,
      created_by,
      created_at,
      updated_at,
      last_login_at,
      avatar_url,
      office_location,
      gender,
      birthdate,
      institution
    `)
    .eq('id', uid)
    .maybeSingle()

  if (error) {
    throw error
  }

  if (!data) {
    return null
  }

  return mapProfile(data)
}

/**
 * Fetch all application user profiles.
 */
export async function getAllUsers(): Promise<FirestoreUser[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select(`
      id,
      email,
      role,
      full_name,
      position,
      department,
      employee_id,
      phone,
      status,
      created_by,
      created_at,
      updated_at,
      last_login_at,
      avatar_url,
      office_location,
      gender,
      birthdate,
      institution
    `)
    .order('created_at', { ascending: false })

  if (error) {
    throw error
  }

  return (data ?? []).map(mapProfile)
}

/**
 * Fetch users filtered by role.
 */
export async function getUsersByRole(
  role: FirestoreUser['role']
): Promise<FirestoreUser[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select(`
      id,
      email,
      role,
      full_name,
      position,
      department,
      employee_id,
      phone,
      status,
      created_by,
      created_at,
      updated_at,
      last_login_at,
      avatar_url,
      office_location,
      gender,
      birthdate,
      institution
    `)
    .eq('role', role)
    .order('created_at', { ascending: false })

  if (error) {
    throw error
  }

  return (data ?? []).map(mapProfile)
}

/**
 * Fetch users whose roles are included in the supplied list.
 */
export async function getUsersByRoles(
  roles: FirestoreUser['role'][]
): Promise<FirestoreUser[]> {
  if (roles.length === 0) {
    return []
  }

  const { data, error } = await supabase
    .from('profiles')
    .select(`
      id,
      email,
      role,
      full_name,
      position,
      department,
      employee_id,
      phone,
      status,
      created_by,
      created_at,
      updated_at,
      last_login_at,
      avatar_url,
      office_location,
      gender,
      birthdate,
      institution
    `)
    .in('role', roles)
    .order('created_at', { ascending: false })

  if (error) {
    throw error
  }

  return (data ?? []).map(mapProfile)
}

/**
 * Create a new Supabase Auth account and corresponding profile.
 *
 * User creation is performed by the Supabase Edge Function.
 */
export async function createUser(
  payload: CreateUserPayload,
  _creatorUid: string
): Promise<FirestoreUser> {
  console.log('Calling create-user function with payload:', {
    email: payload.email,
    role: payload.role,
    fullName: payload.fullName,
  })

  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (!session) {
    throw new Error('You must be signed in to create users.')
  }

  console.log('User session found:', session.user.email)

  const result = await Promise.race([
    supabase.functions.invoke(
      'create-user',
      {
        body: {
          email: payload.email.trim().toLowerCase(),
          password: payload.password,
          role: payload.role,
          fullName: payload.fullName,
          position: payload.position ?? '',
          department: payload.department ?? '',
          employeeId: payload.employeeId ?? '',
          phone: payload.phone ?? '',
        },
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      }
    ),
    new Promise((_, reject) =>
      setTimeout(
        () =>
          reject(
            new Error(
              'Request timed out. The server took too long to respond.'
            )
          ),
        30000
      )
    ),
  ]) as { data: any; error: any }

  const { data, error } = result

  console.log('Edge Function response:', { data, error })

  if (error) {
    console.error('Edge Function error:', error)
    throw error
  }

  if (!data) {
    throw new Error('The server did not return a response.')
  }

  if (data.error) {
    console.error('Edge Function returned error:', data.error)
    throw new Error(String(data.error))
  }

  if (!data.profile) {
    throw new Error('User was created but no profile was returned.')
  }

  return mapProfile(data.profile)
}

/**
 * Update an existing user profile.
 */
export async function updateUser(
  uid: string,
  data: Partial<FirestoreUser>
): Promise<void> {
  const updateData: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  }

  if (data.email !== undefined) {
    updateData.email = data.email.trim().toLowerCase()
  }

  if (data.role !== undefined) {
    updateData.role = data.role
  }

  if (data.fullName !== undefined) {
    updateData.full_name = data.fullName
  }

  if (data.position !== undefined) {
    updateData.position = data.position
  }

  if (data.department !== undefined) {
    updateData.department = data.department
  }

  if (data.employeeId !== undefined) {
    updateData.employee_id = data.employeeId
  }

  if (data.phone !== undefined) {
    updateData.phone = data.phone
  }

  if (data.status !== undefined) {
    updateData.status = data.status
  }

  if (data.createdBy !== undefined) {
    updateData.created_by = data.createdBy
  }

  if (data.lastLoginAt !== undefined) {
    updateData.last_login_at = data.lastLoginAt
  }

  if (data.avatar !== undefined) {
    updateData.avatar_url = data.avatar
  }

  if (data.officeLocation !== undefined) {
    updateData.office_location = data.officeLocation
  }

  if (data.gender !== undefined) {
    updateData.gender = data.gender
  }

  if (data.birthdate !== undefined) {
    updateData.birthdate = data.birthdate
  }

  if (data.institution !== undefined) {
    updateData.institution = data.institution
  }

  const { error } = await supabase
    .from('profiles')
    .update(updateData)
    .eq('id', uid)

  if (error) {
    throw error
  }
}

/**
 * Write or replace a user profile.
 */
export async function setUser(
  uid: string,
  data: Omit<FirestoreUser, 'uid'>
): Promise<void> {
  const now = new Date().toISOString()

  const profileData = {
    id: uid,
    email: data.email,
    role: data.role,
    full_name: data.fullName,
    position: data.position ?? '',
    department: data.department ?? '',
    employee_id: data.employeeId ?? '',
    phone: data.phone ?? '',
    status: data.status ?? 'active',
    created_by: data.createdBy ?? '',
    created_at: data.createdAt ?? now,
    updated_at: data.updatedAt ?? now,
    last_login_at: data.lastLoginAt ?? null,
    avatar_url: data.avatar ?? null,
    office_location: data.officeLocation ?? null,
    gender: data.gender ?? null,
    birthdate: data.birthdate ?? null,
    institution: data.institution ?? null,
  }

  const { error } = await supabase
    .from('profiles')
    .upsert(profileData, {
      onConflict: 'id',
    })

  if (error) {
    throw error
  }
}