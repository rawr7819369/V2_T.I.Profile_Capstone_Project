import { Search, X } from 'lucide-react'

interface StorageSearchProps {
  value: string
  onChange: (value: string) => void
}

export default function StorageSearch({ value, onChange }: StorageSearchProps) {
  return (
    <label className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 shadow-sm shadow-slate-200/60 dark:border-slate-700 dark:bg-slate-900/80 dark:shadow-slate-950/30">
      <Search className="h-4 w-4 text-slate-400 dark:text-slate-500" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search by file name or type"
        aria-label="Search storage files"
        className="w-full border-none bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400 dark:text-slate-200 dark:placeholder:text-slate-500"
      />
      {value && (
        <button type="button" onClick={() => onChange('')} className="rounded-full border border-slate-200 p-1 text-slate-500 dark:border-slate-700 dark:text-slate-300" aria-label="Clear search">
          <X className="h-4 w-4" />
        </button>
      )}
    </label>
  )
}
