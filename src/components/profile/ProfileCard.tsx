import { motion } from 'framer-motion'

interface ProfileCardProps {
  title: string
  subtitle?: string
  children: React.ReactNode
  accent?: 'amber' | 'slate'
}

export default function ProfileCard({ title, subtitle, children, accent = 'slate' }: ProfileCardProps) {
  const accentClass = accent === 'amber'
    ? 'border-amber-300/70 bg-amber-50/90 dark:border-amber-400/20 dark:bg-slate-900/80'
    : 'border-slate-200/70 bg-white/80 dark:border-slate-700/80 dark:bg-slate-900/80'

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className={`rounded-[28px] border p-5 shadow-[0_20px_50px_-26px_rgba(15,23,42,0.25)] backdrop-blur-xl ${accentClass}`}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
          {subtitle ? <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">{subtitle}</p> : null}
        </div>
      </div>
      {children}
    </motion.section>
  )
}
