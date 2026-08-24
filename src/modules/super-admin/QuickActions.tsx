import { ArrowRight, Building2, FileBarChart2, Megaphone, ShieldCheck, Settings2, UserPlus } from 'lucide-react'

const actions = [
  { label: 'Create User', icon: UserPlus },
  { label: 'Create Department', icon: Building2 },
  { label: 'Manage Roles', icon: ShieldCheck },
  { label: 'Publish Announcement', icon: Megaphone },
  { label: 'Generate Report', icon: FileBarChart2 },
  { label: 'Open Settings', icon: Settings2 },
]

export default function QuickActions() {
  return (
    <div className="rounded-[28px] border border-slate-200/80 bg-white/80 p-4 shadow-[0_20px_60px_-20px_rgba(15,23,42,0.18)] backdrop-blur-xl">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Quick Actions</h3>
          <p className="text-sm text-slate-500">Instant access to key governance functions</p>
        </div>
        <div className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-amber-600">Shortcut</div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {actions.map((action) => {
          const Icon = action.icon
          return (
            <button key={action.label} type="button" className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-3 text-left transition hover:border-amber-300 hover:bg-white">
              <div className="flex items-center gap-2">
                <span className="rounded-2xl bg-amber-50 p-2 text-amber-600"><Icon size={16} /></span>
                <span className="text-sm font-semibold text-slate-800">{action.label}</span>
              </div>
              <ArrowRight size={15} className="text-slate-400" />
            </button>
          )
        })}
      </div>
    </div>
  )
}
