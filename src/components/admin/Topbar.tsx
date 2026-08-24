import { Bell, ChevronRight, MoonStar, Search, SunMedium, UserCircle2 } from 'lucide-react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useState } from 'react'
import logo from '../../assets/logos/logo.png'
import { useNotifications } from '../../context/NotificationContext'

interface TopbarProps {
  onMenuClick: () => void
  onNavigate: (path: string) => void
  isDark?: boolean
  onToggleTheme: () => void
}

export default function Topbar({ onMenuClick, onNavigate, isDark = false, onToggleTheme }: TopbarProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const [showNotifications, setShowNotifications] = useState(false)
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications()

  const getPageTitle = () => {
    switch (location.pathname) {
      case '/dashboard':
        return { main: 'Dashboard', sub: 'Overview' }
      case '/profile':
        return { main: 'Dashboard', sub: 'Profile' }
      case '/file-management':
        return { main: 'Dashboard', sub: 'File Management' }
      case '/ocr-center':
        return { main: 'Dashboard', sub: 'OCR Center' }
      case '/smart-search':
        return { main: 'Dashboard', sub: 'Smart Search' }
      default:
        return { main: 'Dashboard', sub: 'Overview' }
    }
  }

  const { main, sub } = getPageTitle()

  return (
    <header className={`border-b px-3 py-3 sm:px-4 lg:px-6 ${isDark ? 'border-slate-700 bg-[linear-gradient(135deg,_#111827_0%,_#1f2937_45%,_#0f172a_100%)] text-slate-100' : 'border-slate-300/80 bg-[linear-gradient(135deg,_#fdf8ed_0%,_#f7efe2_45%,_#efe7d8_100%)] text-slate-900'}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Open sidebar"
            className={`rounded-full border p-2 lg:hidden ${isDark ? 'border-slate-700 bg-slate-800 text-slate-100' : 'border-slate-200 bg-white text-slate-700'}`}
            onClick={onMenuClick}
          >
            <Search className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-3">
            <img src={logo} alt="T.I.Pro-File logo" className="h-9 w-9 rounded-2xl object-contain shadow-sm" />
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-slate-500 dark:text-slate-400">Administration</p>
              <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                <button className="font-medium text-slate-800 dark:text-slate-100 hover:text-slate-950 dark:hover:text-white" onClick={() => onNavigate('/dashboard')}>{main}</button>
                <ChevronRight className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                <span className="text-slate-700 dark:text-slate-200">{sub}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <button 
              type="button" 
              className={`rounded-full border p-2 shadow-sm ${isDark ? 'border-slate-700 bg-slate-800 text-slate-100' : 'border-slate-200 bg-white text-slate-600'}`} 
              aria-label="Notifications"
              onClick={() => setShowNotifications(!showNotifications)}
            >
              <Bell className="h-4 w-4" />
            </button>
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
            
            {/* Notification Panel */}
            {showNotifications && (
              <div className="absolute right-0 top-full mt-2 w-80 rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900 z-50">
                <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-700">
                  <h3 className="font-semibold text-slate-900 dark:text-white">Notifications</h3>
                  {unreadCount > 0 && (
                    <button 
                      onClick={markAllAsRead}
                      className="text-xs text-amber-600 hover:text-amber-700 dark:text-amber-400"
                    >
                      Mark all as read
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      No notifications
                    </div>
                  ) : (
                    notifications.map((notification) => (
                      <div
                        key={notification.id}
                        className={`border-b border-slate-100 px-4 py-3 last:border-0 dark:border-slate-800 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 ${!notification.read ? 'bg-amber-50/50 dark:bg-amber-900/10' : ''}`}
                        onClick={() => {
                          markAsRead(notification.id)
                          if (notification.documentId) {
                            navigate('/document-management')
                          }
                          setShowNotifications(false)
                        }}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`mt-0.5 h-2 w-2 rounded-full ${!notification.read ? 'bg-amber-500' : 'bg-slate-300'}`} />
                          <div className="flex-1">
                            <p className="text-sm font-medium text-slate-900 dark:text-white">
                              {notification.title}
                            </p>
                            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                              {notification.message}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              {notification.timestamp.toLocaleString()}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
          <button type="button" className={`rounded-full border p-2 shadow-sm ${isDark ? 'border-slate-700 bg-slate-800 text-slate-100' : 'border-slate-200 bg-white text-slate-600'}`} onClick={onToggleTheme} aria-label="Toggle theme">
            {isDark ? <SunMedium className="h-4 w-4" /> : <MoonStar className="h-4 w-4" />}
          </button>
          <button type="button" className={`flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-medium shadow-sm ${isDark ? 'border-slate-700 bg-slate-800 text-slate-100' : 'border-slate-200 bg-white text-slate-700'}`} onClick={() => navigate('/profile')}>
            <UserCircle2 className="h-4 w-4" />
            Admin
          </button>
        </div>
      </div>
    </header>
  )
}
