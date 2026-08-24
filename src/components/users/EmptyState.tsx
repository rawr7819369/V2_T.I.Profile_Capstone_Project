import { PlusCircle, SearchX } from 'lucide-react'

interface EmptyStateProps {
  title: string
  description: string
  actionLabel?: string
}

export default function EmptyState({ title, description, actionLabel = 'Create user' }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[28px] border border-dashed border-slate-300 bg-white/70 px-6 py-16 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900/70">
      <div className="rounded-full bg-amber-100 p-4 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300">
        <SearchX size={24} />
      </div>
      <h3 className="mt-4 text-xl font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">{description}</p>
      <button type="button" className="mt-6 flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white dark:bg-slate-100 dark:text-slate-900">
        <PlusCircle size={16} /> {actionLabel}
      </button>
    </div>
  )
}
