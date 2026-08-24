interface EmptyStateProps {
  title: string
  description: string
}

export default function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <div className="rounded-[24px] border border-dashed border-slate-300 bg-white/60 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
      <p className="font-semibold text-slate-700 dark:text-slate-100">{title}</p>
      <p className="mt-2">{description}</p>
    </div>
  )
}
