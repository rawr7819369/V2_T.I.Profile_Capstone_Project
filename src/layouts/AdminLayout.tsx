import {
  type ReactNode,
  useEffect,
  useState,
} from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../components/admin/Sidebar'
import Topbar from '../components/admin/Topbar'
import { NotificationProvider } from '../context/NotificationContext'
import { getAdminSidebarHovered } from '../utils/adminSidebarHoverState'

interface AdminLayoutProps {
  children: ReactNode
}

export default function AdminLayout({
  children,
}: AdminLayoutProps) {
  const navigate = useNavigate()
  const [sidebarExpanded, setSidebarExpanded] = useState(() => getAdminSidebarHovered())

  const [isDark, setIsDark] = useState(() => {
    return localStorage.getItem('theme-mode') === 'dark'
  })

  useEffect(() => {
    localStorage.setItem('theme-mode', isDark ? 'dark' : 'light')
    document.documentElement.classList.toggle('dark', isDark)
  }, [isDark])

  const handleNavigate = (path: string) => {
    navigate(path)
  }

  const handleToggleTheme = () => {
    setIsDark((previous) => !previous)
  }

  return (
    <NotificationProvider>
      <div
        className={`
          flex min-h-screen w-full transition-colors duration-300
          ${
            isDark
              ? 'bg-slate-950 text-slate-100'
              : 'bg-slate-100 text-slate-900'
          }
        `}
      >
        {/* Desktop sidebar space */}
        <div
          className="hidden shrink-0 lg:block"
          style={{
            width: sidebarExpanded ? 288 : 80,
            transition: 'width 0.3s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />

        {/* Admin Sidebar */}
        <Sidebar
          isDark={isDark}
          expanded={sidebarExpanded}
          onExpandedChange={setSidebarExpanded}
        />

        {/* Main application area */}
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar
            isDark={isDark}
            onMenuClick={() => {}}
            onNavigate={handleNavigate}
            onToggleTheme={handleToggleTheme}
          />

          <main
            className={`
              min-w-0 flex-1 overflow-y-auto p-3 sm:p-4 lg:p-6
              transition-colors duration-300
              ${isDark ? 'bg-slate-950' : 'bg-slate-100'}
            `}
          >
            {children}
          </main>
        </div>
      </div>
    </NotificationProvider>
  )
}
