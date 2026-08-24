import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { useTheme } from './ThemeContext'

interface QuickActionButtonProps {
  icon: ReactNode
  label: string
  description: string
  isDark?: boolean
}

export default function QuickActionButton({ icon, label, description, isDark: propIsDark = false }: QuickActionButtonProps) {
  const { isDark: themeIsDark } = useTheme()
  const isDark = propIsDark || themeIsDark
  return (
    <motion.button
      whileHover={{ y: -2, scale: 1.01 }}
      type="button"
      className={`flex items-center gap-3 rounded-[22px] border p-3 text-left shadow-sm transition ${isDark ? 'border-slate-700 bg-slate-800/80 text-slate-100 hover:border-yellow-400' : 'border-slate-200 bg-white/80 text-slate-800 hover:border-yellow-300'}`}
    >
      <div className="rounded-2xl bg-yellow-400/15 p-2 text-yellow-600">{icon}</div>
      <div>
        <p className={`text-sm font-semibold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>{label}</p>
        <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{description}</p>
      </div>
    </motion.button>
  )
}
