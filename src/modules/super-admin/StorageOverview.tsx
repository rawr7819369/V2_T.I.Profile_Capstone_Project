import { HardDrive, DatabaseZap, ShieldCheck } from 'lucide-react'

export default function StorageOverview() {
  return (
    <div className="rounded-[28px] border border-slate-200/80 bg-white/80 p-4 shadow-[0_20px_60px_-20px_rgba(15,23,42,0.18)] backdrop-blur-xl">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Storage Governance</h3>
          <p className="text-sm text-slate-500">Capacity health and retention posture</p>
        </div>
        <div className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-600">Healthy</div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Archive Capacity', value: '3.8 TB', icon: <HardDrive size={16} /> },
          { label: 'Active Storage', value: '2.82 TB', icon: <DatabaseZap size={16} /> },
          { label: 'Retention Alerts', value: '4', icon: <ShieldCheck size={16} /> },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
            <div className="flex items-center gap-2 text-amber-600">{item.icon}<span className="text-sm font-semibold">{item.label}</span></div>
            <p className="mt-2 text-2xl font-semibold text-slate-900">{item.value}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
