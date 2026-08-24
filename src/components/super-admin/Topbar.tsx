import { AnimatePresence, motion } from 'framer-motion'
import { BellDot, Command, Search, Sun, Moon, ChevronRight, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

interface TopbarProps {
  onMenuClick: () => void
  isDark: boolean
  onToggleTheme: () => void
}

export default function Topbar({ onMenuClick, isDark, onToggleTheme }: TopbarProps) {
  const navigate = useNavigate()
  const [openCommand, setOpenCommand] = useState(false)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpenCommand(true)
      }
      if (event.key === 'Escape') setOpenCommand(false)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <>
      <header className={`sticky top-0 z-30 border-b ${isDark ? 'border-slate-800/80 bg-slate-950/80' : 'border-slate-200/80 bg-white/80'} backdrop-blur-xl`}>
        <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-3 sm:px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className={`rounded-2xl border p-2.5 transition ${isDark ? 'border-slate-700 bg-slate-900/70 text-slate-200' : 'border-slate-200 bg-white/70 text-slate-700'}`}
              onClick={onMenuClick}
              aria-label="Open sidebar"
            >
              <Command size={18} />
            </button>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-slate-400">Executive Admin</p>
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <span>Institution Governance</span>
                <ChevronRight size={14} className="text-slate-400" />
                <span className="text-amber-500">Super Admin Dashboard</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setOpenCommand(true)}
              className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-sm transition ${isDark ? 'border-slate-700 bg-slate-900/70 text-slate-300' : 'border-slate-200 bg-slate-50/80 text-slate-600'}`}
              aria-label="Open command palette"
            >
              <Search size={16} />
              <span className="hidden sm:block">Search modules</span>
              <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-300">Ctrl K</span>
            </button>
            <button type="button" className={`rounded-2xl border p-2.5 transition ${isDark ? 'border-slate-700 bg-slate-900/70 text-slate-300' : 'border-slate-200 bg-slate-50/80 text-slate-600'}`} aria-label="Notifications">
              <BellDot size={17} />
            </button>
            <button type="button" onClick={onToggleTheme} className={`rounded-2xl border p-2.5 transition ${isDark ? 'border-slate-700 bg-slate-900/70 text-amber-300' : 'border-slate-200 bg-slate-50/80 text-slate-700'}`} aria-label="Toggle theme">
              {isDark ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <button
              type="button"
              onClick={() => navigate('/super-admin/profile')}
              className={`flex items-center gap-2 rounded-2xl border px-2 py-2 transition hover:-translate-y-0.5 ${isDark ? 'border-slate-700 bg-slate-900/70' : 'border-slate-200 bg-white/70'}`}
              aria-label="Open super admin profile"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-sm font-bold text-slate-900">SA</div>
              <div className="hidden sm:block">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">Super Admin</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Institution Lead</p>
              </div>
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {openCommand && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-40 flex items-start justify-center bg-slate-950/40 px-4 pt-24">
            <motion.div initial={{ y: -12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} className={`w-full max-w-xl rounded-3xl border p-4 shadow-2xl ${isDark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'}`}>
              <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 dark:border-slate-700 dark:bg-slate-800">
                <Search size={16} className="text-slate-400" />
                <input className="w-full bg-transparent text-sm outline-none dark:text-white" placeholder="Search modules, users, reports..." />
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {['User Management', 'Storage Management', 'Audit Logs', 'Security Center'].map((item) => (
                  <button key={item} type="button" onClick={() => setOpenCommand(false)} className={`flex items-center justify-between rounded-2xl border px-3 py-2.5 text-sm ${isDark ? 'border-slate-700 bg-slate-800/70 text-slate-200' : 'border-slate-200 bg-white text-slate-700'}`}>
                    <span>{item}</span>
                    <Sparkles size={14} className="text-amber-500" />
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
