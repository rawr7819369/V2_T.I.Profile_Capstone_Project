import { Megaphone, CalendarRange, FileText } from 'lucide-react'

export default function AnnouncementOverview() {
  return (
    <div className="rounded-[28px] border border-slate-200/80 bg-white/80 p-4 shadow-[0_20px_60px_-20px_rgba(15,23,42,0.18)] backdrop-blur-xl">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Announcement Center</h3>
          <p className="text-sm text-slate-500">Institutional communication and planned releases</p>
        </div>
        <div className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-amber-600">Governance</div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Active', value: '14', icon: <Megaphone size={16} /> },
          { label: 'Scheduled', value: '6', icon: <CalendarRange size={16} /> },
          { label: 'Drafts', value: '3', icon: <FileText size={16} /> },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
            <div className="flex items-center gap-2 text-amber-600">{item.icon}<span className="text-sm font-semibold">{item.label}</span></div>
            <p className="mt-2 text-2xl font-semibold text-slate-900">{item.value}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {['Create Announcement', 'Schedule Announcement', 'View All'].map((label) => (
          <button key={label} type="button" className="rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-amber-300 hover:text-amber-600">
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}
