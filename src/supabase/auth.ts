import type { User as SupabaseUser } from '@supabase/supabase-js'
import { supabase } from './config'

interface LoginSecurityResponse {
  success?: boolean
  error?: string
  code?: string
  session?: {
    access_token: string
    refresh_token: string
  }
}

function getLoginErrorMessage(
  response: LoginSecurityResponse,
  status: number,
): string {
  if (response.code === 'ACCOUNT_LOCKED' || status === 423) {
    return (
      response.error ||
      'Your account is temporarily locked. Please try again later.'
    )
  }

  if (status === 401) {
    return 'Invalid email or password.'
  }

  if (status === 429) {
    return 'Too many login requests. Please try again later.'
  }

  return (
    response.error ||
    'Authentication service is temporarily unavailable. Please try again.'
  )
}

/**
 * Sign in through the Login Security Edge Function.
 *
 * The Edge Function checks account lockouts, verifies credentials,
 * and records failed login attempts.
 */
export async function signIn(
  email: string,
  password: string,
): Promise<SupabaseUser> {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase configuration.')
  }

  let response: Response

  try {
    response = await fetch(
      `${supabaseUrl.replace(/\/$/, '')}/functions/v1/login-security`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: supabaseAnonKey,
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      },
    )
  } catch {
    throw new Error(
      'Unable to connect to the authentication service. Please check your connection.',
    )
  }

  let result: LoginSecurityResponse

  try {
    result = (await response.json()) as LoginSecurityResponse
  } catch {
    throw new Error('The authentication service returned an invalid response.')
  }

  if (!response.ok || !result.success) {
    throw new Error(getLoginErrorMessage(result, response.status))
  }

  if (
    !result.session?.access_token ||
    !result.session?.refresh_token
  ) {
    throw new Error(
      'Authentication succeeded but no valid session was returned.',
    )
  }

  const { data, error } = await supabase.auth.setSession({
    access_token: result.session.access_token,
    refresh_token: result.session.refresh_token,
  })

  if (error) {
    throw error
  }

  if (!data.user) {
    throw new Error(
      'Authentication succeeded but no user was returned.',
    )
  }

  return data.user
}

/**
 * Sign out the current Supabase user.
 */
export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut()

  if (error) {
    throw error
  }
}

/**
 * Get the currently authenticated Supabase user.
 */
export async function getCurrentUser(): Promise<SupabaseUser | null> {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error) {
    return null
  }

  return user
}