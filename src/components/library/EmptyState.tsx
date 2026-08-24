import { FolderOpen } from 'lucide-react'

interface EmptyStateProps {
  title: string
  description: string
  actionLabel?: string
  onAction?: () => void
}

export default function EmptyState({ title, description, actionLabel = 'Refresh', onAction }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[28px] border border-dashed border-slate-300/80 bg-white/80 px-8 py-16 text-center shadow-[0_24px_80px_rgba(15,23,42,0.08)]">
      <div className="rounded-3xl border border-yellow-200 bg-yellow-50 p-4 text-yellow-600 shadow-sm">
        <FolderOpen className="h-10 w-10" />
      </div>
      <h3 className="mt-6 text-xl font-semibold text-slate-900">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-6 text-slate-600">{description}</p>
      {onAction && (
        <button type="button" onClick={onAction} className="mt-6 rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700">
          {actionLabel}
        </button>
      )}
    </div>
  )
}
