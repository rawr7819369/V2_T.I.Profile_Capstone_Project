import { ChevronDown, Search } from 'lucide-react'

interface SearchFiltersProps {
  onSearchChange: (query: string) => void
}

export default function SearchFilters({ onSearchChange }: SearchFiltersProps) {
  const filters = [
    { label: 'File Type', icon: '📄' },
    { label: 'Department', icon: '🏢' },
    { label: 'Date Range', icon: '📅' },
    { label: 'OCR Status', icon: '🔍' },
    { label: 'Tags', icon: '🏷️' },
  ]

  return (
    <div className="rounded-[24px] border border-slate-200/80 bg-white/80 p-4 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex-1 flex items-center gap-3 rounded-full border border-slate-200 bg-slate-50 px-4 py-2">
          <Search className="h-5 w-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search files..."
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full bg-transparent outline-none text-sm"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {filters.map((filter) => (
            <button key={filter.label} className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 hover:bg-slate-50">
              <span>{filter.icon}</span>
              {filter.label}
              <ChevronDown className="h-4 w-4" />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
