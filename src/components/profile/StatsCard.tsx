interface StatsCardProps {
  label: string
  value: string
  hint: string
  tone?: 'amber' | 'slate'
}

export default function StatsCard({ label, value, hint, tone = 'slate' }: StatsCardProps) {
  const toneClass = tone === 'amber' ? 'bg-amber-50 text-amber-900' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'

  return (
    <div className={`rounded-2xl border border-white/60 p-4 shadow-sm ${toneClass}`}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.28em] opacity-70">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
      <p className="mt-1 text-sm opacity-70">{hint}</p>
    </div>
  )
}
