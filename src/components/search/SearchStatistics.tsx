interface SearchStatisticsProps {
  label: string
  value: string
  detail: string
}

export default function SearchStatistics({ label, value, detail }: SearchStatisticsProps) {
  return (
    <div className="rounded-[22px] border border-slate-200/80 bg-white/80 p-4 shadow-sm backdrop-blur-xl">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{detail}</p>
    </div>
  )
}
