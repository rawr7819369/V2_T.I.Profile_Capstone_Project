interface ActivityItem {
  title: string
  description: string
  time: string
}

interface ActivityTimelineProps {
  items: ActivityItem[]
}

export default function ActivityTimeline({ items }: ActivityTimelineProps) {
  return (
    <div className="space-y-4">
      {items.map((item, index) => (
        <div key={`${item.title}-${item.time}`} className="flex gap-3">
          <div className="flex flex-col items-center">
            <div className="mt-1 h-3 w-3 rounded-full bg-amber-500" />
            {index < items.length - 1 ? <div className="mt-1 h-full w-px bg-slate-200 dark:bg-slate-700" /> : null}
          </div>
          <div className="flex-1 rounded-2xl border border-slate-200 bg-white/70 p-3 shadow-sm dark:border-slate-700 dark:bg-slate-800/90">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{item.title}</p>
              <p className="text-xs font-medium uppercase tracking-[0.24em] text-slate-400 dark:text-slate-300">{item.time}</p>
            </div>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">{item.description}</p>
          </div>
        </div>
      ))}
    </div>
  )
}
