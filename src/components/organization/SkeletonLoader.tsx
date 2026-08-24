export default function SkeletonLoader() {
  return (
    <div className="space-y-4">
      <div className="h-24 animate-pulse rounded-[24px] bg-slate-200/70" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="h-40 animate-pulse rounded-[24px] bg-slate-200/70" />
        <div className="h-40 animate-pulse rounded-[24px] bg-slate-200/70" />
      </div>
    </div>
  )
}
