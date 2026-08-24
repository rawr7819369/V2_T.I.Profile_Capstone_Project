interface TagChipProps {
  label: string
}

export default function TagChip({ label }: TagChipProps) {
  return <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">{label}</span>
}
