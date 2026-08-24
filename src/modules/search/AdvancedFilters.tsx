import { SearchCheck, SlidersHorizontal } from 'lucide-react'

interface AdvancedFiltersProps {
  activeFilters: string[]
  onToggleFilter: (value: string) => void
}

const options = ['Department', 'User', 'OCR Status', 'Favorites', 'Shared', 'Archived', 'Version 3+', 'Confidential']

export default function AdvancedFilters({ activeFilters, onToggleFilter }: AdvancedFiltersProps) {
  return (
    <div className="rounded-[24px] border border-slate-200/80 bg-white/80 p-4 shadow-sm backdrop-blur-xl">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-900">Advanced filters</p>
          <p className="text-xs text-slate-500">Multiple filter combinations for precision search.</p>
        </div>
        <div className="rounded-2xl bg-yellow-50 p-2 text-yellow-600">
          <SlidersHorizontal className="h-4 w-4" />
        </div>
      </div>

      <div className="mt-4 space-y-2">
        {options.map((option) => {
          const active = activeFilters.includes(option)
          return (
            <button
              type="button"
              key={option}
              onClick={() => onToggleFilter(option)}
              className={`flex w-full items-center justify-between rounded-2xl border px-3 py-2 text-left text-sm transition ${active ? 'border-yellow-400 bg-yellow-50 text-slate-900' : 'border-slate-200 bg-slate-50/70 text-slate-600 hover:border-yellow-200'}`}
            >
              <span>{option}</span>
              <SearchCheck className={`h-4 w-4 ${active ? 'text-yellow-600' : 'text-slate-400'}`} />
            </button>
          )
        })}
      </div>

      <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-3 text-sm text-slate-600">
        Filter builder supports future search-engine operators and retention policy parameters.
      </div>
    </div>
  )
}
