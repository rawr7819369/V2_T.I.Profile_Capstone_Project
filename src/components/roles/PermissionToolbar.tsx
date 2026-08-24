import { Search } from 'lucide-react'

interface PermissionToolbarProps {
  value: string
  onChange: (value: string) => void
}

export default function PermissionToolbar({ value, onChange }: PermissionToolbarProps) {
  return (
    <div className="rounded-[28px] border border-slate-200/80 bg-white/70 p-3 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-2 dark:border-slate-700 dark:bg-slate-800/70">
          <Search size={16} className="text-slate-400" />
          <input
            value={value}
            onChange={(event) => onChange(event.target.value)}
            aria-label="Search permissions, roles, or users"
            placeholder="Search by role, permission, or user"
            className="w-full bg-transparent text-sm outline-none dark:text-slate-100 sm:w-80"
          />
        </div>
      </div>
    </div>
  )
}
