import { ArrowRight, FileText, HardDrive, Users } from 'lucide-react'

interface DepartmentCardProps {
  name: string
  users: number
  admin: string
  storage: string
  documents: number
  status: string
}

export default function DepartmentCard({ name, users, admin, storage, documents, status }: DepartmentCardProps) {
  const statusClasses = {
    Stable: 'bg-emerald-50 text-emerald-700',
    Optimized: 'bg-sky-50 text-sky-700',
    Healthy: 'bg-amber-50 text-amber-700',
  }[status] ?? 'bg-slate-100 text-slate-700'

  return (
    <div className="rounded-[24px] border border-slate-200/80 bg-white/80 p-4 shadow-[0_12px_30px_-18px_rgba(15,23,42,0.2)] backdrop-blur-xl">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold text-slate-900">{name}</h3>
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClasses}`}>{status}</span>
          </div>
          <p className="mt-1 text-sm text-slate-500">{admin}</p>
        </div>

        <div className="grid flex-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-slate-50 px-3 py-2">
            <div className="flex items-center gap-2 text-slate-400">
              <Users size={14} />
              <p className="text-[11px] uppercase tracking-[0.2em]">Users</p>
            </div>
            <p className="mt-1 text-base font-semibold text-slate-900">{users}</p>
          </div>

          <div className="rounded-2xl bg-slate-50 px-3 py-2">
            <div className="flex items-center gap-2 text-slate-400">
              <FileText size={14} />
              <p className="text-[11px] uppercase tracking-[0.2em]">Documents</p>
            </div>
            <p className="mt-1 text-base font-semibold text-slate-900">{documents}</p>
          </div>

          <div className="rounded-2xl bg-slate-50 px-3 py-2">
            <div className="flex items-center gap-2 text-slate-400">
              <HardDrive size={14} />
              <p className="text-[11px] uppercase tracking-[0.2em]">Storage</p>
            </div>
            <p className="mt-1 text-base font-semibold text-slate-900">{storage}</p>
          </div>
        </div>

        <button type="button" className="inline-flex items-center justify-center gap-1 rounded-full border border-slate-200 bg-slate-900 px-3 py-2 text-sm font-semibold text-white transition hover:bg-slate-800">
          View Department <ArrowRight size={14} />
        </button>
      </div>
    </div>
  )
}
