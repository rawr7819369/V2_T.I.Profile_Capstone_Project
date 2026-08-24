import { motion } from 'framer-motion'
import { HardDrive, TrendingUp } from 'lucide-react'

interface StorageSummaryCardProps {
  used: number
  available: number
  percentUsed: number
}

export default function StorageSummaryCard({ used, available, percentUsed }: StorageSummaryCardProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.05 }}
      className="overflow-hidden rounded-[32px] border border-slate-200/80 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 p-6 text-white shadow-[0_30px_90px_-30px_rgba(15,23,42,0.35)] dark:border-slate-700/70 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 dark:shadow-slate-950/45"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-300">Institution Storage</p>
          <h2 className="mt-2 text-2xl font-semibold dark:text-slate-100">Secure, scalable, and monitored</h2>
        </div>
        <div className="rounded-2xl bg-white/10 p-3 backdrop-blur-sm">
          <HardDrive size={24} className="text-amber-300" />
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <div className="flex items-end justify-between">
            <div>
              <p className="text-sm text-slate-300">Used</p>
              <p className="mt-2 text-4xl font-semibold sm:text-5xl">{used} GB</p>
            </div>
            <div className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-sm font-medium text-amber-300">
              {percentUsed}% Used
            </div>
          </div>

          <div className="mt-5 h-3 overflow-hidden rounded-full bg-white/10">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${percentUsed}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="h-full rounded-full bg-gradient-to-r from-amber-300 to-yellow-400"
            />
          </div>

          <div className="mt-4 flex items-center gap-2 text-sm text-slate-300">
            <TrendingUp size={16} className="text-amber-300" />
            <span>Usage growth trend is steady for the current academic cycle.</span>
          </div>
        </div>

        <div className="rounded-[24px] border border-white/10 bg-white/10 p-5 backdrop-blur-sm dark:border-slate-700/50 dark:bg-slate-800/30">
          <p className="text-sm text-slate-300">Available</p>
          <p className="mt-2 text-4xl font-semibold">{available} GB</p>
          <p className="mt-4 text-sm leading-6 text-slate-300">Daily retention, archive policies, and storage threshold alerts are all prepared for future cloud integration.</p>
        </div>
      </div>
    </motion.section>
  )
}
