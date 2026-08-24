import { motion } from 'framer-motion'

interface SystemStatusCardProps {
  title: string
  value: string
  badge: string
  progress: number
  accent: 'amber' | 'emerald' | 'rose' | 'slate'
}

export default function SystemStatusCard({ title, value, badge, progress, accent }: SystemStatusCardProps) {
  const accentClasses = {
    amber: 'text-amber-600',
    emerald: 'text-emerald-600',
    rose: 'text-rose-600',
    slate: 'text-slate-600',
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full overflow-hidden rounded-[22px] border border-slate-200/80 bg-white/80 p-4 shadow-[0_16px_40px_-16px_rgba(15,23,42,0.14)] backdrop-blur-xl"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1 pr-2">
          <p className="text-sm font-semibold text-slate-900">{title}</p>
          <p className="mt-1 text-sm leading-relaxed text-slate-500">{value}</p>
        </div>
        <span className={`shrink-0 rounded-full bg-slate-100 px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] ${accentClasses[accent]}`}>
          {badge}
        </span>
      </div>
      <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full ${accent === 'amber' ? 'bg-amber-500' : accent === 'emerald' ? 'bg-emerald-500' : accent === 'rose' ? 'bg-rose-500' : 'bg-slate-500'}`}
          style={{ width: `${progress}%` }}
        />
      </div>
    </motion.div>
  )
}
