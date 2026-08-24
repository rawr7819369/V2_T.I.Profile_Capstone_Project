interface OCRBadgeProps {
  status: string
}

export default function OCRBadge({ status }: OCRBadgeProps) {
  const tone = status === 'Processed' ? 'bg-emerald-500/10 text-emerald-700' : 'bg-amber-500/10 text-amber-700'

  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>{status}</span>
}
