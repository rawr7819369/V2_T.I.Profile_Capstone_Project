import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import type { LucideIcon } from 'lucide-react'

interface UserStatsCardProps {
  title: string
  value: number
  description: string
  icon: LucideIcon
  trend?: string
  accent: string
  onClick?: () => void
}

export default function UserStatsCard({ title, value, description, icon: Icon, trend, accent, onClick }: UserStatsCardProps) {
  const [displayValue, setDisplayValue] = useState(0)

  useEffect(() => {
    let frame = 0
    const duration = 800
    const startTime = performance.now()

    const step = (now: number) => {
      const progress = Math.min((now - startTime) / duration, 1)
      setDisplayValue(Math.round(value * progress))
      if (progress < 1) frame = window.requestAnimationFrame(step)
    }

    frame = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(frame)
  }, [value])

  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`w-full rounded-[24px] border border-slate-200/80 bg-white/75 p-4 text-left shadow-[0_18px_45px_-24px_rgba(15,23,42,0.28)] backdrop-blur-xl transition hover:-translate-y-0.5 hover:shadow-[0_22px_50px_-24px_rgba(15,23,42,0.3)] dark:border-slate-700 dark:bg-slate-900/75 dark:shadow-[0_18px_45px_-24px_rgba(2,6,23,0.65)] ${onClick ? 'cursor-pointer' : ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">{displayValue.toLocaleString()}</p>
        </div>
        <div className={`rounded-2xl p-2.5 ${accent}`}>
          <Icon size={18} />
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between text-sm">
        <span className="text-slate-600 dark:text-slate-300">{description}</span>
        {trend ? <span className="font-semibold text-slate-500 dark:text-slate-400">{trend}</span> : null}
      </div>
    </motion.button>
  )
}
