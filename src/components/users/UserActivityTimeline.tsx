interface ActivityItem {
  date: string
  user: string
  action: string
  module: string
  ip: string
  device: string
}

interface UserActivityTimelineProps {
  items: ActivityItem[]
}

export default function UserActivityTimeline({ items }: UserActivityTimelineProps) {
  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <div key={`${item.user}-${index}`} className="rounded-[22px] border border-slate-200 bg-white/80 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">{item.user}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">{item.action}</p>
            </div>
            <div className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">{item.module}</div>
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-500 dark:text-slate-400">
            <span>{item.date}</span>
            <span>{item.ip}</span>
            <span>{item.device}</span>
          </div>
        </div>
      ))}
    </div>
  )
}
