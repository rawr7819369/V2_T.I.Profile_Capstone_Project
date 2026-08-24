import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

interface OCRStatCardProps {
  title: string
  value: string
  trend: string
  icon: ReactNode
  accent?: string
}

export default function OCRStatCard({ title, value, trend, icon, accent = 'bg-yellow-400/15 text-yellow-600' }: OCRStatCardProps) {
  return (
    <motion.div
      whileHover={{ y: -3, scale: 1.01 }}
      className="rounded-[24px] border border-yellow-500/20 bg-white p-4 shadow-[0_18px_45px_rgba(15,23,42,0.10)] dark:border-slate-800 dark:bg-slate-950/95"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">{title}</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-white">{value}</p>
        </div>
        <div className={`rounded-2xl p-2 ${accent}`}>{icon}</div>
      </div>
      <p className="mt-3 text-sm font-medium text-emerald-600 dark:text-emerald-400">{trend}</p>
    </motion.div>
  )
}
