
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  ChevronRight,
  FileText,
  Loader2,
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
import { useAuth } from '../../hooks/useAuth'

interface TopbarProps {
  onMenuClick: () => void
  onNavigate: (path: string) => void
  isDark?: boolean
  onToggleTheme: () => void
}

type NotificationColor = 'green' | 'red' | 'blue'

function getNotificationColor(type: string): NotificationColor {
  const normalized = type.trim().toLowerCase()

  if (
    normalized === 'approved' ||
    normalized === 'verified'
  ) {
    return 'green'
  }

  if (
    normalized === 'rejected' ||
    normalized === 'returned' ||
    normalized === 'returned_for_correction'
  ) {
    return 'red'
  }

  return 'blue'
}

export default function Topbar({
  onMenuClick,
  onNavigate,
  isDark = false,
  onToggleTheme,
}: TopbarProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const { userProfile } = useAuth()

  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    loading,
  } = useNotifications()

  const [showNotifications, setShowNotifications] =
    useState(false)

  const notificationRef = useRef<HTMLDivElement | null>(null)

  const profileName =
    userProfile?.fullName?.trim() || 'Staff User'

  const profileInitials = profileName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')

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

  const getPageTitle = () => {
    const titles: Record<string, string> = {
      '/staff': 'Dashboard',
      '/staff/dashboard': 'Dashboard',
      '/staff/upload': 'Upload Document',
      '/staff/scan': 'Scan Hardcopy Document',
      '/staff/ocr-review': 'OCR Review',
      '/staff/search': 'Search Documents',
      '/staff/submitted': 'Submitted Documents',
      '/staff/upload-history': 'Upload History',
      '/staff/filtered': 'Filtered Documents',
      '/staff/documents': 'Document Management',
      '/staff/audit-log': 'Audit Log',
      '/staff/profile': 'Profile',
      '/staff/storage': 'Storage',
    }

    return titles[location.pathname] || 'Dashboard'
  }

  const handleNotificationClick = async (
    notificationId: string,
    documentId?: string,
  ) => {
    await markAsRead(notificationId)
    setShowNotifications(false)

    if (documentId) {
      navigate(
        `/staff/submitted?documentId=${encodeURIComponent(documentId)}`,
      )
    } else {
      navigate('/staff/submitted')
    }
  }

  const formatNotificationTime = (timestamp: Date) => {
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

    return timestamp.toLocaleDateString()
  }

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

  return (
    <header
      className={`
        relative z-30 border-b px-3 py-3 sm:px-4 lg:px-6
        ${
          isDark
            ? 'border-slate-800 bg-[#020618] text-slate-100'
            : 'border-slate-200 bg-white text-slate-900'
        }
      `}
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
            className="h-9 w-9 shrink-0 rounded-xl object-contain"
          />

          <div className="min-w-0">
            <p
              className={`text-xs uppercase tracking-[0.2em] ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              Staff Portal
            </p>

            <div className="flex min-w-0 items-center gap-1.5 text-sm">
              <button
                type="button"
                className={`truncate font-semibold ${
                  isDark
                    ? 'text-slate-100 hover:text-blue-300'
                    : 'text-slate-800 hover:text-blue-600'
                }`}
                onClick={() => onNavigate('/staff')}
              >
                Staff Workspace
              </button>

              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />

              <span
                className={`truncate ${
                  isDark ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {getPageTitle()}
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
                unreadCount > 0 ? `, ${unreadCount} unread` : ''
              }`}
              aria-expanded={showNotifications}
              onClick={() =>
                setShowNotifications((current) => !current)
              }
            >
              <Bell className="h-4 w-4" />

              {unreadCount > 0 && (
                <span
                  className="
                    absolute -right-1 -top-1 flex min-h-4 min-w-4
                    items-center justify-center rounded-full bg-blue-600
                    px-1 text-[9px] font-bold leading-none text-white
                    ring-2 ring-white dark:ring-[#020618]
                  "
                >
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div
                className={`
                  absolute right-0 top-12 z-[100]
                  w-[min(380px,calc(100vw-24px))]
                  overflow-hidden rounded-2xl border shadow-2xl
                  ${
                    isDark
                      ? 'border-slate-700 bg-slate-900 text-slate-100'
                      : 'border-slate-200 bg-white text-slate-900'
                  }
                `}
              >
                {/* PANEL HEADER */}
                <div
                  className={`flex items-center justify-between border-b px-4 py-3 ${
                    isDark
                      ? 'border-slate-800'
                      : 'border-slate-100'
                  }`}
                >
                  <div>
                    <h3 className="text-sm font-semibold">
                      Notifications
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
                        aria-label="Mark all notifications as read"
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

                {/* PANEL CONTENT */}
                <div className="max-h-[420px] overflow-y-auto">
                  {loading ? (
                    <div className="flex items-center justify-center gap-2 px-4 py-10 text-sm text-slate-500">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading notifications...
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="px-4 py-10 text-center">
                      <div
                        className={`mx-auto flex h-10 w-10 items-center justify-center rounded-full ${
                          isDark
                            ? 'bg-slate-800 text-slate-400'
                            : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        <Bell className="h-5 w-5" />
                      </div>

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
                        Document updates will appear here.
                      </p>
                    </div>
                  ) : (
                    notifications.map((notification) => {
                      const color = getNotificationColor(
                        notification.type,
                      )

                      const isGreen = color === 'green'
                      const isRed = color === 'red'

                      const itemBackground = isGreen
                        ? isDark
                          ? notification.read
                            ? 'hover:bg-emerald-950/30'
                            : 'bg-emerald-950/40 hover:bg-emerald-950/60'
                          : notification.read
                            ? 'hover:bg-emerald-50/60'
                            : 'bg-emerald-50 hover:bg-emerald-100/70'
                        : isRed
                          ? isDark
                            ? notification.read
                              ? 'hover:bg-red-950/30'
                              : 'bg-red-950/40 hover:bg-red-950/60'
                            : notification.read
                              ? 'hover:bg-red-50/60'
                              : 'bg-red-50 hover:bg-red-100/70'
                          : isDark
                            ? notification.read
                              ? 'hover:bg-slate-800/80'
                              : 'bg-blue-950/30 hover:bg-blue-950/50'
                            : notification.read
                              ? 'hover:bg-slate-50'
                              : 'bg-blue-50/70 hover:bg-blue-100/60'

                      const iconBackground = isGreen
                        ? isDark
                          ? 'bg-emerald-900/50 text-emerald-400'
                          : 'bg-emerald-100 text-emerald-700'
                        : isRed
                          ? isDark
                            ? 'bg-red-900/50 text-red-400'
                            : 'bg-red-100 text-red-700'
                          : isDark
                            ? 'bg-blue-900/50 text-blue-400'
                            : 'bg-blue-100 text-blue-700'

                      const titleColor = isGreen
                        ? isDark
                          ? 'text-emerald-400'
                          : 'text-emerald-700'
                        : isRed
                          ? isDark
                            ? 'text-red-400'
                            : 'text-red-700'
                          : isDark
                            ? 'text-blue-400'
                            : 'text-blue-700'

                      const indicatorColor = isGreen
                        ? 'bg-emerald-500'
                        : isRed
                          ? 'bg-red-500'
                          : 'bg-blue-500'

                      return (
                        <button
                          key={notification.id}
                          type="button"
                          className={`
                            flex w-full gap-3 border-b px-4 py-3 text-left
                            transition last:border-b-0
                            ${
                              isDark
                                ? 'border-slate-800'
                                : 'border-slate-100'
                            }
                            ${itemBackground}
                          `}
                          onClick={() => {
                            void handleNotificationClick(
                              notification.id,
                              notification.documentId,
                            )
                          }}
                        >
                          {/* STATUS ICON */}
                          <span
                            className={`
                              mt-0.5 flex h-9 w-9 shrink-0
                              items-center justify-center rounded-xl
                              ${iconBackground}
                            `}
                          >
                            {isGreen ? (
                              <CheckCircle2 className="h-5 w-5" />
                            ) : isRed ? (
                              <RotateCcw className="h-5 w-5" />
                            ) : (
                              <FileText className="h-5 w-5" />
                            )}
                          </span>

                          {/* NOTIFICATION CONTENT */}
                          <span className="min-w-0 flex-1">
                            <span className="flex items-start justify-between gap-2">
                              <span
                                className={`text-sm font-semibold ${titleColor}`}
                              >
                                {notification.title}
                              </span>

                              {!notification.read && (
                                <span
                                  className={`
                                    flex shrink-0 items-center gap-1
                                    text-[10px] font-semibold uppercase
                                    tracking-wide ${titleColor}
                                  `}
                                >
                                  <span
                                    className={`h-1.5 w-1.5 rounded-full ${indicatorColor}`}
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
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? (
              <SunMedium className="h-4 w-4" />
            ) : (
              <MoonStar className="h-4 w-4" />
            )}
          </button>

          {/* PROFILE ICON */}
          <button
            type="button"
            onClick={() => navigate('/staff/profile')}
            title={`My Profile — ${profileName}`}
            aria-label="Open my profile"
            className={`
              flex h-10 w-10 shrink-0 items-center justify-center
              overflow-hidden rounded-full border text-sm font-bold
              shadow-sm transition hover:scale-105
              focus:outline-none focus:ring-2 focus:ring-blue-500
              ${
                isDark
                  ? 'border-slate-600 bg-slate-800 text-slate-100'
                  : 'border-slate-200 bg-white text-slate-700'
              }
            `}
          >
            {userProfile?.avatar ? (
              <img
                src={userProfile.avatar}
                alt="My profile"
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center">
                {profileInitials || (
                  <UserCircle2 className="h-6 w-6" />
                )}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  )
}
