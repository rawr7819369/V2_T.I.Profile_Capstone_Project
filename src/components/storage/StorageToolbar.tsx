import { Download, RefreshCw, Search, SlidersHorizontal, SortAsc, SortDesc } from 'lucide-react'

interface StorageToolbarProps {
  search?: string
  onSearchChange?: (value: string) => void
  filterType?: string
  onFilterTypeChange?: (value: string) => void
  filterDepartment?: string
  onFilterDepartmentChange?: (value: string) => void
  filterStatus?: string
  onFilterStatusChange?: (value: string) => void
  sortBy?: string
  onSortByChange?: (value: string) => void
  sortValue?: string
  onSortChange?: (value: string) => void
}

const departmentOptions = ['All Departments', 'IT', 'Registrar', 'Finance', 'Admissions', 'Admin', 'HR']
const typeOptions = ['All Types', 'PDF', 'DOCX', 'PNG', 'XLSX', 'JPG', 'PPTX']
const statusOptions = ['All Status', 'Active', 'Archived', 'Pending']
const sortOptions = ['Name', 'File Size', 'Upload Date', 'Last Modified']
const legacyOptions = [
  { value: 'largest', label: 'Largest Files' },
  { value: 'smallest', label: 'Smallest Files' },
  { value: 'name-az', label: 'Name (A–Z)' },
  { value: 'name-za', label: 'Name (Z–A)' },
  { value: 'recent', label: 'Recently Modified' },
  { value: 'oldest', label: 'Oldest' },
]

export default function StorageToolbar({
  search,
  onSearchChange,
  filterType,
  onFilterTypeChange,
  filterDepartment,
  onFilterDepartmentChange,
  filterStatus,
  onFilterStatusChange,
  sortBy,
  onSortByChange,
  sortValue,
  onSortChange,
}: StorageToolbarProps) {
  const usesAdvancedControls = search !== undefined || onSearchChange !== undefined || filterType !== undefined || onFilterTypeChange !== undefined || filterDepartment !== undefined || onFilterDepartmentChange !== undefined || filterStatus !== undefined || onFilterStatusChange !== undefined || sortBy !== undefined || onSortByChange !== undefined

  if (!usesAdvancedControls) {
    return (
      <div className="flex flex-col gap-3 rounded-[24px] border border-slate-200 bg-white/80 p-4 shadow-sm md:flex-row md:items-center md:justify-between dark:border-slate-700 dark:bg-slate-900/80 dark:shadow-slate-950/30">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
          <SortAsc className="h-4 w-4 text-yellow-600" />
          Sort by
        </div>
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <select value={sortValue ?? 'largest'} onChange={(event) => onSortChange?.(event.target.value)} className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" aria-label="Sort storage files">
            {legacyOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
          <div className="flex gap-2">
            <button type="button" className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700">
              <span className="inline-flex items-center gap-2"><RefreshCw className="h-4 w-4" />Refresh</span>
            </button>
            <button type="button" className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700">
              <span className="inline-flex items-center gap-2"><Download className="h-4 w-4" />Export List</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="sticky top-0 z-10 rounded-[28px] border border-slate-200/80 bg-white/80 p-4 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/80 dark:shadow-slate-950/30">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <label className="flex flex-1 items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800/70">
          <Search size={16} className="text-slate-500 dark:text-slate-400" />
          <input
            aria-label="Search storage files"
            value={search ?? ''}
            onChange={(event) => onSearchChange?.(event.target.value)}
            placeholder="Search by file, owner, or department"
            className="w-full bg-transparent text-sm outline-none dark:text-slate-100"
          />
        </label>

        <div className="flex flex-wrap gap-2">
          <label className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
            <SlidersHorizontal size={16} />
            <select value={filterType ?? 'All Types'} onChange={(event) => onFilterTypeChange?.(event.target.value)} className="bg-transparent outline-none dark:text-slate-100">
              {typeOptions.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>

          <label className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
            <SlidersHorizontal size={16} />
            <select value={filterDepartment ?? 'All Departments'} onChange={(event) => onFilterDepartmentChange?.(event.target.value)} className="bg-transparent outline-none dark:text-slate-100">
              {departmentOptions.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>

          <label className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
            <SlidersHorizontal size={16} />
            <select value={filterStatus ?? 'All Status'} onChange={(event) => onFilterStatusChange?.(event.target.value)} className="bg-transparent outline-none dark:text-slate-100">
              {statusOptions.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>

          <label className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
            <SortDesc size={16} />
            <select value={sortBy ?? 'Name'} onChange={(event) => onSortByChange?.(event.target.value)} className="bg-transparent outline-none dark:text-slate-100">
              {sortOptions.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
        </div>
      </div>
    </div>
  )
}
