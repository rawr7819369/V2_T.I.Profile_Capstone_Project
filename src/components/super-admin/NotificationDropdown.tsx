import { BellRing } from 'lucide-react'

const notifications = [
  { title: 'Security review pending', detail: '3 admin sessions need approval', tag: 'Priority' },
  { title: 'Backup complete', detail: 'Archive restored from last snapshot', tag: 'Completed' },
  { title: 'License renews soon', detail: 'Institution license expires in 9 days', tag: 'Notice' },
]

export default function NotificationDropdown() {
  return (
    <div className="rounded-[24px] border border-slate-200/80 bg-white/90 p-3 shadow-2xl backdrop-blur-xl">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-900">Notifications</p>
          <p className="text-xs text-slate-500">Executive alerts and governance updates</p>
        </div>
        <div className="rounded-full bg-amber-50 p-2 text-amber-600">
          <BellRing size={15} />
        </div>
      </div>
      <div className="space-y-2">
        {notifications.map((item) => (
          <div key={item.title} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-800">{item.title}</p>
              <span className="rounded-full bg-amber-50 px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-600">{item.tag}</span>
            </div>
            <p className="mt-1 text-sm text-slate-500">{item.detail}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
