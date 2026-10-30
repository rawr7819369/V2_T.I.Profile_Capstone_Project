
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import type { User as SupabaseUser } from '@supabase/supabase-js'

import { supabase } from '../supabase/config'
import {
  signIn as supabaseSignIn,
  signOut as supabaseSignOut,
} from '../supabase/auth'

import type {
  AuthContextValue,
  FirestoreUser,
  UserRole,
  UserStatus,
} from '../types/auth'

const AuthContext = createContext<AuthContextValue | null>(null)

const DEFAULT_IDLE_TIMEOUT_MINUTES = 30
const ACTIVITY_WRITE_THROTTLE_MS = 2000
const IDLE_CHECK_INTERVAL_MS = 5000

const DEACTIVATED_MESSAGE =
  'Your account has been deactivated. Please contact your administrator.'

const MISSING_PROFILE_MESSAGE =
  'Your account exists in Supabase Auth, but no user profile was found. Please contact an administrator.'

function activityKey(userId: string): string {
  return `tiprofile:last-activity:${userId}`
}

function readActivityTimestamp(key: string): number | null {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return null

    const value = Number(raw)

    return Number.isFinite(value) && value > 0
      ? value
      : null
  } catch {
    return null
  }
}

function writeActivityTimestamp(
  key: string,
  value: number
): void {
  try {
    window.localStorage.setItem(key, String(value))
  } catch {
    // The current tab can still track activity.
  }
}

