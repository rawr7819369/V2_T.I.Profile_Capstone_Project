import { BrainCircuit, Sparkles } from 'lucide-react'

export default function SearchInsights() {
  return (
    <div className="rounded-[24px] border border-slate-200/80 bg-white/80 p-4 shadow-sm backdrop-blur-xl">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-900">Search insights</p>
          <p className="text-xs text-slate-500">Prepared for future AI-powered recommendations.</p>
        </div>
        <div className="rounded-2xl bg-yellow-50 p-2 text-yellow-600">
          <BrainCircuit className="h-4 w-4" />
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {[
          { title: 'Recommended documents', detail: 'Related to current department policy' },
          { title: 'Frequently accessed files', detail: 'Most requested by registrar staff' },
          { title: 'Smart recommendations', detail: 'Suggest keywords and similar memos' },
        ].map((item) => (
          <div key={item.title} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <Sparkles className="h-4 w-4 text-yellow-500" />
              {item.title}
            </div>
            <p className="mt-1 text-xs text-slate-500">{item.detail}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
