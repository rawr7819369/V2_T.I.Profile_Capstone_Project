import { motion } from 'framer-motion'
import { Save, XCircle } from 'lucide-react'

export default function DepartmentSettings() {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24 }} className="rounded-[28px] border border-slate-200/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">Department Settings</p>
          <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Configure department defaults and policy controls</h3>
        </div>
        <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.26em] text-slate-500 dark:bg-slate-800 dark:text-slate-400">UI Only</div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <label className="space-y-2 text-sm">
          <span className="font-semibold text-slate-700 dark:text-slate-200">Department Name</span>
          <input className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800" defaultValue="Computer Engineering" />
        </label>
        <label className="space-y-2 text-sm">
          <span className="font-semibold text-slate-700 dark:text-slate-200">Department Logo</span>
          <input className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800" placeholder="Upload placeholder" />
        </label>
        <label className="space-y-2 text-sm">
          <span className="font-semibold text-slate-700 dark:text-slate-200">Storage Quota</span>
          <input className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800" defaultValue="5 TB" />
        </label>
        <label className="space-y-2 text-sm">
          <span className="font-semibold text-slate-700 dark:text-slate-200">Maximum Upload Size</span>
          <input className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800" defaultValue="2 GB" />
        </label>
        <label className="space-y-2 text-sm">
          <span className="font-semibold text-slate-700 dark:text-slate-200">Archive Policy</span>
          <input className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800" defaultValue="Keep indefinitely" />
        </label>
        <label className="space-y-2 text-sm">
          <span className="font-semibold text-slate-700 dark:text-slate-200">Department Color Label</span>
          <input className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800" defaultValue="#FACC15" />
        </label>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900">
          <Save size={16} /> Save
        </button>
        <button type="button" className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <XCircle size={16} /> Cancel
        </button>
      </div>
    </motion.div>
  )
}
