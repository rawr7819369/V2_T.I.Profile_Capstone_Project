import { History } from 'lucide-react'

interface SearchHistoryProps {
  items: Array<{
    term: string
    date: string
    count: number
    duration: string
  }>
}

export default function SearchHistory({ items }: SearchHistoryProps) {
  return (
    <div className="rounded-[24px] border border-slate-200/80 bg-white/80 p-4 shadow-sm backdrop-blur-xl">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-900">Search history</p>
          <p className="text-xs text-slate-500">Recently run searches and result counts.</p>
        </div>
        <div className="rounded-2xl bg-yellow-50 p-2 text-yellow-600">
          <History className="h-4 w-4" />
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {items.map((item) => (
          <div key={item.term} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/70 px-3 py-3">
            <div>
              <p className="text-sm font-semibold text-slate-800">{item.term}</p>
              <p className="text-xs text-slate-500">{item.date} • {item.count} results</p>
            </div>
            <div className="text-sm font-medium text-slate-600">{item.duration}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
