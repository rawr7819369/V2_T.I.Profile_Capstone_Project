import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../components/admin/Sidebar'
import Topbar from '../components/admin/Topbar'
import { ThemeProvider } from '../components/admin/ThemeContext'
import { NotificationProvider } from '../context/NotificationContext'
import { AuditLogProvider } from '../context/AuditLogContext'

interface AdminLayoutProps {
  children: React.ReactNode
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('theme-mode')
    return saved ? JSON.parse(saved) : false
  })
  const navigate = useNavigate()

  useEffect(() => {
    localStorage.setItem('theme-mode', JSON.stringify(isDark))
    document.documentElement.classList.toggle('dark', isDark)
  }, [isDark])

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1024) {
        setSidebarOpen(false)
      }
    }

    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  return (
    <ThemeProvider isDark={isDark}>
      <NotificationProvider>
        <AuditLogProvider>
          <div className={`${isDark ? 'dark' : ''} min-h-screen ${isDark ? 'bg-[radial-gradient(circle_at_top_left,_rgba(250,204,21,0.12),_transparent_28%),linear-gradient(135deg,_#030712_0%,_#111827_100%)] text-slate-100' : 'bg-[radial-gradient(circle_at_top_left,_rgba(250,204,21,0.14),_transparent_28%),linear-gradient(135deg,_#ffffff_0%,_#f8fafc_100%)] text-slate-900'}`}>
        <div className="mx-auto flex min-h-screen w-full max-w-none flex-col px-0 py-0 lg:px-0 lg:py-0">
          <div className={`flex flex-1 overflow-hidden border-0 ${isDark ? 'bg-slate-900/80' : 'bg-white/70'} backdrop-blur-xl`}>
          <div className="hidden lg:block">
            <Sidebar collapsed={collapsed} onToggleCollapse={() => setCollapsed((value: boolean) => !value)} isDark={isDark} />
          </div>

          <AnimatePresence mode="wait">
            {sidebarOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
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
                  <Sidebar collapsed={false} onToggleCollapse={() => setSidebarOpen(false)} mobile isDark={isDark} />
                </motion.aside>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex min-w-0 flex-1 flex-col">
            <Topbar
              onMenuClick={() => setSidebarOpen(true)}
              onNavigate={(path) => navigate(path)}
              isDark={isDark}
              onToggleTheme={() => setIsDark((value: boolean) => !value)}
            />
            <main className="flex-1 overflow-y-auto p-3 sm:p-4 lg:p-6">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="h-full"
              >
                {children}
              </motion.div>
            </main>
          </div>
          </div>
        </div>
      </div>
      </AuditLogProvider>
      </NotificationProvider>
    </ThemeProvider>
  )
}
