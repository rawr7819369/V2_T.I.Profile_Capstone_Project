import { ChevronDown, Search } from 'lucide-react'
import { useState } from 'react'

interface SearchToolbarProps {
  onSearchChange: (query: string) => void
  onSortChange?: (sort: string) => void
  onViewChange?: (view: 'grid' | 'list' | 'table') => void
  currentView?: 'grid' | 'list' | 'table'
}

export default function SearchToolbar({
  onSearchChange,
  onSortChange,
  onViewChange,
  currentView = 'grid',
}: SearchToolbarProps) {
  const [showFilters, setShowFilters] = useState(false)

  const filters = [
    { id: 'type', label: 'File Type', icon: '📄' },
    { id: 'department', label: 'Department', icon: '🏢' },
    { id: 'date', label: 'Date Range', icon: '📅' },
    { id: 'ocr', label: 'OCR Status', icon: '🔍' },
    { id: 'tags', label: 'Tags', icon: '🏷️' },
  ]

  const sortOptions = [
    { value: 'name', label: 'Name (A-Z)' },
    { value: 'date-created', label: 'Date Created (Newest)' },
    { value: 'date-modified', label: 'Date Modified (Newest)' },
    { value: 'size', label: 'File Size (Largest)' },
    { value: 'type', label: 'File Type' },
    { value: 'owner', label: 'Owner' },
  ]

  return (
    <div className="space-y-4">
      {/* Main Search Bar */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex-1 flex items-center gap-3 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2">
          <Search className="h-5 w-5 text-slate-400 dark:text-slate-500" />
          <input
            type="text"
            placeholder="Search files, tags, or text..."
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full bg-transparent outline-none text-sm placeholder-slate-400 dark:text-slate-100 dark:placeholder-slate-500"
          />
        </div>

        <div className="flex gap-2 flex-wrap">
          <select
            onChange={(e) => onSortChange?.(e.target.value)}
            className="rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
          >
            <option value="">Sort by...</option>
            {sortOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <div className="relative">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              <span>🔽 Filters</span>
              <ChevronDown className="h-4 w-4" />
            </button>
            {showFilters && (
              <div className="absolute right-0 top-full mt-2 z-10 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-lg p-3 min-w-64 space-y-2">
                {filters.map((filter) => (
                  <button
                    key={filter.id}
                    className="w-full text-left flex items-center gap-2 px-3 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg"
                  >
                    <span>{filter.icon}</span>
                    {filter.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {onViewChange && (
            <div className="flex gap-1 border border-slate-200 dark:border-slate-700 rounded-full p-1 bg-slate-50 dark:bg-slate-800">
              <button
                onClick={() => onViewChange('grid')}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition ${
                  currentView === 'grid'
                    ? 'bg-yellow-400 text-slate-900'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Grid
              </button>
              <button
                onClick={() => onViewChange('list')}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition ${
                  currentView === 'list'
                    ? 'bg-yellow-400 text-slate-900'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                List
              </button>
              <button
                onClick={() => onViewChange('table')}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition ${
                  currentView === 'table'
                    ? 'bg-yellow-400 text-slate-900'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Table
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
