import { BarChart3 } from 'lucide-react'

export default function SearchAnalytics() {
  return (
    <div className="rounded-[24px] border border-slate-200/80 bg-white/80 p-4 shadow-sm backdrop-blur-xl">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-900">Search analytics</p>
          <p className="text-xs text-slate-500">A live summary of search performance and patterns.</p>
        </div>
        <div className="rounded-2xl bg-yellow-50 p-2 text-yellow-600">
          <BarChart3 className="h-4 w-4" />
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Fastest query', value: '0.6s', detail: 'OCR-assisted lookup' },
          { label: 'Relevance', value: '93%', detail: 'Top matching results' },
          { label: 'Saved items', value: '12', detail: 'Pinned to dashboard' },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3">
            <p className="text-sm font-semibold text-slate-900">{item.value}</p>
            <p className="mt-1 text-xs text-slate-500">{item.label}</p>
            <p className="mt-1 text-xs text-slate-400">{item.detail}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
