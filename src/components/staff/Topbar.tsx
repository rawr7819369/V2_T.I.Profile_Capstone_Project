import { Bell, ChevronRight, MoonStar, Search, SunMedium, UserCircle2 } from 'lucide-react'
import { useNavigate, useLocation } from 'react-router-dom'
import logo from '../../assets/logos/logo.png'

interface TopbarProps {
  onMenuClick: () => void
  onNavigate: (path: string) => void
  isDark?: boolean
  onToggleTheme: () => void
}

export default function Topbar({ onMenuClick, onNavigate, isDark = false, onToggleTheme }: TopbarProps) {
  const navigate = useNavigate()
  const location = useLocation()

  const getPageTitle = () => {
    switch (location.pathname) {
      case '/staff/dashboard':
        return { main: 'Staff Workspace', sub: 'Dashboard' }
      case '/staff/upload':
        return { main: 'Staff Workspace', sub: 'Upload Document' }
      case '/staff/scan':
        return { main: 'Staff Workspace', sub: 'Scan Document' }
      case '/staff/ocr-review':
        return { main: 'Staff Workspace', sub: 'OCR Review' }
      case '/staff/search':
        return { main: 'Staff Workspace', sub: 'Search Documents' }
      case '/staff/submitted':
        return { main: 'Staff Workspace', sub: 'Submitted Documents' }
      case '/staff/upload-history':
        return { main: 'Staff Workspace', sub: 'Upload History' }
      case '/staff/filtered':
        return { main: 'Staff Workspace', sub: 'Filtered Documents' }
      case '/staff/recent':
        return { main: 'Staff Workspace', sub: 'Recent' }
      case '/staff/storage':
        return { main: 'Staff Workspace', sub: 'Storage' }
      default:
        return { main: 'Staff Workspace', sub: 'Dashboard' }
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
              <p className="text-xs uppercase tracking-[0.3em] text-slate-500 dark:text-slate-400">Staff Portal</p>
              <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                <button className="font-medium text-slate-800 dark:text-slate-100 hover:text-slate-950 dark:hover:text-white" onClick={() => onNavigate('/staff/dashboard')}>{main}</button>
                <ChevronRight className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                <span className="text-slate-700 dark:text-slate-200">{sub}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" className={`rounded-full border p-2 shadow-sm ${isDark ? 'border-slate-700 bg-slate-800 text-slate-100' : 'border-slate-200 bg-white text-slate-600'}`} aria-label="Notifications">
            <Bell className="h-4 w-4" />
          </button>
          <button type="button" className={`rounded-full border p-2 shadow-sm ${isDark ? 'border-slate-700 bg-slate-800 text-slate-100' : 'border-slate-200 bg-white text-slate-600'}`} onClick={onToggleTheme} aria-label="Toggle theme">
            {isDark ? <SunMedium className="h-4 w-4" /> : <MoonStar className="h-4 w-4" />}
          </button>
          <button type="button" className={`flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-medium shadow-sm ${isDark ? 'border-slate-700 bg-slate-800 text-slate-100' : 'border-slate-200 bg-white text-slate-700'}`} onClick={() => navigate('/staff/dashboard')}>
            <UserCircle2 className="h-4 w-4" />
            Staff
          </button>
        </div>
      </div>
    </header>
  )
}
