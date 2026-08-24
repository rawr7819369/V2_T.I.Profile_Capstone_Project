interface OCRTimelineProps {
  items: Array<{ title: string; detail: string }>
}

export default function OCRTimeline({ items }: OCRTimelineProps) {
  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <div key={item.title} className="flex gap-3">
          <div className="flex flex-col items-center">
            <div className="mt-1 h-3 w-3 rounded-full bg-yellow-400" />
            {index < items.length - 1 && <div className="mt-1 h-full w-px bg-slate-200" />}
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-3">
            <p className="text-sm font-semibold text-slate-900">{item.title}</p>
            <p className="mt-1 text-sm text-slate-600">{item.detail}</p>
          </div>
        </div>
      ))}
    </div>
  )
}
