import { Filter, Grid2X2, List, Search, Table2 } from 'lucide-react'
import type { LibraryViewMode } from '../../types/library'

interface FileToolbarProps {
  searchTerm: string
  onSearchChange: (value: string) => void
  viewMode: LibraryViewMode
  onViewModeChange: (value: LibraryViewMode) => void
  onToggleFilters: () => void
  filtersActiveCount: number
}

const viewModes: Array<{ id: LibraryViewMode; label: string; icon: typeof Table2 }> = [
  { id: 'table', label: 'Table', icon: Table2 },
  { id: 'grid', label: 'Grid', icon: Grid2X2 },
  { id: 'list', label: 'Compact', icon: List },
]

export default function FileToolbar({ searchTerm, onSearchChange, viewMode, onViewModeChange, onToggleFilters, filtersActiveCount }: FileToolbarProps) {
  return (
    <div className="flex flex-col gap-3 rounded-[24px] border border-slate-200/80 bg-white/80 p-4 shadow-[0_20px_70px_rgba(15,23,42,0.06)] backdrop-blur xl:flex-row xl:items-center xl:justify-between">
      <label className="flex flex-1 items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm text-slate-600 shadow-inner">
        <Search className="h-4 w-4 text-slate-400" />
        <input
          aria-label="Search files"
          value={searchTerm}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search by file name, owner, OCR text, tags, or department"
          className="w-full bg-transparent outline-none placeholder:text-slate-400"
        />
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={onToggleFilters} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-yellow-300 hover:bg-yellow-50">
          <Filter className="h-4 w-4" />
          Filters
          {filtersActiveCount > 0 && <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[11px] text-white">{filtersActiveCount}</span>}
        </button>

        <div className="flex items-center rounded-full border border-slate-200 bg-white p-1">
          {viewModes.map((mode) => {
            const Icon = mode.icon
            const active = viewMode === mode.id
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onViewModeChange(mode.id)}
                className={`rounded-full px-3 py-2 text-sm font-medium transition ${active ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                <span className="flex items-center gap-2">
                  <Icon className="h-4 w-4" />
                  {mode.label}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
