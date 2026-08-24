import { Users2 } from 'lucide-react'

const users = [
  { name: 'Rhea Santos', role: 'System Administrator', status: 'Active' },
  { name: 'Miguel Bautista', role: 'Department Admin', status: 'Pending Review' },
  { name: 'Lia Cruz', role: 'Compliance Reviewer', status: 'Active' },
]

export default function UserOverview() {
  return (
    <div className="rounded-[28px] border border-slate-200/80 bg-white/80 p-4 shadow-[0_20px_60px_-20px_rgba(15,23,42,0.18)] backdrop-blur-xl">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">User Governance</h3>
          <p className="text-sm text-slate-500">Leadership access and important account states</p>
        </div>
        <div className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-amber-600">Priority</div>
      </div>
      <div className="space-y-3">
        {users.map((user) => (
          <div key={user.name} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-gradient-to-br from-amber-400/20 to-orange-500/10 p-2 text-amber-600">
                <Users2 size={16} />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">{user.name}</p>
                <p className="text-sm text-slate-500">{user.role}</p>
              </div>
            </div>
            <div className={`rounded-full px-2.5 py-1 text-xs font-semibold ${user.status === 'Active' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
              {user.status}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
