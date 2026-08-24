import { motion } from 'framer-motion'
import { type LucideIcon, AlertTriangle, ChevronDown, ChevronLeft, ChevronRight, Clock3, Cloud, FileText, LayoutDashboard, LogOut, Search, ShieldCheck, Sparkles, Star, Trash2, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import logo from '../../assets/logos/logo.png'

interface SidebarNavItem {
  label: string
  icon: LucideIcon
  path?: string
  children?: Array<{ label: string; path: string }>
}

interface SidebarNavSection {
  title: string
  items: SidebarNavItem[]
}

const navSections: SidebarNavSection[] = [
  {
    title: 'Workspace',
    items: [
      { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
      { label: 'Document Management', icon: FileText, path: '/document-management' },
      {
        label: 'OCR Center',
        icon: Sparkles,
        path: '/ocr-center',
        children: [
          { label: 'Upload & Scan', path: '/ocr-center/upload' },
          { label: 'Queue & Viewer', path: '/ocr-center/queue' },
          { label: 'Search', path: '/ocr-center/search' },
          { label: 'History', path: '/ocr-center/history' },
        ],
      },
      { label: 'Smart Search', icon: Search, path: '/smart-search' },
    ],
  },
  {
    title: 'Quick Access',
    items: [
      { label: 'Shared with me', icon: Users, path: '/library/shared' },
      { label: 'Recent', icon: Clock3, path: '/library/recent' },
      { label: 'Starred', icon: Star, path: '/library/starred' },
      { label: 'Spam', icon: AlertTriangle, path: '/library/spam' },
      { label: 'Trash', icon: Trash2, path: '/library/trash' },
    ],
  },
  {
    title: 'Account',
    items: [
      { label: 'Department Settings', icon: ShieldCheck, path: '/department-settings' },
      { label: 'Storage • 84 GB used', icon: Cloud, path: '/storage' },
      { label: 'Logout', icon: LogOut },
    ],
  },
]

interface SidebarProps {
  collapsed: boolean
  onToggleCollapse: () => void
  mobile?: boolean
  isDark?: boolean
}

export default function Sidebar({ collapsed, onToggleCollapse, mobile = false, isDark = false }: SidebarProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const { signOut } = useAuth()
  const [ocrOpen, setOcrOpen] = useState(() => location.pathname.startsWith('/ocr-center'))

  useEffect(() => {
    setOcrOpen(location.pathname.startsWith('/ocr-center'))
  }, [location.pathname])

  const isActive = (path: string | undefined, label?: string) => {
    if (!path) return false

    if (label === 'Smart Search') {
      return location.pathname === '/smart-search'
    }

    if (label === 'Shared with me') {
      return location.pathname === '/library/shared'
    }

    if (label === 'Recent') {
      return location.pathname === '/library/recent'
    }

    if (label === 'Starred') {
      return location.pathname === '/library/starred'
    }

    if (label === 'Spam') {
      return location.pathname === '/library/spam'
    }

    if (label === 'Trash') {
      return location.pathname === '/library/trash'
    }

    if (label?.includes('Storage')) {
      return location.pathname === '/storage'
    }

    if (label === 'Department Settings') {
      return location.pathname === '/department-settings'
    }

    return location.pathname === path || (path === '/ocr-center' && location.pathname.startsWith('/ocr-center'))
  }

  const handleNavigate = async (label: string) => {
    if (label === 'Dashboard') {
      navigate('/dashboard')
      return
    }

    if (label === 'Profile') {
      navigate('/profile')
      return
    }

    if (label === 'Document Management') {
      navigate('/document-management')
      return
    }

    if (label === 'OCR Center') {
      navigate('/ocr-center')
      return
    }

    if (label === 'Smart Search') {
      navigate('/smart-search')
      return
    }

    if (label === 'Shared with me') {
      navigate('/library/shared')
      return
    }

    if (label === 'Recent') {
      navigate('/library/recent')
      return
    }

    if (label === 'Starred') {
      navigate('/library/starred')
      return
    }

    if (label === 'Spam') {
      navigate('/library/spam')
      return
    }

    if (label === 'Trash') {
      navigate('/library/trash')
      return
    }

    if (label?.includes('Storage')) {
      navigate('/storage')
      return
    }

    if (label === 'Department Settings') {
      navigate('/department-settings')
      return
    }

    if (label === 'Logout') {
      await signOut()
      navigate('/login')
      return
    }
  }

  return (
    <motion.aside
      initial={mobile ? { x: -24, opacity: 0 } : false}
      animate={mobile ? { x: 0, opacity: 1 } : {} }
      className={`flex h-full flex-col border-r ${isDark ? 'border-slate-700 bg-[linear-gradient(135deg,_#111827_0%,_#1f2937_45%,_#0f172a_100%)] text-slate-100' : 'border-slate-300/80 bg-[linear-gradient(135deg,_#fdf8ed_0%,_#f7efe2_45%,_#efe7d8_100%)] text-slate-900'} ${collapsed ? 'w-20' : 'w-72'} ${mobile ? 'w-full' : ''}`}
    >
      <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-yellow-400/20 p-2 shadow-sm">
            <img src={logo} alt="T.I.Pro-File logo" className="h-6 w-6 rounded-xl object-contain" />
          </div>
          {!collapsed && (
            <div>
              <p className={`text-sm font-semibold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>T.I.Pro-File</p>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Admin Workspace</p>
            </div>
          )}
        </div>
        {!mobile && (
          <button
            type="button"
            aria-label="Collapse sidebar"
            className={`rounded-full border ${isDark ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
            onClick={onToggleCollapse}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-3 overflow-y-auto px-3 py-4" aria-label="Admin sidebar">
        {navSections.map((section) => (
          <div key={section.title} className="space-y-1">
            {!collapsed && (
              <div className={`px-3 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-[0.24em] ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
                {section.title}
              </div>
            )}

            {section.items.map((item) => {
              const active = isActive(item.path, item.label)
              if (item.label === 'OCR Center' && item.children) {
                return (
                  <div key={item.label}>
                    <button
                      type="button"
                      onClick={() => {
                        setOcrOpen((value) => !value)
                        navigate('/ocr-center')
                      }}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-3 text-left text-sm font-medium transition ${active ? 'bg-yellow-400 text-slate-950 shadow-sm' : isDark ? 'text-slate-300 hover:bg-slate-800 hover:text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
                    >
                      <span className="flex items-center gap-3">
                        <item.icon className="h-4 w-4" />
                        {!collapsed && <span>{item.label}</span>}
                      </span>
                      {!collapsed && <ChevronDown className={`h-4 w-4 transition ${ocrOpen ? 'rotate-180' : ''}`} />}
                    </button>

                    {!collapsed && ocrOpen && (
                      <div className="mt-1 space-y-1 pl-8">
                        {item.children.map((child) => (
                          <button
                            key={child.path}
                            type="button"
                            onClick={() => navigate(child.path)}
                            className={`flex w-full items-center rounded-xl px-3 py-2 text-left text-sm transition ${location.pathname === child.path ? 'bg-yellow-100 text-slate-900' : isDark ? 'text-slate-300 hover:bg-slate-800 hover:text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
                          >
                            {child.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )
              }

              const Icon = item.icon
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleNavigate(item.label)}
                  className={`flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left text-sm font-medium transition ${active ? 'bg-yellow-400 text-slate-950 shadow-sm' : isDark ? 'text-slate-300 hover:bg-slate-800 hover:text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
                >
                  <Icon className="h-4 w-4" />
                  {!collapsed && <span>{item.label}</span>}
                </button>
              )
            })}
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-200/80 p-4">
        <div className={`rounded-2xl border p-3 ${isDark ? 'border-slate-700 bg-slate-800/80' : 'border-slate-200 bg-slate-50/80'}`}>
          <p className={`text-xs uppercase tracking-[0.2em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Department scope</p>
          <p className={`mt-1 text-sm font-semibold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>Registrar Office</p>
          {!collapsed && <p className={`mt-1 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Restricted to department-level actions only.</p>}
        </div>
      </div>
    </motion.aside>
  )
}
