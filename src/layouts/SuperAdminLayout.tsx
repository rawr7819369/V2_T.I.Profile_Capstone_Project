import {
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import Sidebar from '../components/super-admin/Sidebar'
import Topbar from '../components/super-admin/Topbar'

interface SuperAdminLayoutProps {
  children?: ReactNode
}

export default function SuperAdminLayout({
  children,
}: SuperAdminLayoutProps) {
  const navigate = useNavigate()
  const location = useLocation()

  const [sidebarCollapsed, setSidebarCollapsed] =
    useState(false)

  const [mobileSidebarOpen, setMobileSidebarOpen] =
    useState(false)

  const [isDark, setIsDark] = useState(() => {
    try {
      return localStorage.getItem('theme-mode') === 'dark'
    } catch {
      return false
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(
        'theme-mode',
        isDark ? 'dark' : 'light',
      )
    } catch {}

    document.documentElement.classList.toggle(
      'dark',
      isDark,
    )

    document.documentElement.style.colorScheme = isDark
      ? 'dark'
      : 'light'
  }, [isDark])

  const handleToggleTheme = () => {
    setIsDark((previous) => !previous)
  }

  const handleNavigate = (path: string) => {
    setMobileSidebarOpen(false)
    navigate(path)
  }

  const content = children ?? <Outlet />

  return (
    <div
      className={`
        min-h-screen
        w-full
        transition-colors
        duration-300
        ${
          isDark
            ? 'bg-slate-950 text-slate-100'
            : 'bg-slate-100 text-slate-900'
        }
      `}
    >
      {/* Desktop sidebar spacer */}
      <div
        className="hidden lg:block"
        style={{
          width: sidebarCollapsed ? 76 : 280,
          transition:
            'width 0.5s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />

      {/* Sidebar */}
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() =>
          setSidebarCollapsed((previous) => !previous)
        }
        mobile={mobileSidebarOpen}
        isDark={isDark}
        activePath={location.pathname}
        onNavigate={handleNavigate}
      />

      {/* Main area */}
      <div className="flex min-h-screen flex-col lg:fixed lg:inset-y-0 lg:right-0 lg:left-0">
        <div
          className="hidden lg:block"
          style={{
            marginLeft: sidebarCollapsed ? 76 : 280,
            transition:
              'margin-left 0.5s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <Topbar
            onMenuClick={() =>
              setMobileSidebarOpen((previous) => !previous)
            }
            isDark={isDark}
            onToggleTheme={handleToggleTheme}
          />
        </div>

        {/* Mobile topbar */}
        <div className="lg:hidden">
          <Topbar
            onMenuClick={() =>
              setMobileSidebarOpen((previous) => !previous)
            }
            isDark={isDark}
            onToggleTheme={handleToggleTheme}
          />
        </div>

        <main
          className={`
            min-w-0
            flex-1
            overflow-y-auto
            p-3
            sm:p-4
            lg:p-6
            transition-colors
            duration-300
            ${
              isDark
                ? 'bg-slate-950'
                : 'bg-slate-100'
            }
          `}
          style={{
            marginLeft:
              typeof window !== 'undefined' &&
              window.innerWidth >= 1024
                ? sidebarCollapsed
                  ? 76
                  : 280
                : 0,
            transition:
              'margin-left 0.5s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {content}
        </main>
      </div>
    </div>
  )
}