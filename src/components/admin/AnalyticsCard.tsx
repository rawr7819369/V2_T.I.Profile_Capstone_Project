import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { useTheme } from './ThemeContext'

interface AnalyticsCardProps {
  title: string
  value: string
  trend: string
  icon: ReactNode
  accent?: string
  isDark?: boolean
}

export default function AnalyticsCard({ title, value, trend, icon, accent = 'bg-yellow-400/15 text-yellow-600', isDark: propIsDark = false }: AnalyticsCardProps) {
  const { isDark: themeIsDark } = useTheme()
  const isDark = propIsDark || themeIsDark
  return (
    <motion.div
      whileHover={{ y: -3, scale: 1.01 }}
      className={`rounded-[24px] border p-4 shadow-sm ${isDark ? 'border-slate-700 bg-slate-800/80 text-slate-100' : 'border-slate-200 bg-white/80 text-slate-900'}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{title}</p>
          <p className={`mt-2 text-2xl font-semibold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>{value}</p>
        </div>
        <div className={`rounded-2xl p-2 ${accent}`}>{icon}</div>
      </div>
      <p className={`mt-3 text-sm font-medium ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>{trend}</p>
    </motion.div>
  )
}
