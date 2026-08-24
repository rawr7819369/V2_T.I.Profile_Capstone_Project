import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

type SettingCardProps = {
  title: string
  subtitle?: string
  badge?: string
  children: ReactNode
  className?: string
}

export default function SettingCard({ title, subtitle, badge, children, className = '' }: SettingCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      className={`rounded-[28px] border border-slate-200/80 bg-white/80 p-5 shadow-[0_18px_60px_-24px_rgba(15,23,42,0.24)] backdrop-blur-xl dark:border-slate-700/80 dark:bg-slate-900/70 ${className}`}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
          {subtitle ? <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p> : null}
        </div>
        {badge ? (
          <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
            {badge}
          </span>
        ) : null}
      </div>
      {children}
    </motion.div>
  )
}
