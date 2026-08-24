import { Mail, Phone, ShieldCheck } from 'lucide-react'
import type { DepartmentAdmin } from '../../types/department'

interface DepartmentAdminCardProps {
  admin: DepartmentAdmin
}

export default function DepartmentAdminCard({ admin }: DepartmentAdminCardProps) {
  return (
    <div className="rounded-[24px] border border-slate-200/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <img src={admin.avatar} alt={admin.name} className="h-12 w-12 rounded-full object-cover" />
          <div>
            <p className="font-semibold text-slate-900 dark:text-slate-100">{admin.name}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">{admin.department}</p>
          </div>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${admin.status === 'Active' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300' : admin.status === 'Pending' ? 'bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300' : 'bg-rose-100 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300'}`}>
          {admin.status}
        </span>
      </div>

      <div className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300">
        <div className="flex items-center gap-2"><Mail size={15} /> {admin.email}</div>
        <div className="flex items-center gap-2"><Phone size={15} /> {admin.phone}</div>
        <div className="flex items-center gap-2"><ShieldCheck size={15} /> {admin.role}</div>
      </div>

      <div className="mt-4 flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800/70">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Last Login</p>
          <p className="font-semibold text-slate-700 dark:text-slate-200">{admin.lastLogin}</p>
        </div>
        <button type="button" className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 dark:border-slate-600 dark:bg-slate-800/90 dark:text-slate-100 dark:hover:bg-slate-700 dark:hover:text-white">
          View Profile
        </button>
      </div>
    </div>
  )
}
