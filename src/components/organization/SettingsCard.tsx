import { motion } from 'framer-motion'
import type { ElementType, ReactNode } from 'react'

interface SettingsCardProps {
  title: string
  subtitle: string
  icon?: ElementType
  children: ReactNode
  action?: ReactNode
  accent?: string
  isDark?: boolean
}

export default function SettingsCard({ title, subtitle, icon: Icon, children, action, accent = 'from-amber-400/25 to-orange-500/10', isDark = false }: SettingsCardProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className={`overflow-hidden rounded-[28px] border shadow-[0_24px_80px_-36px_rgba(15,23,42,0.28)] backdrop-blur-xl ${isDark ? 'border-slate-800/80 bg-slate-900/80' : 'border-slate-200/80 bg-white/85'}`}
    >
      <div className={`border-b px-5 py-4 sm:px-6 ${isDark ? 'border-slate-800/80' : 'border-slate-200/80'}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            {Icon ? (
              <div className={`mt-0.5 rounded-2xl bg-gradient-to-br p-2.5 ${accent} ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                <Icon size={18} />
              </div>
            ) : null}
            <div>
              <h3 className={`text-base font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{title}</h3>
              <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{subtitle}</p>
            </div>
          </div>
          {action ? <div>{action}</div> : null}
        </div>
      </div>
      <div className="px-5 py-5 sm:px-6">{children}</div>
    </motion.section>
  )
}
