import { FileBarChart2, ArrowRight } from 'lucide-react'

export default function ReportsOverview() {
  return (
    <div className="rounded-[28px] border border-slate-200/80 bg-white/80 p-4 shadow-[0_20px_60px_-20px_rgba(15,23,42,0.18)] backdrop-blur-xl">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Reports & Insights</h3>
          <p className="text-sm text-slate-500">Institution-level reporting dashboards for decision-makers</p>
        </div>
        <div className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-amber-600">Executive</div>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {[
          ['Monthly Report', 'High'],
          ['Compliance Summary', 'Ready'],
          ['Storage Trend', 'Weekly'],
        ].map(([label, state]) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
            <div className="flex items-center gap-2 text-amber-600">
              <FileBarChart2 size={16} />
              <span className="text-sm font-semibold">{label}</span>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-sm text-slate-500">{state}</span>
              <button type="button" className="rounded-full p-2 text-slate-600 transition hover:bg-white hover:text-amber-600">
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
