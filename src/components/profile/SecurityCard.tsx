interface SecurityCardProps {
  title: string
  value: string
  detail: string
  icon: React.ReactNode
}

export default function SecurityCard({ title, value, detail, icon }: SecurityCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white/70 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800/90">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-100">{title}</p>
          <p className="mt-2 text-xl font-semibold text-slate-900 dark:text-slate-50">{value}</p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">{detail}</p>
        </div>
        <div className="rounded-2xl bg-amber-50 p-2 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300">{icon}</div>
      </div>
    </div>
  )
}
