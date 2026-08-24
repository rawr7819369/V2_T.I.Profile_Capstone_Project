import { motion } from 'framer-motion'
import { type LucideIcon, ChevronLeft, ChevronRight, Clock3, Cloud, FileText, LayoutDashboard, LogOut, Search, Upload, Camera, FileCheck, History, FolderOpen } from 'lucide-react'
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
      { label: 'Dashboard', icon: LayoutDashboard, path: '/staff/dashboard' },
      { label: 'Upload Document', icon: Upload, path: '/staff/upload' },
      { label: 'Scan Document', icon: Camera, path: '/staff/scan' },
      { label: 'OCR Review', icon: FileCheck, path: '/staff/ocr-review' },
      { label: 'Search Documents', icon: Search, path: '/staff/search' },
    ],
  },
  {
    title: 'My Documents',
    items: [
      { label: 'Submitted', icon: FileText, path: '/staff/submitted' },
      { label: 'Upload History', icon: History, path: '/staff/upload-history' },
      { label: 'Filtered Documents', icon: FolderOpen, path: '/staff/filtered' },
    ],
  },
  {
    title: 'Quick Access',
    items: [
      { label: 'Recent', icon: Clock3, path: '/staff/recent' },
    ],
  },
  {
    title: 'Account',
    items: [
      { label: 'Storage • 12 GB used', icon: Cloud, path: '/staff/storage' },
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

  const isActive = (path: string | undefined, label?: string) => {
    if (!path) return false

    if (label === 'Dashboard') {
      return location.pathname === '/staff/dashboard'
    }

    if (label === 'Upload Document') {
      return location.pathname === '/staff/upload'
    }

    if (label === 'Scan Document') {
      return location.pathname === '/staff/scan'
    }

    if (label === 'OCR Review') {
      return location.pathname === '/staff/ocr-review'
    }

    if (label === 'Search Documents') {
      return location.pathname === '/staff/search'
    }

    if (label === 'Submitted') {
      return location.pathname === '/staff/submitted'
    }

    if (label === 'Upload History') {
      return location.pathname === '/staff/upload-history'
    }

    if (label === 'Filtered Documents') {
      return location.pathname === '/staff/filtered'
    }

    if (label === 'Recent') {
      return location.pathname === '/staff/recent'
    }

    if (label?.includes('Storage')) {
      return location.pathname === '/staff/storage'
    }

    return location.pathname === path
  }

  const handleNavigate = async (label: string) => {
    if (label === 'Dashboard') {
      navigate('/staff/dashboard')
      return
    }

    if (label === 'Upload Document') {
      navigate('/staff/upload')
      return
    }

    if (label === 'Scan Document') {
      navigate('/staff/scan')
      return
    }

    if (label === 'OCR Review') {
      navigate('/staff/ocr-review')
      return
    }

    if (label === 'Search Documents') {
      navigate('/staff/search')
      return
    }

    if (label === 'Submitted') {
      navigate('/staff/submitted')
      return
    }

    if (label === 'Upload History') {
      navigate('/staff/upload-history')
      return
    }

    if (label === 'Filtered Documents') {
      navigate('/staff/filtered')
      return
    }

    if (label === 'Recent') {
      navigate('/staff/recent')
      return
    }

    if (label?.includes('Storage')) {
      navigate('/staff/storage')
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
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Staff Workspace</p>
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

      <nav className="flex-1 space-y-3 overflow-y-auto px-3 py-4" aria-label="Staff sidebar">
        {navSections.map((section) => (
          <div key={section.title} className="space-y-1">
            {!collapsed && (
              <div className={`px-3 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-[0.24em] ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
                {section.title}
              </div>
            )}

            {section.items.map((item) => {
              const active = isActive(item.path, item.label)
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
          {!collapsed && <p className={`mt-1 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Staff access level</p>}
        </div>
      </div>
    </motion.aside>
  )
}
