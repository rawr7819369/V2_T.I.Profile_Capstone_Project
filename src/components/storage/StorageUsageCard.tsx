import { motion } from 'framer-motion'
import { HardDrive } from 'lucide-react'

interface StorageUsageCardProps {
  used: number
  capacity: number
  lastUpdated: string
}

export default function StorageUsageCard({ used, capacity, lastUpdated }: StorageUsageCardProps) {
  const percent = Math.min(100, Math.round((used / capacity) * 100))
  const radius = 54
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (percent / 100) * circumference

  return (
    <div className="overflow-hidden rounded-[32px] border border-slate-200/80 bg-[linear-gradient(135deg,_rgba(255,255,255,0.98),_rgba(254,249,195,0.82))] p-6 shadow-[0_24px_80px_-25px_rgba(15,23,42,0.2)] backdrop-blur dark:border-slate-700 dark:bg-[linear-gradient(135deg,_rgba(15,23,42,0.98),_rgba(30,41,59,0.92))] dark:shadow-slate-950/40">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-yellow-100 p-3 text-yellow-700">
            <HardDrive className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-yellow-600">Storage usage</p>
            <h2 className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-100">{used.toFixed(1)} GB used</h2>
          </div>
        </div>
        <div className="rounded-full border border-slate-200 bg-white/80 px-3 py-1 text-sm text-slate-500 shadow-sm dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
          Updated {lastUpdated}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:items-center">
        <div className="flex justify-center">
          <motion.div initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.45 }} className="relative flex h-44 w-44 items-center justify-center rounded-full bg-slate-50 dark:bg-slate-800/80">
            <svg viewBox="0 0 140 140" className="h-40 w-40 -rotate-90">
              <circle cx="70" cy="70" r={radius} stroke="#e2e8f0" strokeWidth="14" fill="none" />
              <motion.circle cx="70" cy="70" r={radius} stroke="#facc15" strokeWidth="14" fill="none" strokeLinecap="round" strokeDasharray={circumference} initial={{ strokeDashoffset: circumference }} animate={{ strokeDashoffset: offset }} transition={{ duration: 0.8, ease: 'easeOut' }} />
            </svg>
            <div className="absolute text-center">
              <p className="text-3xl font-semibold text-slate-900 dark:text-slate-100">{percent}%</p>
              <p className="text-sm text-slate-500 dark:text-slate-300">used</p>
            </div>
          </motion.div>
        </div>

        <div className="space-y-4">
          <div className="rounded-[24px] border border-slate-200 bg-white/70 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800/70">
            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Storage used</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">{used.toFixed(1)} GB / {capacity} GB</p>
            <div className="mt-4 h-2 rounded-full bg-slate-200 dark:bg-slate-700">
              <motion.div initial={{ width: 0 }} animate={{ width: `${percent}%` }} transition={{ duration: 0.8 }} className="h-2 rounded-full bg-yellow-400" />
            </div>
          </div>
          <div className="rounded-[24px] border border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
            <span className="font-semibold text-slate-800 dark:text-slate-100">{(capacity - used).toFixed(1)} GB available</span> for more institutional documents, approvals, and archive content.
          </div>
        </div>
      </div>
    </div>
  )
}
