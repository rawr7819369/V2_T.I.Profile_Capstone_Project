
import {
  Bell,
  CheckCheck,
  ChevronRight,
  FilePlus2,
  Loader2,
  LogIn,
  LogOut,
  Menu,
  MoonStar,
  RotateCcw,
  SunMedium,
  UserCircle2,
  X,
} from 'lucide-react'

import {
  useEffect,
  useRef,
  useState,
} from 'react'

import {
  useLocation,
  useNavigate,
} from 'react-router-dom'

import logo from '../../assets/logos/logo.png'
import { useNotifications } from '../../context/NotificationContext'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../supabase/config'

interface TopbarProps {
  onMenuClick: () => void
  onNavigate: (path: string) => void
  isDark?: boolean
  onToggleTheme: () => void
}

type NotificationKind =
  | 'submitted'
  | 'staff_login'
  | 'staff_logout'
  | 'resubmitted'
  | 'other'

function getNotificationKind(
  type: string,
  title: string,
): NotificationKind {
  const normalizedType = type.trim().toLowerCase()
  const normalizedTitle = title.trim().toLowerCase()

  if (
    normalizedType === 'staff_logout' ||
    normalizedType === 'logout' ||
    normalizedTitle.includes('staff logged out') ||
    normalizedTitle.includes('staff logout')
  ) {
    return 'staff_logout'
  }

  if (
    normalizedType === 'staff_login' ||
    normalizedType === 'login' ||
    normalizedTitle.includes('staff login')
  ) {
    return 'staff_login'
  }

  if (
    normalizedType === 'resubmitted' ||
    normalizedType === 'document_resubmitted' ||
    normalizedTitle.includes('resubmitted')
  ) {
    return 'resubmitted'
  }

  if (
    normalizedType === 'submitted' ||
    normalizedType === 'document_submitted' ||
    normalizedTitle.includes('document submitted')
  ) {
    return 'submitted'
  }

  return 'other'
}

