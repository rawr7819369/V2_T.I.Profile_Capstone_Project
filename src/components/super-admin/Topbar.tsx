import {
  BellDot,
  Command,
  Sun,
  Moon,
  ChevronRight,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'

interface TopbarProps {
  onMenuClick: () => void
  isDark: boolean
  onToggleTheme: () => void
}

export default function Topbar({
  onMenuClick,
  isDark,
  onToggleTheme,
}: TopbarProps) {
  const navigate = useNavigate()

  return (
    <header
      className={`sticky top-0 z-30 border-b ${
        isDark
          ? 'border-slate-800/80 bg-slate-950/80'
          : 'border-slate-200/80 bg-white/80'
      } backdrop-blur-xl`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-3 sm:px-4 lg:px-6">
        {/* Left Side */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            className={`rounded-2xl border p-2.5 transition ${
              isDark
                ? 'border-slate-700 bg-slate-900/70 text-slate-200'
                : 'border-slate-200 bg-white/70 text-slate-700'
            }`}
            onClick={onMenuClick}
            aria-label="Open sidebar"
          >
            <Command size={18} />
          </button>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-slate-400">
              Executive Admin
            </p>

            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <span>Institution Governance</span>

              <ChevronRight
                size={14}
                className="text-slate-400"
              />

              <span className="text-amber-500">
                Super Admin Dashboard
              </span>
            </div>
          </div>
        </div>

        {/* Right Side */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {/* Notifications */}
          <button
            type="button"
            className={`rounded-2xl border p-2.5 transition ${
              isDark
                ? 'border-slate-700 bg-slate-900/70 text-slate-300'
                : 'border-slate-200 bg-slate-50/80 text-slate-600'
            }`}
            aria-label="Notifications"
          >
            <BellDot size={17} />
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            className={`rounded-2xl border p-2.5 transition ${
              isDark
                ? 'border-slate-700 bg-slate-900/70 text-amber-300'
                : 'border-slate-200 bg-slate-50/80 text-slate-700'
            }`}
            aria-label="Toggle theme"
          >
            {isDark ? (
              <Sun size={17} />
            ) : (
              <Moon size={17} />
            )}
          </button>

          {/* Super Admin Profile */}
          <button
            type="button"
            onClick={() => navigate('/super-admin/profile')}
            className={`flex items-center gap-2 rounded-2xl border px-2 py-2 transition hover:-translate-y-0.5 ${
              isDark
                ? 'border-slate-700 bg-slate-900/70'
                : 'border-slate-200 bg-white/70'
            }`}
            aria-label="Open super admin profile"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-sm font-bold text-slate-900">
              SA
            </div>

            <div className="hidden sm:block">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Super Admin
              </p>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                Institution Lead
              </p>
            </div>
          </button>
        </div>
      </div>
    </header>
  )
}