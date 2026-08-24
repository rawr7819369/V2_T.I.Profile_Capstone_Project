import ChartCard from '../../components/super-admin/ChartCard'

const growthData = [
  { name: 'Jan', value: 24 },
  { name: 'Feb', value: 31 },
  { name: 'Mar', value: 38 },
  { name: 'Apr', value: 47 },
  { name: 'May', value: 55 },
  { name: 'Jun', value: 68 },
  { name: 'Jul', value: 74 },
]

export default function OrganizationStatistics() {
  return (
    <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
      <ChartCard title="Institution Growth" subtitle="User and document adoption trend" data={growthData} color="#f59e0b" />
      <div className="rounded-[28px] border border-slate-200/80 bg-white/80 p-4 shadow-[0_20px_60px_-20px_rgba(15,23,42,0.18)] backdrop-blur-xl">
        <h3 className="text-lg font-semibold text-slate-900">Operating Snapshot</h3>
        <p className="mt-1 text-sm text-slate-500">Executive metrics across the institution</p>
        <div className="mt-4 space-y-3">
          {[
            ['Approval Throughput', '89%', 'High'],
            ['Document Accuracy', '97.3%', 'Stable'],
            ['Pending Reviews', '134', 'Action'],
          ].map(([label, value, state]) => (
            <div key={label} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/70 px-3 py-3">
              <div>
                <p className="text-sm font-semibold text-slate-800">{label}</p>
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{state}</p>
              </div>
              <span className="text-sm font-semibold text-slate-900">{value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
