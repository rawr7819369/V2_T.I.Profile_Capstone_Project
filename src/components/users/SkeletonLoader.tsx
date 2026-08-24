export default function SkeletonLoader() {
  return (
    <div className="space-y-3 rounded-[28px] border border-slate-200/80 bg-white/80 p-4 shadow-sm">
      {[...Array(5)].map((_, index) => (
        <div key={index} className="animate-pulse rounded-2xl bg-slate-100 p-4">
          <div className="h-4 w-24 rounded bg-slate-200" />
          <div className="mt-3 h-3 w-full rounded bg-slate-200" />
          <div className="mt-2 h-3 w-3/4 rounded bg-slate-200" />
        </div>
      ))}
    </div>
  )
}
