interface PermissionSwitchProps {
  label: string
  description: string
  enabled: boolean
  onToggle: () => void
}

export default function PermissionSwitch({ label, description, enabled, onToggle }: PermissionSwitchProps) {
  return (
    <label className="flex cursor-pointer items-center justify-between rounded-[20px] border border-slate-200/80 bg-slate-50/70 px-4 py-3 transition hover:bg-slate-100/70 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:bg-slate-700/70">
      <div>
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{label}</p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
      </div>
      <button type="button" onClick={onToggle} className={`relative h-7 w-12 rounded-full transition ${enabled ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`} aria-label={`Toggle ${label}`}>
        <span className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-white transition ${enabled ? 'translate-x-5' : 'translate-x-0'}`} />
      </button>
    </label>
  )
}
