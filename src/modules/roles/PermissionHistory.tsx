interface PermissionHistoryProps {
  history: Array<{ id: string; action: string; actor: string; timestamp: string }>
}

export default function PermissionHistory({ history }: PermissionHistoryProps) {
  return (
    <div className="rounded-[28px] border border-slate-200/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Permission History</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Latest governance updates</p>
        </div>
        <div className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">UI only</div>
      </div>

      <div className="mt-4 space-y-3">
        {history.map((item) => (
          <div key={item.id} className="rounded-[20px] border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/70">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{item.action}</p>
            <div className="mt-1 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{item.actor}</span>
              <span>{item.timestamp}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
