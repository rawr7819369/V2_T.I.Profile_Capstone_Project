import { Search, SlidersHorizontal, Sparkles } from 'lucide-react'

interface UserToolbarProps {
  searchValue: string
  onSearchChange: (value: string) => void
  onOpenFilters: () => void
  onOpenCommandPalette: () => void
}

export default function UserToolbar({ searchValue, onSearchChange, onOpenFilters, onOpenCommandPalette }: UserToolbarProps) {
  return (
    <div className="flex flex-col gap-3 rounded-[24px] border border-slate-200/80 bg-white/80 p-3 shadow-[0_18px_42px_-30px_rgba(15,23,42,0.24)] backdrop-blur xl:flex-row xl:items-center xl:justify-between dark:border-slate-700 dark:bg-slate-900/80">
      <label className="flex flex-1 items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800/70">
        <Search size={16} className="text-slate-400" />
        <input
          value={searchValue}
          onChange={(event) => onSearchChange(event.target.value)}
          aria-label="Search users"
          placeholder="Search by name, email, department, role..."
          className="w-full bg-transparent text-sm outline-none text-slate-900 placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-500"
        />
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={onOpenFilters} className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:-translate-y-0.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <SlidersHorizontal size={15} /> Filters
        </button>
        <button type="button" onClick={onOpenCommandPalette} className="flex items-center gap-2 rounded-2xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white transition hover:-translate-y-0.5 dark:bg-slate-100 dark:text-slate-900">
          <Sparkles size={15} /> Ctrl + K
        </button>
      </div>
    </div>
  )
}
