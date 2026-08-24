import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { useTheme } from './ThemeContext'

interface DashboardCardProps {
  title: string
  subtitle?: string
  icon?: ReactNode
  children: ReactNode
  className?: string
  isDark?: boolean
}

export default function DashboardCard({ title, subtitle, icon, children, className = '', isDark: propIsDark = false }: DashboardCardProps) {
  const { isDark: themeIsDark } = useTheme()
  const isDark = propIsDark || themeIsDark
  return (
    <motion.section
      whileHover={{ y: -4, scale: 1.01 }}
      transition={{ type: 'spring', stiffness: 240, damping: 18 }}
      className={`rounded-[28px] border p-5 backdrop-blur-xl ${isDark ? 'border-slate-700 bg-slate-900/90 text-slate-100 shadow-[0_20px_60px_rgba(2,6,23,0.40)]' : 'border-slate-200 bg-white/80 text-slate-900 shadow-[0_20px_60px_rgba(15,23,42,0.06)]'} ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className={`text-lg font-semibold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>{title}</h3>
          {subtitle && <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{subtitle}</p>}
        </div>
        {icon && <div className="rounded-2xl bg-yellow-400/15 p-2 text-yellow-600">{icon}</div>}
      </div>
      <div className="mt-4">{children}</div>
    </motion.section>
  )
}
