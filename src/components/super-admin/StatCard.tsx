import { motion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'

interface StatCardProps {
  title: string
  value: string
  detail: string
  icon: React.ReactNode
  trend?: string
  accent?: 'amber' | 'slate' | 'emerald' | 'rose'
}

export default function StatCard({ title, value, detail, icon, trend, accent = 'amber' }: StatCardProps) {
  const accentStyles = {
    amber: 'from-amber-400/20 to-orange-500/10 text-amber-600',
    slate: 'from-slate-400/20 to-slate-500/10 text-slate-600',
    emerald: 'from-emerald-400/20 to-emerald-500/10 text-emerald-600',
    rose: 'from-rose-400/20 to-rose-500/10 text-rose-600',
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="rounded-[28px] border border-slate-200/80 bg-white/80 p-4 shadow-[0_20px_60px_-20px_rgba(15,23,42,0.18)] backdrop-blur-xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">{value}</p>
          <p className="mt-2 text-sm text-slate-500">{detail}</p>
        </div>
        <div className={`rounded-2xl bg-gradient-to-br p-2.5 ${accentStyles[accent]}`}>{icon}</div>
      </div>
      {trend && (
        <div className="mt-4 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-sm font-medium text-emerald-600">
          <ArrowUpRight size={14} />
          {trend}
        </div>
      )}
    </motion.div>
  )
}
