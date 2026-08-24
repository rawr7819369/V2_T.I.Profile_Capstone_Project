interface BulkActionBarProps {
  selectedCount: number
  onActivate: () => void
  onSuspend: () => void
  onDelete: () => void
  onAssignRole: () => void
  onAssignDepartment: () => void
  onExport: () => void
}

export default function BulkActionBar({ selectedCount, onActivate, onSuspend, onDelete, onAssignRole, onAssignDepartment, onExport }: BulkActionBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-amber-200 bg-amber-50/90 p-3 shadow-sm dark:border-amber-500/30 dark:bg-amber-500/10">
      <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">{selectedCount} users selected</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onActivate} className="rounded-2xl border border-emerald-200 bg-white px-3 py-2 text-sm font-medium text-emerald-700 dark:border-emerald-500/30 dark:bg-slate-800 dark:text-emerald-300">Activate</button>
        <button type="button" onClick={onSuspend} className="rounded-2xl border border-rose-200 bg-white px-3 py-2 text-sm font-medium text-rose-700 dark:border-rose-500/30 dark:bg-slate-800 dark:text-rose-300">Suspend</button>
        <button type="button" onClick={onDelete} className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">Delete</button>
        <button type="button" onClick={onAssignRole} className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">Assign Role</button>
        <button type="button" onClick={onAssignDepartment} className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">Assign Department</button>
        <button type="button" onClick={onExport} className="rounded-2xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white dark:bg-slate-100 dark:text-slate-900">Export Selected</button>
      </div>
    </div>
  )
}
