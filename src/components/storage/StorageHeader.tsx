import { motion } from 'framer-motion'
import { ArrowUpRight, DatabaseZap, RefreshCw, Settings2 } from 'lucide-react'

interface StorageHeaderProps {
  institutionName: string
  lastSync: string
  onOpenSettings: () => void
  onRefresh: () => void
  onExport: () => void
}

export default function StorageHeader({ institutionName, lastSync, onOpenSettings, onRefresh, onExport }: StorageHeaderProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="overflow-hidden rounded-[32px] border border-slate-200/80 bg-white/70 p-5 shadow-[0_30px_90px_-30px_rgba(15,23,42,0.24)] backdrop-blur-xl dark:border-slate-700/70 dark:bg-slate-900/80 dark:shadow-slate-950/40"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-600">
            <DatabaseZap size={16} /> Storage Management
          </div>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">Institution Storage Control Center</h1>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 dark:border-slate-700 dark:bg-slate-800/70">{institutionName}</span>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 dark:border-slate-700 dark:bg-slate-800/70">Last sync {lastSync}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onExport} className="rounded-2xl border border-slate-200 bg-white/80 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:-translate-y-0.5 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:hover:bg-slate-700/80">
            <span className="flex items-center gap-2"><ArrowUpRight size={16} />Export List</span>
          </button>
          <button type="button" onClick={onRefresh} className="rounded-2xl border border-slate-200 bg-white/80 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:-translate-y-0.5 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:hover:bg-slate-700/80">
            <span className="flex items-center gap-2"><RefreshCw size={16} />Refresh</span>
          </button>
          <button type="button" onClick={onOpenSettings} className="rounded-2xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400">
            <span className="flex items-center gap-2"><Settings2 size={16} />Storage Settings</span>
          </button>
        </div>
      </div>
    </motion.section>
  )
}
