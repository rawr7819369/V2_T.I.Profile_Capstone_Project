type ProgressRingProps = {
  value: number
  label: string
  tone?: 'amber' | 'slate' | 'emerald'
}

export default function ProgressRing({ value, label, tone = 'amber' }: ProgressRingProps) {
  const colorMap = {
    amber: 'stroke-amber-500',
    slate: 'stroke-slate-700',
    emerald: 'stroke-emerald-500',
  }

  const radius = 34
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (value / 100) * circumference

  return (
    <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
      <svg width="96" height="96" viewBox="0 0 100 100" className="-rotate-90">
        <circle cx="50" cy="50" r={radius} stroke="#e2e8f0" strokeWidth="10" fill="none" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          strokeWidth="10"
          fill="none"
          strokeLinecap="round"
          className={colorMap[tone]}
          style={{ strokeDasharray: circumference, strokeDashoffset: offset }}
        />
      </svg>
      <p className="mt-2 text-2xl font-semibold text-slate-900">{value}%</p>
      <p className="text-sm text-slate-500">{label}</p>
    </div>
  )
}