function formatNotificationTime(timestamp: Date): string {
  if (Number.isNaN(timestamp.getTime())) {
    return ''
  }

  const difference = Math.max(
    0,
    Date.now() - timestamp.getTime(),
  )

  const minutes = Math.floor(difference / 60000)

  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`

  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`

  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`

  return timestamp.toLocaleString()
}

export default function Topbar({
  onMenuClick,
  onNavigate,
  isDark = false,
  onToggleTheme,
}: TopbarProps) {
  const navigate = useNavigate()
  const { currentUser } = useAuth()
  const userId = currentUser?.id
  const [avatarPath, setAvatarPath] = useState<string | null>(null)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [avatarFailed, setAvatarFailed] = useState(false)
  const location = useLocation()

  const [showNotifications, setShowNotifications] =
    useState(false)

  const notificationRef = useRef<HTMLDivElement | null>(null)

  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    loading,
  } = useNotifications()

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target as Node)
      ) {
        setShowNotifications(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  // Keep the topbar photo in sync with the avatar selected in Admin Profile.
  useEffect(() => {
    if (!userId) {
      setAvatarPath(null)
      return
    }
    let active = true
    const loadAvatar = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('avatar_url')
        .eq('id', userId)
        .single()
      if (active && !error) setAvatarPath(data?.avatar_url ?? null)
    }
    void loadAvatar()
    const channel = supabase
      .channel(`admin-topbar-avatar-${userId}`)
      .on('postgres_changes', {
        event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${userId}`,
      }, () => { void loadAvatar() })
      .subscribe()
    return () => {
      active = false
      void supabase.removeChannel(channel)
    }
  }, [userId])

  useEffect(() => {
    let active = true
    setAvatarFailed(false)
    if (!avatarPath) {
      setAvatarUrl(null)
      return
    }
    if (/^https?:\/\//i.test(avatarPath)) {
      setAvatarUrl(avatarPath)
      return
    }
    void supabase.storage.from('avatars').createSignedUrl(avatarPath, 3600)
      .then(({ data, error }) => {
        if (active) setAvatarUrl(error ? null : data?.signedUrl ?? null)
      })
    return () => { active = false }
  }, [avatarPath])

  const getPageTitle = () => {
    switch (location.pathname) {
      case '/admin':
      case '/dashboard':
        return { main: 'Dashboard', sub: 'Overview' }

      case '/admin/profile':
      case '/profile':
        return { main: 'Dashboard', sub: 'Profile' }

      case '/admin/documents':
      case '/file-management':
        return {
          main: 'Dashboard',
          sub: 'Document Management',
        }

      case '/admin/pending-verification':
      case '/ocr-center':
        return {
          main: 'Dashboard',
          sub: 'OCR Document Review',
        }

      case '/admin/scanned':
        return { main: 'Documents', sub: 'Scanned Document' }

      case '/admin/search':
      case '/smart-search':
        return { main: 'Dashboard', sub: 'Smart Search' }

      case '/admin/users':
        return {
          main: 'Dashboard',
          sub: 'User Management',
        }

      case '/admin/department-settings':
        return {
          main: 'Dashboard',
          sub: 'Department Settings',
        }

      case '/admin/search-settings':
        return {
          main: 'Dashboard',
          sub: 'Search Settings',
        }

      case '/admin/audit':
        return { main: 'Dashboard', sub: 'Audit Log' }

      case '/admin/shared-with-me':
        return {
          main: 'Dashboard',
          sub: 'Shared With Me',
        }

      case '/admin/trash':
        return { main: 'Dashboard', sub: 'Trash' }

      case '/admin/storage':
        return { main: 'Dashboard', sub: 'Storage' }

      default:
        return { main: 'Dashboard', sub: 'Overview' }
    }
  }

  const { main, sub } = getPageTitle()

  const controlClass = `
    flex h-10 w-10 shrink-0 items-center justify-center
    rounded-full border shadow-sm transition
    focus:outline-none focus:ring-2 focus:ring-blue-500
    ${
      isDark
        ? 'border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700'
        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
    }
  `

  const handleNotificationClick = async (
  notificationId: string,
  documentId?: string,
  notificationType?: string,
) => {
  setShowNotifications(false)

  void markAsRead(notificationId)

  const type = (notificationType ?? '').trim().toLowerCase()

  // OCR correction notifications must open OCR Document Review.
  if (
    type === 'ocr_correction_pending' ||
    type === 'ocr_correction_approved' ||
    type === 'ocr_correction_rejected'
  ) {
    const params = new URLSearchParams()

    params.set('tab', 'correction-requests')

    if (documentId) {
      params.set('documentId', documentId)
    }

    navigate(`/admin/ocr?${params.toString()}`)

    return
  }

  // Preserve existing navigation for other document notifications.
  if (documentId) {
    navigate('/admin/documents')
  }
}

  return (
    <header
      className={`relative z-30 border-b px-3 py-3 sm:px-4 lg:px-6 ${
        isDark
          ? 'border-slate-700 bg-[linear-gradient(135deg,_#111827_0%,_#1f2937_45%,_#0f172a_100%)] text-slate-100'
          : 'border-slate-300/80 bg-[linear-gradient(135deg,_#fdf8ed_0%,_#f7efe2_45%,_#efe7d8_100%)] text-slate-900'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* LEFT SIDE */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            aria-label="Open sidebar"
            className={`${controlClass} lg:hidden`}
            onClick={onMenuClick}
          >
            <Menu className="h-5 w-5" />
          </button>

          <img
            src={logo}
            alt="T.I.Pro-File logo"
            className="h-9 w-9 rounded-2xl object-contain shadow-sm"
          />

          <div className="min-w-0">
            <p
              className={`text-xs uppercase tracking-[0.3em] ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              Administration
            </p>

            <div className="flex min-w-0 items-center gap-2 text-sm">
              <button
                type="button"
                className={`font-medium ${
                  isDark
                    ? 'text-slate-100 hover:text-white'
                    : 'text-slate-800 hover:text-slate-950'
                }`}
                onClick={() => onNavigate('/admin')}
              >
                {main}
              </button>

              <ChevronRight className="h-4 w-4 text-slate-500" />

              <span
                className={
                  isDark ? 'text-slate-200' : 'text-slate-700'
                }
              >
                {sub}
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT SIDE */}
        <div className="flex shrink-0 items-center gap-2">
          {/* NOTIFICATIONS */}
          <div ref={notificationRef} className="relative">
            <button
              type="button"
              className={`${controlClass} relative`}
              aria-label={`Notifications${
                unreadCount > 0
                  ? `, ${unreadCount} unread`
                  : ''
              }`}
              aria-expanded={showNotifications}
              onClick={() =>
                setShowNotifications((previous) => !previous)
              }
            >
              <Bell className="h-4 w-4" />

              {unreadCount > 0 && (
                <span
                  className="
                    absolute -right-1 -top-1 flex min-h-4 min-w-4
                    items-center justify-center rounded-full
                    bg-rose-500 px-1 text-[9px] font-bold
                    leading-none text-white ring-2 ring-white
                    dark:ring-slate-900
                  "
                >
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div
                className={`absolute right-0 top-12 z-[100] w-[min(380px,calc(100vw-24px))] overflow-hidden rounded-2xl border shadow-2xl ${
                  isDark
                    ? 'border-slate-700 bg-slate-900 text-slate-100'
                    : 'border-slate-200 bg-white text-slate-900'
                }`}
              >
                {/* NOTIFICATION HEADER */}
                <div
                  className={`flex items-center justify-between border-b px-4 py-3 ${
                    isDark
                      ? 'border-slate-800'
                      : 'border-slate-100'
                  }`}
                >
                  <div>
                    <h3 className="text-sm font-semibold">
                      Admin Notifications
                    </h3>

                    <p
                      className={`mt-0.5 text-xs ${
                        isDark
                          ? 'text-slate-400'
                          : 'text-slate-500'
                      }`}
                    >
                      {unreadCount > 0
                        ? `${unreadCount} unread notification${
                            unreadCount === 1 ? '' : 's'
                          }`
                        : 'You are all caught up'}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        title="Mark all as read"
                        aria-label="Mark all as read"
                        className={`rounded-lg p-2 ${
                          isDark
                            ? 'text-slate-400 hover:bg-slate-800 hover:text-white'
                            : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                        onClick={() => {
                          void markAllAsRead()
                        }}
                      >
                        <CheckCheck className="h-4 w-4" />
                      </button>
                    )}

                    <button
                      type="button"
                      title="Close notifications"
                      aria-label="Close notifications"
                      className={`rounded-lg p-2 ${
                        isDark
                          ? 'text-slate-400 hover:bg-slate-800 hover:text-white'
                          : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                      onClick={() => setShowNotifications(false)}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* NOTIFICATION CONTENT */}
                <div className="max-h-[420px] overflow-y-auto">
                  {loading ? (
                    <div className="flex items-center justify-center gap-2 px-4 py-10 text-sm text-slate-500">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading notifications...
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="px-4 py-10 text-center">
                      <Bell
                        className={`mx-auto h-6 w-6 ${
                          isDark
                            ? 'text-slate-500'
                            : 'text-slate-400'
                        }`}
                      />

                      <p className="mt-3 text-sm font-medium">
                        No notifications
                      </p>

                      <p
                        className={`mt-1 text-xs ${
                          isDark
                            ? 'text-slate-400'
                            : 'text-slate-500'
                        }`}
                      >
                        Staff activities will appear here.
                      </p>
                    </div>
                  ) : (
                    notifications.map((notification) => {
                      const kind = getNotificationKind(
                        notification.type,
                        notification.title,
                      )

                      const isLogout = kind === 'staff_logout'
                      const isLogin = kind === 'staff_login'
                      const isResubmitted = kind === 'resubmitted'

                      const itemBackground = isLogin
                        ? isDark
                          ? notification.read
                            ? 'hover:bg-emerald-950/30'
                            : 'bg-emerald-950/40 hover:bg-emerald-950/60'
                          : notification.read
                            ? 'hover:bg-emerald-50/60'
                            : 'bg-emerald-50 hover:bg-emerald-100/70'
                        : isLogout
                          ? isDark
                            ? notification.read
                              ? 'hover:bg-orange-950/30'
                              : 'bg-orange-950/40 hover:bg-orange-950/60'
                            : notification.read
                              ? 'hover:bg-orange-50/60'
                              : 'bg-orange-50 hover:bg-orange-100/70'
                        : isResubmitted
                          ? isDark
                            ? notification.read
                              ? 'hover:bg-yellow-950/30'
                              : 'bg-yellow-950/40 hover:bg-yellow-950/60'
                            : notification.read
                              ? 'hover:bg-yellow-50/60'
                              : 'bg-yellow-50 hover:bg-yellow-100/70'
                          : isDark
                            ? notification.read
                              ? 'hover:bg-slate-800/80'
                              : 'bg-blue-950/30 hover:bg-blue-950/50'
                            : notification.read
                              ? 'hover:bg-slate-50'
                              : 'bg-blue-50/70 hover:bg-blue-100/60'

                      const iconClass = isLogin
                        ? isDark
                          ? 'bg-emerald-900/50 text-emerald-400'
                          : 'bg-emerald-100 text-emerald-700'
                        : isLogout
                          ? isDark
                            ? 'bg-orange-900/50 text-orange-400'
                            : 'bg-orange-100 text-orange-700'
                        : isResubmitted
                          ? isDark
                            ? 'bg-yellow-900/50 text-yellow-400'
                            : 'bg-yellow-100 text-yellow-700'
                          : isDark
                            ? 'bg-blue-900/50 text-blue-400'
                            : 'bg-blue-100 text-blue-700'

                      const titleClass = isLogin
                        ? isDark
                          ? 'text-emerald-400'
                          : 'text-emerald-700'
                        : isLogout
                          ? isDark
                            ? 'text-orange-400'
                            : 'text-orange-700'
                        : isResubmitted
                          ? isDark
                            ? 'text-yellow-400'
                            : 'text-yellow-700'
                          : isDark
                            ? 'text-blue-400'
                            : 'text-blue-700'

                      const dotClass = isLogin
                        ? 'bg-emerald-500'
                        : isLogout
                          ? 'bg-orange-500'
                        : isResubmitted
                          ? 'bg-yellow-500'
                          : 'bg-blue-500'

                      return (
                        <button
                          key={notification.id}
                          type="button"
                          className={`flex w-full gap-3 border-b px-4 py-3 text-left transition last:border-b-0 ${
                            isDark
                              ? 'border-slate-800'
                              : 'border-slate-100'
                          } ${itemBackground}`}
                          onClick={() => {
                            void handleNotificationClick(
                              notification.id,
                              notification.documentId,
                              notification.type,
                            )
                          }}
                        >
                          {/* EVENT ICON */}
                          <span
                            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconClass}`}
                          >
                            {isLogin ? (
                              <LogIn className="h-5 w-5" />
                            ) : isLogout ? (
                              <LogOut className="h-5 w-5" />
                            ) : isResubmitted ? (
                              <RotateCcw className="h-5 w-5" />
                            ) : (
                              <FilePlus2 className="h-5 w-5" />
                            )}
                          </span>

                          {/* EVENT DETAILS */}
                          <span className="min-w-0 flex-1">
                            <span className="flex items-start justify-between gap-2">
                              <span
                                className={`text-sm font-semibold ${titleClass}`}
                              >
                                {notification.title}
                              </span>

                              {!notification.read && (
                                <span
                                  className={`flex shrink-0 items-center gap-1 text-[10px] font-semibold uppercase tracking-wide ${titleClass}`}
                                >
                                  <span
                                    className={`h-1.5 w-1.5 rounded-full ${dotClass}`}
                                  />
                                  New
                                </span>
                              )}
                            </span>

                            <span
                              className={`mt-1 block text-xs leading-5 ${
                                isDark
                                  ? 'text-slate-300'
                                  : 'text-slate-600'
                              }`}
                            >
                              {notification.message}
                            </span>

                            <span
                              className={`mt-1.5 block text-[10px] ${
                                isDark
                                  ? 'text-slate-500'
                                  : 'text-slate-400'
                              }`}
                            >
                              {formatNotificationTime(
                                notification.timestamp,
                              )}
                            </span>
                          </span>
                        </button>
                      )
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          {/* THEME TOGGLE */}
          <button
            type="button"
            className={controlClass}
            onClick={onToggleTheme}
            aria-label="Toggle theme"
            title={
              isDark
                ? 'Switch to light mode'
                : 'Switch to dark mode'
            }
          >
            {isDark ? (
              <SunMedium className="h-4 w-4" />
            ) : (
              <MoonStar className="h-4 w-4" />
            )}
          </button>

          {/* PROFILE */}
          <button
            type="button"
            aria-label="Open Profile"
            title="Profile"
            className={controlClass}
            onClick={() => navigate('/admin/profile')}
          >
            {avatarUrl && !avatarFailed ? (
              <img
                src={avatarUrl}
                alt=""
                className="h-9 w-9 rounded-full object-cover"
                onError={() => setAvatarFailed(true)}
              />
            ) : (
              <UserCircle2 className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>
    </header>
  )
}
