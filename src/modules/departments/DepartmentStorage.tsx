import { motion } from 'framer-motion'
import { HardDrive, ShieldCheck } from 'lucide-react'

const storageStats = [
  { label: 'Allocated', value: '16 TB', tone: 'text-slate-900 dark:text-slate-100' },
  { label: 'Used', value: '14.3 TB', tone: 'text-amber-600 dark:text-amber-300' },
  { label: 'Remaining', value: '1.7 TB', tone: 'text-emerald-600 dark:text-emerald-400' },
]

export default function DepartmentStorage() {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24 }} className="rounded-[28px] border border-slate-200/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">Storage Operations</p>
          <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Quota readiness and retention</h3>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-2 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
          <HardDrive size={16} />
        </div>
      </div>

      <div className="mt-6 space-y-3">
        {storageStats.map((item) => (
          <div key={item.label} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/70 px-3 py-3 dark:border-slate-700 dark:bg-slate-800/70">
            <span className="text-sm text-slate-600 dark:text-slate-300">{item.label}</span>
            <span className={`text-sm font-semibold ${item.tone}`}>{item.value}</span>
          </div>
        ))}
      </div>

      <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-300">
        <div className="flex items-center gap-2"><ShieldCheck size={16} /> Policy mode: retention and upload restrictions are UI placeholders for future automation.</div>
      </div>
    </motion.div>
  )
}
