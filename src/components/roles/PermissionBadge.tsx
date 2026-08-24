interface PermissionBadgeProps {
  enabled: boolean
}

export default function PermissionBadge({ enabled }: PermissionBadgeProps) {
  return (
    <div className={`mx-auto inline-flex min-w-16 items-center justify-center rounded-full px-2.5 py-1 text-xs font-semibold ${enabled ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>
      {enabled ? '✓' : '—'}
    </div>
  )
}
