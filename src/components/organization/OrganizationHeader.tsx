import { motion } from 'framer-motion'
import { ArrowLeft, RefreshCw, Save, Sparkles, RotateCcw } from 'lucide-react'
import type { ReactNode } from 'react'

interface OrganizationHeaderProps {
  title: string
  subtitle: string
  institutionName: string
  lastUpdated: string
  onBack: () => void
  onSave: () => void
  onReset: () => void
  onRefresh: () => void
  hasChanges: boolean
  isDark?: boolean
  children?: ReactNode
}

export default function OrganizationHeader({ title, subtitle, institutionName, lastUpdated, onBack, onSave, onReset, onRefresh, hasChanges, isDark = false, children }: OrganizationHeaderProps) {
  return (
    <motion.header
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`rounded-[30px] border px-4 py-4 shadow-[0_24px_80px_-36px_rgba(15,23,42,0.28)] backdrop-blur-xl sm:px-6 ${isDark ? 'border-slate-800/80 bg-slate-900/80' : 'border-slate-200/80 bg-white/80'}`}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-3">
          <button type="button" onClick={onBack} className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-sm font-semibold transition hover:-translate-y-0.5 ${isDark ? 'border-slate-700 bg-slate-800/70 text-slate-200' : 'border-slate-200 bg-white/80 text-slate-700'}`}>
            <ArrowLeft size={16} />
            Back to dashboard
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className={`text-2xl font-semibold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{title}</h1>
              <span className="rounded-full bg-amber-400/20 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-amber-700">Super Admin</span>
            </div>
            <p className={`mt-2 max-w-2xl text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{subtitle}</p>
          </div>
          <div className={`flex flex-wrap items-center gap-2 rounded-2xl border px-3 py-2 text-sm ${isDark ? 'border-slate-800 bg-slate-950/70 text-slate-300' : 'border-slate-200 bg-slate-50 text-slate-600'}`}>
            <Sparkles size={16} className="text-amber-500" />
            <span className="font-semibold">{institutionName}</span>
            <span className="text-slate-400">•</span>
            <span>Last updated {lastUpdated}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onRefresh} className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-sm font-semibold transition hover:-translate-y-0.5 ${isDark ? 'border-slate-700 bg-slate-800/70 text-slate-200' : 'border-slate-200 bg-white/80 text-slate-700'}`}>
            <RefreshCw size={16} />
            Refresh
          </button>
          <button type="button" onClick={onReset} className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-sm font-semibold transition hover:-translate-y-0.5 ${isDark ? 'border-slate-700 bg-slate-800/70 text-slate-200' : 'border-slate-200 bg-white/80 text-slate-700'}`}>
            <RotateCcw size={16} />
            Reset
          </button>
          <button type="button" onClick={onSave} className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-2 text-sm font-semibold text-slate-900 shadow-lg shadow-amber-500/20 transition hover:-translate-y-0.5">
            <Save size={16} />
            Save All Changes
          </button>
        </div>
      </div>
      {hasChanges ? (
        <div className="mt-4 flex items-center rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-700">
          You have unsaved changes. Review and save to publish them.
        </div>
      ) : null}
      {children}
    </motion.header>
  )
}
