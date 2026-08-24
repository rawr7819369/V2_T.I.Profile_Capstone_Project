import type { LibraryRiskLevel, LibraryOcrStatus } from '../../types/library'

interface StatusBadgeProps {
  label: string
  tone?: 'default' | 'warning' | 'danger' | 'success' | 'info'
}

type StatusTone = NonNullable<StatusBadgeProps['tone']>

const toneClasses: Record<StatusTone, string> = {
  default: 'border-slate-200 bg-slate-100 text-slate-700',
  warning: 'border-amber-200 bg-amber-50 text-amber-700',
  danger: 'border-rose-200 bg-rose-50 text-rose-700',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  info: 'border-sky-200 bg-sky-50 text-sky-700',
}

export default function StatusBadge({ label, tone = 'default' }: StatusBadgeProps) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] ${toneClasses[tone]}`}>
      {label}
    </span>
  )
}

export function OcrStatusBadge({ status }: { status: LibraryOcrStatus }) {
  const tone = status === 'Ready' ? 'success' : status === 'Needs Review' ? 'warning' : 'info'
  return <StatusBadge label={status} tone={tone} />
}

export function RiskBadge({ level }: { level: LibraryRiskLevel }) {
  const tone = level === 'Critical' || level === 'High' ? 'danger' : level === 'Medium' ? 'warning' : 'info'
  return <StatusBadge label={level} tone={tone} />
}
