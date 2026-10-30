import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

type LoginRequest = {
  email?: unknown
  password?: unknown
}

type LockoutResult = {
  is_locked: boolean
  failed_attempts: number
  locked_until: string | null
}

type FailedLoginResult = {
  failed_attempts: number
  locked_until: string | null
}

type SuccessfulLoginResult = {
  login_allowed: boolean
  locked_until: string | null
}

function respond(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  })
}

function isActiveLockout(
  lockedUntil: string | null | undefined,
): boolean {
  if (!lockedUntil) return false

  const expiresAt = Date.parse(lockedUntil)

  return Number.isFinite(expiresAt) && expiresAt > Date.now()
}

function invalidCredentials(): Response {
  return respond(
    {
      success: false,
      error: 'Invalid email or password.',
    },
    401,
  )
}

function lockedResponse(): Response {
  return respond(
    {
      success: false,
      error:
        'Login is temporarily unavailable for this account. Please try again later.',
      code: 'ACCOUNT_LOCKED',
    },
    423,
  )
}

function serviceUnavailable(): Response {
  return respond(
    {
      success: false,
      error: 'Authentication service unavailable.',
    },
    503,
  )
}

Deno.serve(async (request: Request): Promise<Response> => {
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: corsHeaders,
    })
  }

  if (request.method !== 'POST') {
    return respond(
      {
        success: false,
        error: 'Method not allowed.',
      },
      405,
    )
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      console.error('[login-security] Missing server configuration')
      return serviceUnavailable()
    }

    let body: LoginRequest

    try {
      body = (await request.json()) as LoginRequest
    } catch {
      return respond(
        {
          success: false,
          error: 'Invalid request body.',
        },
        400,
      )
    }

    if (
      typeof body.email !== 'string' ||
      typeof body.password !== 'string'
    ) {
      return respond(
        {
          success: false,
          error: 'Email and password are required.',
        },
        400,
      )
    }

    const email = body.email.trim().toLowerCase()
    const password = body.password

    if (
      !email ||
      !password ||
      email.length > 254 ||
      password.length > 1024
    ) {
      return respond(
        {
          success: false,
          error: 'Invalid email or password.',
        },
        400,
      )
    }

    // Service-role client for protected database operations.
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    // Separate client for password verification.
    const authClient = createClient(supabaseUrl, anonKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    // Find the account without returning its existence to the caller.
    const { data: profile, error: profileError } = await admin
      .from('profiles')
      .select('id')
      .ilike('email', email)
      .maybeSingle()

    if (profileError) {
      console.error(
        '[login-security] Profile lookup failed:',
        profileError.message,
      )
      return serviceUnavailable()
    }

    const userId: string | null = profile?.id ?? null

    // STEP 1: Check whether the account is already locked.
    if (userId) {
      const { data: lockoutRows, error: lockoutError } =
        await admin.rpc('check_login_lockout', {
          p_user_id: userId,
        })

      if (lockoutError) {
        console.error(
          '[login-security] Lockout check failed:',
          lockoutError.message,
        )
        return serviceUnavailable()
      }

      const lockout = (
        lockoutRows as LockoutResult[] | null
      )?.[0]

      if (!lockout) {
        return serviceUnavailable()
      }

      if (
        lockout.is_locked ||
        isActiveLockout(lockout.locked_until)
      ) {
        return lockedResponse()
      }
    }

    // STEP 2: Verify credentials through Supabase Auth.
    const { data: authData, error: authError } =
      await authClient.auth.signInWithPassword({
        email,
        password,
      })

    if (authError) {
      const isInvalidCredentials =
        authError.code === 'invalid_credentials'

      if (!isInvalidCredentials) {
        console.error(
          '[login-security] Supabase Auth error:',
          authError.code ?? authError.status,
        )

        return respond(
          {
            success: false,
            error:
              'Authentication is temporarily unavailable. Please try again.',
          },
          authError.status === 429 ? 429 : 503,
        )
      }

      // STEP 3: Record rejected credentials.
      if (userId) {
        const { data: failedRows, error: failedError } =
          await admin.rpc('record_failed_login', {
            p_user_id: userId,
          })

        if (failedError) {
          console.error(
            '[login-security] Failed-attempt update failed:',
            failedError.message,
          )
          return serviceUnavailable()
        }

        const failed = (
          failedRows as FailedLoginResult[] | null
        )?.[0]

        if (!failed) {
          return serviceUnavailable()
        }

        if (isActiveLockout(failed.locked_until)) {
          return lockedResponse()
        }
      }

      return invalidCredentials()
    }

    if (!authData.user || !authData.session) {
      return serviceUnavailable()
    }

    // STEP 4: Atomically check lockout and reset failed attempts.
    // This replaces the old separate final check and reset calls.
    const { data: completionRows, error: completionError } =
      await admin.rpc('complete_successful_login', {
        p_user_id: authData.user.id,
      })

    if (completionError) {
      console.error(
        '[login-security] Login completion failed:',
        completionError.message,
      )
      return serviceUnavailable()
    }

    const completion = (
      completionRows as SuccessfulLoginResult[] | null
    )?.[0]

    if (!completion) {
      return serviceUnavailable()
    }

    if (
      !completion.login_allowed ||
      isActiveLockout(completion.locked_until)
    ) {
      return lockedResponse()
    }

    // STEP 5: Return session credentials to the frontend.
    // src/supabase/auth.ts installs them using setSession().
    return respond({
      success: true,
      user: {
        id: authData.user.id,
        email: authData.user.email,
      },
      session: {
        access_token: authData.session.access_token,
        refresh_token: authData.session.refresh_token,
      },
    })
  } catch (error) {
    console.error('[login-security] Unexpected error:', error)
    return serviceUnavailable()
  }
})