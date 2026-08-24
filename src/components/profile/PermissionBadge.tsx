interface PermissionBadgeProps {
  label: string
}

export default function PermissionBadge({ label }: PermissionBadgeProps) {
  return (
    <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-sm font-medium text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-300">
      {label}
    </span>
  )
}