function mapProfile(
  row: Record<string, unknown>
): FirestoreUser {
  return {
    uid: String(row.id ?? ''),
    email: String(row.email ?? ''),
    role: (row.role as UserRole) ?? 'staff',
    fullName: String(row.full_name ?? ''),
    position: String(row.position ?? ''),
    department: String(row.department ?? ''),
    employeeId: String(row.employee_id ?? ''),
    phone: String(row.phone ?? ''),
    status: (row.status as UserStatus) ?? 'active',
    createdBy: String(row.created_by ?? ''),
    createdAt: row.created_at
      ? String(row.created_at)
      : null,
    updatedAt: row.updated_at
      ? String(row.updated_at)
      : null,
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

async function getProfile(
  userId: string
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
    .eq('id', userId)
    .maybeSingle()

  if (error) throw error

  return data ? mapProfile(data) : null
}

async function updateLastLogin(
  userId: string
): Promise<void> {
  const now = new Date().toISOString()

  const { error } = await supabase
    .from('profiles')
    .update({
      last_login_at: now,
      updated_at: now,
    })
    .eq('id', userId)

  if (error) throw error
}

function normalizeDepartment(
  department: string
): string {
  return department.split('(')[0].trim().toLowerCase()
}

function getClientDetails(): {
  device: string
  browser: string
} {
  const agent = navigator.userAgent

  const device = /Android/i.test(agent)
    ? 'Android'
    : /iPhone|iPad|iPod/i.test(agent)
      ? 'iOS'
      : /Windows/i.test(agent)
        ? 'Windows'
        : /Macintosh|Mac OS X/i.test(agent)
          ? 'macOS'
          : /Linux/i.test(agent)
            ? 'Linux'
            : 'Unknown device'

  const browser = /Edg\//i.test(agent)
    ? 'Edge'
    : /Firefox\//i.test(agent)
      ? 'Firefox'
      : /Chrome\//i.test(agent)
        ? 'Chrome'
        : /Safari\//i.test(agent)
          ? 'Safari'
          : 'Unknown browser'

  return { device, browser }
}

async function recordSessionEvent(
  userId: string,
  eventType: 'login' | 'logout'
): Promise<void> {
  const { device, browser } = getClientDetails()

  const { error } = await supabase
    .from('login_history')
    .insert({
      user_id: userId,
      event_type: eventType,
      timestamp: new Date().toISOString(),
      device,
      browser,
      ip: null,
      status: 'Success',
    })

  if (error) {
    console.error(
      `[Auth] Could not record ${eventType}:`,
      error
    )
  }
}

async function notifyStaffSessionEvent(
  profile: FirestoreUser,
  eventType: 'login' | 'logout'
): Promise<void> {
  if (profile.role !== 'staff') return

  const staffDepartment = normalizeDepartment(
    profile.department || ''
  )

  if (!staffDepartment) return

  const { data: admins, error: adminError } =
    await supabase
      .from('profiles')
      .select('id, department')
      .eq('role', 'admin')
      .eq('status', 'active')

  if (adminError) {
    console.error(
      '[Auth] Could not find department admins:',
      adminError
    )
    return
  }

  const matchingAdmins = (admins ?? []).filter(
    admin =>
      normalizeDepartment(admin.department || '') ===
      staffDepartment
  )

  if (!matchingAdmins.length) return

  const timestamp = new Date()

  const formattedTime = timestamp.toLocaleString(
    'en-PH',
    {
      timeZone: 'Asia/Manila',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }
  )

  const staffName =
    profile.fullName?.trim() || profile.email

  const isLogout = eventType === 'logout'

  const { error } = await supabase
    .from('notifications')
    .insert(
      matchingAdmins.map(admin => ({
        user_id: admin.id,
        type: isLogout
          ? 'staff_logout'
          : 'staff_login',
        title: isLogout
          ? 'Staff Logged Out'
          : 'Staff Login Successful',
        message: `${staffName} ${
          isLogout
            ? 'logged out of'
            : 'successfully logged in to'
        } T.I.Pro-File on ${formattedTime} (Philippine Time).`,
        read: false,
        created_at: timestamp.toISOString(),
      }))
    )

  if (error) {
    console.error(
      `[Auth] Could not send staff ${eventType} notifications:`,
      error
    )
  }
}

export function AuthProvider({
  children,
}: {
  children: ReactNode
}) {
  const [currentUser, setCurrentUser] =
    useState<SupabaseUser | null>(null)

  const [userProfile, setUserProfile] =
    useState<FirestoreUser | null>(null)

  const [loading, setLoading] = useState(true)

  const timeoutLogoutRef = useRef(false)
  const explicitLoginRef = useRef(false)

  // Prevent older async profile requests from
  // overwriting a newer authentication state.
  const authVersionRef = useRef(0)

  const currentUserRef = useRef<SupabaseUser | null>(
    null
  )

  const userProfileRef = useRef<FirestoreUser | null>(
    null
  )

  const setAuthState = (
    user: SupabaseUser | null,
    profile: FirestoreUser | null
  ) => {
    currentUserRef.current = user
    userProfileRef.current = profile

    setCurrentUser(user)
    setUserProfile(profile)
  }

  const clearAuthState = () => {
    setAuthState(null, null)
  }

  // A deactivated account must not retain an
  // application session.
  const rejectDeactivatedSession = async () => {
    authVersionRef.current += 1
    clearAuthState()

    try {
      await supabaseSignOut()
    } catch (error) {
      console.error(
        '[Auth] Could not sign out deactivated account:',
        error
      )
    }
  }

  const loadProfile = async (
    user: SupabaseUser
  ): Promise<FirestoreUser | null> => {
    const profile = await getProfile(user.id)

    if (!profile) {
      return null
    }

    if (profile.status === 'deactivated') {
      throw new Error(DEACTIVATED_MESSAGE)
    }

    return profile
  }

  // Session restoration and auth state changes.
  useEffect(() => {
    let mounted = true

    const restoreSession = async () => {
      const version = ++authVersionRef.current

      try {
        const {
          data: { user },
          error,
        } = await supabase.auth.getUser()

        if (!mounted || version !== authVersionRef.current) {
          return
        }

        if (explicitLoginRef.current) return

        if (error || !user) {
          clearAuthState()
          return
        }

        const profile = await loadProfile(user)

        if (!mounted || version !== authVersionRef.current) {
          return
        }

        if (!profile) {
          console.error(
            '[Auth] Authenticated user has no profile:',
            user.id
          )
          clearAuthState()
          return
        }

        setAuthState(user, profile)
      } catch (error) {
        if (!mounted || version !== authVersionRef.current) {
          return
        }

        console.error(
          '[Auth] Session restoration failed:',
          error
        )

        if (
          error instanceof Error &&
          error.message === DEACTIVATED_MESSAGE
        ) {
          await rejectDeactivatedSession()
        } else {
          clearAuthState()
        }
      } finally {
        if (mounted) setLoading(false)
      }
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!mounted) return

        // An explicit login owns its own profile validation.
        // Do not sign out from inside this callback while
        // setSession() is still notifying subscribers.
        if (explicitLoginRef.current) {
          if (
            event === 'SIGNED_IN' &&
            session?.user
          ) {
            writeActivityTimestamp(
              activityKey(session.user.id),
              Date.now()
            )
            timeoutLogoutRef.current = false
          }

          return
        }

        const version = ++authVersionRef.current

        if (event === 'SIGNED_OUT' || !session?.user) {
          clearAuthState()
          setLoading(false)
          return
        }

        const user = session.user

        // Defer database work until after Supabase
        // finishes processing the auth event.
        queueMicrotask(() => {
          void (async () => {
            try {
              if (
                !mounted ||
                version !== authVersionRef.current ||
                explicitLoginRef.current
              ) {
                return
              }

              const profile = await loadProfile(user)

              if (
                !mounted ||
                version !== authVersionRef.current ||
                explicitLoginRef.current
              ) {
                return
              }

              if (!profile) {
                clearAuthState()
                return
              }

              setAuthState(user, profile)
            } catch (error) {
              if (
                !mounted ||
                version !== authVersionRef.current ||
                explicitLoginRef.current
              ) {
                return
              }

              console.error(
                '[Auth] Profile validation failed:',
                error
              )

              if (
                error instanceof Error &&
                error.message === DEACTIVATED_MESSAGE
              ) {
                await rejectDeactivatedSession()
              } else {
                clearAuthState()
              }
            } finally {
              if (mounted) setLoading(false)
            }
          })()
        })
      }
    )

    void restoreSession()

    return () => {
      mounted = false
      authVersionRef.current += 1
      subscription.unsubscribe()
    }
    // Initialization runs once per provider mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Periodically check for account deactivation.
  useEffect(() => {
    if (!currentUser || !userProfile) return

    let disposed = false

    const checkStatus = async () => {
      if (explicitLoginRef.current) return

      try {
        const profile = await getProfile(currentUser.id)

        if (disposed || !profile) return

        if (profile.status === 'deactivated') {
          await rejectDeactivatedSession()

          if (!disposed) {
            window.location.replace(
              '/login?reason=deactivated'
            )
          }
        }
      } catch (error) {
        console.error(
          '[Auth] Error checking account status:',
          error
        )
      }
    }

    const interval = window.setInterval(
      () => void checkStatus(),
      30000
    )

    return () => {
      disposed = true
      window.clearInterval(interval)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id, userProfile?.uid])

  const signIn = async (
    email: string,
    password: string
  ): Promise<{
    user: SupabaseUser
    profile: FirestoreUser
  }> => {
    explicitLoginRef.current = true
    authVersionRef.current += 1
    setLoading(true)

    try {
      const user = await supabaseSignIn(email, password)

      // A successful explicit login starts a fresh
      // inactivity window.
      writeActivityTimestamp(
        activityKey(user.id),
        Date.now()
      )

      timeoutLogoutRef.current = false

      // Validate before exposing the user to
      // protected application routes.
      let profile: FirestoreUser | null

      try {
        profile = await getProfile(user.id)
      } catch (error) {
        await rejectDeactivatedSession()
        throw error
      }

      if (!profile) {
        await rejectDeactivatedSession()
        throw new Error(MISSING_PROFILE_MESSAGE)
      }

      if (profile.status === 'deactivated') {
        await rejectDeactivatedSession()
        throw new Error(DEACTIVATED_MESSAGE)
      }

      try {
        await updateLastLogin(user.id)
      } catch (error) {
        console.error(
          '[Auth] Error updating last login:',
          error
        )
      }

      // Use the validated profile. A failed secondary
      // lookup must not turn a valid login into a
      // misleading missing-profile error.
      try {
        const updated = await getProfile(user.id)

        if (updated) {
          if (updated.status === 'deactivated') {
            await rejectDeactivatedSession()
            throw new Error(DEACTIVATED_MESSAGE)
          }

          profile = updated
        }
      } catch (error) {
        if (
          error instanceof Error &&
          error.message === DEACTIVATED_MESSAGE
        ) {
          throw error
        }

        console.error(
          '[Auth] Could not refresh login profile:',
          error
        )
      }

      // Check again before publishing the session.
      if (profile.status === 'deactivated') {
        await rejectDeactivatedSession()
        throw new Error(DEACTIVATED_MESSAGE)
      }

      writeActivityTimestamp(
        activityKey(user.id),
        Date.now()
      )

      timeoutLogoutRef.current = false
      setAuthState(user, profile)

      try {
        await recordSessionEvent(user.id, 'login')
      } catch (error) {
        console.error(
          '[Auth] Login history error:',
          error
        )
      }

      try {
        await notifyStaffSessionEvent(profile, 'login')
      } catch (error) {
        console.error(
          '[Auth] Staff login notification error:',
          error
        )
      }

      return { user, profile }
    } finally {
      explicitLoginRef.current = false
      setLoading(false)
    }
  }

  const signOut = async () => {
    authVersionRef.current += 1

    const {
      data: { session },
    } = await supabase.auth.getSession()

    const signingOutUser =
      currentUserRef.current ??
      session?.user ??
      null

    if (signingOutUser) {
      let profile = userProfileRef.current

      if (
        !profile ||
        profile.uid !== signingOutUser.id
      ) {
        try {
          profile = await getProfile(
            signingOutUser.id
          )
        } catch (error) {
          console.error(
            '[Auth] Could not load profile before logout:',
            error
          )
        }
      }

      try {
        await recordSessionEvent(
          signingOutUser.id,
          'logout'
        )
      } catch (error) {
        console.error(
          '[Auth] Logout history error:',
          error
        )
      }

      if (profile?.role === 'staff') {
        try {
          await notifyStaffSessionEvent(
            profile,
            'logout'
          )
        } catch (error) {
          console.error(
            '[Auth] Staff logout notification error:',
            error
          )
        }
      }
    }

    await supabaseSignOut()
    clearAuthState()
  }

  // Application-level inactivity timeout.
  // This is not server-side token revocation.
  useEffect(() => {
    if (!currentUser || !userProfile) return

    const userId = currentUser.id
    const key = activityKey(userId)

    let disposed = false
    let timeoutMinutes = DEFAULT_IDLE_TIMEOUT_MINUTES

    let lastLocalActivity =
      readActivityTimestamp(key) ?? Date.now()

    let lastWrite = 0

    if (readActivityTimestamp(key) === null) {
      writeActivityTimestamp(
        key,
        lastLocalActivity
      )
    }

    const checkInactivity = async () => {
      if (
        disposed ||
        timeoutLogoutRef.current ||
        explicitLoginRef.current
      ) {
        return
      }

      const last = Math.max(
        lastLocalActivity,
        readActivityTimestamp(key) ?? 0
      )

      if (
        Date.now() - last <
        timeoutMinutes * 60_000
      ) {
        return
      }

      timeoutLogoutRef.current = true

      try {
        await signOut()

        if (!disposed) {
          window.location.replace(
            '/login?reason=timeout'
          )
        }
      } catch (error) {
        console.error(
          '[Auth] Automatic logout failed:',
          error
        )

        clearAuthState()

        if (!disposed) {
          window.location.replace(
            '/login?reason=timeout'
          )
        }
      }
    }

    const loadTimeoutPolicy = async () => {
      const { data, error } = await supabase
        .from('system_settings')
        .select('security_settings')
        .eq('id', 'default')
        .maybeSingle()

      if (disposed) return

      if (error) {
        console.error(
          '[Auth] Could not load inactivity policy:',
          error
        )
        return
      }

      const settings = data?.security_settings

      if (
        settings &&
        typeof settings === 'object' &&
        !Array.isArray(settings)
      ) {
        const configured = Number(
          (
            settings as Record<string, unknown>
          ).sessionTimeoutMinutes
        )

        if (
          Number.isFinite(configured) &&
          configured >= 1 &&
          configured <= 1440
        ) {
          timeoutMinutes = configured
        }
      }

      void checkInactivity()
    }

    const markActivity = () => {
      if (
        disposed ||
        timeoutLogoutRef.current
      ) {
        return
      }

      const now = Date.now()

      const last = Math.max(
        lastLocalActivity,
        readActivityTimestamp(key) ?? 0
      )

      if (
        now - last >=
        timeoutMinutes * 60_000
      ) {
        void checkInactivity()
        return
      }

      lastLocalActivity = now

      if (
        now - lastWrite >=
        ACTIVITY_WRITE_THROTTLE_MS
      ) {
        writeActivityTimestamp(key, now)
        lastWrite = now
      }
    }

    const onVisibilityChange = () => {
      if (!document.hidden) {
        void checkInactivity()
      }
    }

    const onStorage = (
      event: StorageEvent
    ) => {
      if (event.key !== key) return

      const timestamp = Number(event.newValue)

      if (
        Number.isFinite(timestamp) &&
        timestamp > lastLocalActivity
      ) {
        lastLocalActivity = timestamp
      }
    }

    const activityEvents = [
      'pointerdown',
      'keydown',
      'touchstart',
      'wheel',
      'scroll',
    ] as const

    for (const event of activityEvents) {
      window.addEventListener(
        event,
        markActivity,
        { passive: true }
      )
    }

    window.addEventListener(
      'storage',
      onStorage
    )

    document.addEventListener(
      'visibilitychange',
      onVisibilityChange
    )

    const checkTimer = window.setInterval(
      () => void checkInactivity(),
      IDLE_CHECK_INTERVAL_MS
    )

    const policyTimer = window.setInterval(
      () => void loadTimeoutPolicy(),
      60_000
    )

    void loadTimeoutPolicy()
    void checkInactivity()

    return () => {
      disposed = true

      window.clearInterval(checkTimer)
      window.clearInterval(policyTimer)

      for (const event of activityEvents) {
        window.removeEventListener(
          event,
          markActivity
        )
      }

      window.removeEventListener(
        'storage',
        onStorage
      )

      document.removeEventListener(
        'visibilitychange',
        onVisibilityChange
      )
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id, userProfile?.uid])

  const refreshProfile = async () => {
    const user = currentUserRef.current

    if (!user) return

    const profile = await loadProfile(user)

    if (!profile) {
      clearAuthState()
      return
    }

    setAuthState(user, profile)
  }

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        userProfile,
        loading,
        signIn,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext)

  if (!ctx) {
    throw new Error(
      'useAuthContext must be used inside <AuthProvider>'
    )
  }

  return ctx
}

export function useAuth(): AuthContextValue {
  return useAuthContext()
}
