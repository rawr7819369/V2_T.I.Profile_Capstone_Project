import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'

import StaffSidebar from '../components/staff/Sidebar'
import StaffTopbar from '../components/staff/Topbar'
import { ThemeProvider } from '../components/admin/ThemeContext'
import { NotificationProvider } from '../context/NotificationContext'
import {
  getStaffSidebarHovered,
  setStaffSidebarHovered,
} from '../utils/staffSidebarHoverState'

interface StaffLayoutProps {
  children: ReactNode
}

function getInitialTheme(): boolean {
  try {
    const saved = localStorage.getItem('theme-mode')
    if (saved === null) return false
    if (saved === 'true' || saved === 'dark') return true
    if (saved === 'false' || saved === 'light') return false
    return JSON.parse(saved) === true
  } catch {
    return false
  }
}

export default function StaffLayout({ children }: StaffLayoutProps) {
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarExpanded, setSidebarExpanded] = useState(getStaffSidebarHovered)
  const [isDark, setIsDark] = useState<boolean>(getInitialTheme)

  useEffect(() => {
    try {
      localStorage.setItem('theme-mode', JSON.stringify(isDark))
    } catch {
      // Storage can be unavailable.
    }
    document.documentElement.classList.toggle('dark', isDark)
  }, [isDark])

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) setSidebarOpen(false)
    }
    window.addEventListener('resize', handleResize)
    handleResize()
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Retain hover state across page-level StaffLayout remounts.
  // Check pointer position as well, since mouseenter need not fire after a remount.
  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || window.innerWidth < 1024) return
      const sidebar = document.getElementById('staff-desktop-sidebar')
      if (!sidebar) return
      const rect = sidebar.getBoundingClientRect()
      const inside = event.clientX >= rect.left &&
        event.clientX < rect.right &&
        event.clientY >= rect.top &&
        event.clientY < rect.bottom
      if (inside !== getStaffSidebarHovered()) {
        setStaffSidebarHovered(inside)
        setSidebarExpanded(inside)
      }
    }
    window.addEventListener('pointermove', handlePointerMove)
    return () => window.removeEventListener('pointermove', handlePointerMove)
  }, [])

  const setExpanded = (value: boolean) => {
    setStaffSidebarHovered(value)
    setSidebarExpanded(value)
  }

  return (
    <ThemeProvider isDark={isDark}>
      <NotificationProvider>
        <div className={`min-h-screen ${isDark
          ? 'bg-[#020618] text-slate-100'
          : 'bg-[radial-gradient(circle_at_top_left,_rgba(250,204,21,0.14),_transparent_28%),linear-gradient(135deg,_#ffffff_0%,_#f8fafc_100%)] text-slate-900'
        }`}>
          {/* Desktop sidebar: the hover state survives route remounts. */}
          <div
            id="staff-desktop-sidebar"
            onPointerEnter={(event) => {
              if (event.pointerType !== 'touch') setExpanded(true)
            }}
            onPointerLeave={(event) => {
              if (event.pointerType !== 'touch') setExpanded(false)
            }}
            className="fixed left-0 top-0 z-[70] hidden h-screen overflow-hidden lg:block"
            style={{
              width: sidebarExpanded ? 280 : 76,
              transition: 'width 0.5s cubic-bezier(0.22,1,0.36,1)',
            }}
          >
            <StaffSidebar
              collapsed={!sidebarExpanded}
              expanded={sidebarExpanded}
              onToggleCollapse={() => {}}
              isDark={isDark}
            />
          </div>

          {/* Mobile drawer retains its existing behavior. */}
          <AnimatePresence mode="wait">
            {sidebarOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="fixed inset-0 z-[60] bg-slate-950/50 lg:hidden"
                onClick={() => setSidebarOpen(false)}
              >
                <motion.aside
                  initial={{ x: '-100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '-100%' }}
                  transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                  className="h-full w-[82%] max-w-[320px]"
                  onClick={(event) => event.stopPropagation()}
                >
                  <StaffSidebar
                    collapsed={false}
                    expanded
                    onToggleCollapse={() => setSidebarOpen(false)}
                    mobile
                    isDark={isDark}
                  />
                </motion.aside>
              </motion.div>
            )}
          </AnimatePresence>

          <div className={`flex min-h-screen min-w-0 flex-col transition-[margin-left] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${sidebarExpanded ? 'lg:ml-[280px]' : 'lg:ml-[76px]'}`}>
              <div className="shrink-0">
                <StaffTopbar
                  onMenuClick={() => setSidebarOpen(true)}
                  onNavigate={(path) => navigate(path)}
                  isDark={isDark}
                  onToggleTheme={() => setIsDark((current) => !current)}
                />
              </div>
              <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-4 lg:p-6">
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35 }}
                  className="min-h-full"
                >
                  {children}
                </motion.div>
              </main>
          </div>
        </div>
      </NotificationProvider>
    </ThemeProvider>
  )
}
