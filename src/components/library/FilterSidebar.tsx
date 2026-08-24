import { Check, Filter, X } from 'lucide-react'
import type { FilterOption } from '../../types/library'

interface FilterSidebarProps {
  open: boolean
  onClose: () => void
  options: FilterOption[]
  selected: Record<string, string[]>
  onToggle: (key: string, value: string) => void
  onClear: () => void
  dropdown?: boolean
}

export default function FilterSidebar({ open, onClose, options, selected, onToggle, onClear, dropdown = false }: FilterSidebarProps) {
  if (!open) return null

  if (dropdown) {
    return (
      <div className="w-full rounded-[24px] border border-slate-200 bg-white p-4 shadow-[0_24px_80px_rgba(15,23,42,0.12)]">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-500">Quick filters</p>
            <h3 className="text-sm font-semibold text-slate-900">Refine the view</h3>
          </div>
          <button type="button" onClick={onClose} className="rounded-full border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 max-h-72 space-y-3 overflow-y-auto">
          {options.map((group) => (
            <div key={group.key} className="rounded-[16px] border border-slate-200 bg-slate-50/70 p-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-600">
                <Filter className="h-3.5 w-3.5 text-yellow-500" />
                {group.title}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {group.values.map((value) => {
                  const active = selected[group.key]?.includes(value)
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => onToggle(group.key, value)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-medium transition ${active ? 'border-yellow-400 bg-yellow-100 text-slate-900' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-100'}`}
                    >
                      {active && <Check className="h-3 w-3" />}
                      {value}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3">
          <span className="text-xs text-slate-500">Future-ready filter logic</span>
          <button type="button" onClick={onClear} className="rounded-full border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50">
            Clear all
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-950/40 backdrop-blur-sm lg:static lg:z-auto lg:block lg:bg-transparent lg:backdrop-blur-none">
      <aside className="h-full w-full max-w-sm border-l border-slate-200 bg-white p-4 shadow-[0_30px_120px_rgba(15,23,42,0.2)] lg:h-auto lg:max-w-none lg:rounded-[24px] lg:border lg:shadow-[0_24px_80px_rgba(15,23,42,0.08)]">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-500">Filters</p>
            <h3 className="text-sm font-semibold text-slate-900">Refine library view</h3>
          </div>
          <button type="button" onClick={onClose} className="rounded-full border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 lg:hidden">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {options.map((group) => (
            <div key={group.key} className="rounded-[16px] border border-slate-200 bg-slate-50/70 p-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-600">
                <Filter className="h-3.5 w-3.5 text-yellow-500" />
                {group.title}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {group.values.map((value) => {
                  const active = selected[group.key]?.includes(value)
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => onToggle(group.key, value)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-medium transition ${active ? 'border-yellow-400 bg-yellow-100 text-slate-900' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-100'}`}
                    >
                      {active && <Check className="h-3 w-3" />}
                      {value}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3">
          <span className="text-xs text-slate-500">Future-ready filter logic</span>
          <button type="button" onClick={onClear} className="rounded-full border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50">
            Clear all
          </button>
        </div>
      </aside>
    </div>
  )
}
