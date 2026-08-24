import { motion } from 'framer-motion'
import { Archive, HardDrive, ShieldCheck } from 'lucide-react'

export default function StorageUsage() {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="rounded-[28px] border border-slate-200 bg-white/80 p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900/80 dark:shadow-slate-950/30">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-amber-100 p-3 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
            <HardDrive className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Active Capacity</p>
            <p className="text-xl font-semibold text-slate-900 dark:text-slate-100">82% available</p>
          </div>
        </div>
        <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">Built to support growth across departments and institutional archives.</p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay: 0.04 }} className="rounded-[28px] border border-slate-200 bg-white/80 p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900/80 dark:shadow-slate-950/30">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-sky-100 p-3 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
            <Archive className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Auto Archive</p>
            <p className="text-xl font-semibold text-slate-900 dark:text-slate-100">180 days</p>
          </div>
        </div>
        <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">Inactive records can be archived automatically for compliance and retention.</p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay: 0.08 }} className="rounded-[28px] border border-slate-200 bg-white/80 p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900/80 dark:shadow-slate-950/30">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-emerald-100 p-3 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Security Layer</p>
            <p className="text-xl font-semibold text-slate-900 dark:text-slate-100">Protected</p>
          </div>
        </div>
        <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">Ready for future cloud storage policies, audit logs, and approval workflows.</p>
      </motion.div>
    </div>
  )
}
