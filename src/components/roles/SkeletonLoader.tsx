export default function SkeletonLoader() {
  return (
    <div className="grid gap-4 xl:grid-cols-3">
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="animate-pulse rounded-[28px] border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/70">
          <div className="h-10 w-10 rounded-2xl bg-slate-200 dark:bg-slate-700" />
          <div className="mt-4 h-4 w-28 rounded-full bg-slate-200 dark:bg-slate-700" />
          <div className="mt-3 h-3 w-full rounded-full bg-slate-200 dark:bg-slate-700" />
          <div className="mt-2 h-3 w-5/6 rounded-full bg-slate-200 dark:bg-slate-700" />
          <div className="mt-5 space-y-2">
            <div className="h-3 w-full rounded-full bg-slate-200 dark:bg-slate-700" />
            <div className="h-3 w-4/5 rounded-full bg-slate-200 dark:bg-slate-700" />
            <div className="h-3 w-3/5 rounded-full bg-slate-200 dark:bg-slate-700" />
          </div>
        </div>
      ))}
    </div>
  )
}
