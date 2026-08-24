import { BadgeCheck, Filter, Sparkles } from 'lucide-react'

interface SearchFilterPanelProps {
  activeFilters: string[]
  onToggleFilter: (value: string) => void
}

const filters = ['OCR', 'Favorites', 'Shared', 'Archived', 'Version 3+', 'Confidential']

export default function SearchFilterPanel({ activeFilters, onToggleFilter }: SearchFilterPanelProps) {
  return (
    <div className="rounded-[24px] border border-slate-200/80 bg-white/80 p-4 shadow-sm backdrop-blur-xl">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-900">Smart filters</p>
          <p className="text-xs text-slate-500">Tailor your search to the right files.</p>
        </div>
        <div className="rounded-2xl bg-yellow-50 p-2 text-yellow-600">
          <Filter className="h-4 w-4" />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {filters.map((filter) => {
          const active = activeFilters.includes(filter)
          return (
            <button
              key={filter}
              type="button"
              onClick={() => onToggleFilter(filter)}
              className={`rounded-full border px-3 py-2 text-sm transition ${active ? 'border-yellow-400 bg-yellow-100 text-slate-900' : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-yellow-200 hover:bg-yellow-50'}`}
            >
              {filter}
            </button>
          )
        })}
      </div>

      <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-3">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
          <Sparkles className="h-4 w-4 text-yellow-500" />
          Intelligent filter builder
        </div>
        <p className="mt-1 text-xs text-slate-500">Combine metadata, OCR state, tags, labels, and retention rules for complex searches.</p>
        <div className="mt-3 flex items-center gap-2 text-sm text-slate-600">
          <BadgeCheck className="h-4 w-4 text-emerald-500" />
          Ready for future search engine integration
        </div>
      </div>
    </div>
  )
}
