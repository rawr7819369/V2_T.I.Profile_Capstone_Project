import { Settings2 } from 'lucide-react'

export default function SearchSettings() {
  return (
    <div className="rounded-[24px] border border-slate-200/80 bg-white/80 p-4 shadow-sm backdrop-blur-xl">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-900">Search settings</p>
          <p className="text-xs text-slate-500">UI-only configuration for upcoming search behavior.</p>
        </div>
        <div className="rounded-2xl bg-yellow-50 p-2 text-yellow-600">
          <Settings2 className="h-4 w-4" />
        </div>
      </div>

      <div className="mt-4 space-y-3 text-sm text-slate-600">
        {[
          ['Default scope', 'All departments'],
          ['Search history', 'Retention enabled'],
          ['OCR search', 'Enabled'],
          ['Auto suggestions', 'On'],
          ['Highlight colors', 'Studio gold'],
          ['Result layout', 'List by default'],
        ].map(([label, value]) => (
          <div key={label} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/70 px-3 py-2">
            <span>{label}</span>
            <span className="font-semibold text-slate-800">{value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
