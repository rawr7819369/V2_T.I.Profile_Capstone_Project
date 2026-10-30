
import { useMemo, useState } from 'react'
import {
  Check,
  ChevronDown,
  Folder,
  FolderPlus,
  Search,
} from 'lucide-react'

export interface CategoryFolderOption {
  id: string
  name: string
  ownership: 'staff' | 'admin'
  createdBy: string
}

interface CategoryFolderDropdownProps {
  value: string
  options: CategoryFolderOption[]
  disabled?: boolean
  onChange: (
    name: string,
    folder: CategoryFolderOption | null,
  ) => void
}

export default function CategoryFolderDropdown({
  value,
  options,
  disabled = false,
  onChange,
}: CategoryFolderDropdownProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()

    return options
      .filter(folder =>
        folder.name.toLowerCase().includes(query),
      )
      .sort((a, b) =>
        a.name.localeCompare(b.name) ||
        a.ownership.localeCompare(b.ownership),
      )
  }, [options, search])

  const exactMatch = options.some(
    folder =>
      folder.name.trim().toLowerCase() ===
      search.trim().toLowerCase(),
  )

  const selectFolder = (folder: CategoryFolderOption) => {
    onChange(folder.name, folder)
    setSearch('')
    setOpen(false)
  }

  const createFolderName = () => {
    const name = search.trim()

    if (!name || exactMatch) return

    onChange(name, null)
    setSearch('')
    setOpen(false)
  }

  return (
    <div className="relative w-full">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(current => !current)}
        className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 text-left text-sm text-slate-900 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
      >
        <span className="flex min-w-0 items-center gap-2">
          <Folder className="h-4 w-4 shrink-0 text-blue-500" />
          <span className="truncate">
            {value || 'Select or create a folder'}
          </span>
        </span>

        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && !disabled && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="relative border-b border-slate-200 p-3 dark:border-slate-700">
            <Search className="absolute left-6 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

            <input
              autoFocus
              type="text"
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search or enter new folder..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="max-h-56 overflow-y-auto p-2">
            {filtered.map(folder => (
              <button
                key={`${folder.ownership}:${folder.createdBy}:${folder.id}`}
                type="button"
                onClick={() => selectFolder(folder)}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Folder className="h-4 w-4 shrink-0 text-blue-500" />

                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-900 dark:text-white">
                    {folder.name}
                  </span>

                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {folder.ownership === 'staff'
                      ? 'Staff Folder'
                      : 'Admin Folder'}
                  </span>
                </span>

                {value === folder.name && (
                  <Check className="h-4 w-4 text-emerald-600" />
                )}
              </button>
            ))}

            {filtered.length === 0 && (
              <p className="px-3 py-3 text-center text-sm text-slate-500">
                No matching existing folders
              </p>
            )}
          </div>

          {search.trim() && !exactMatch && (
            <div className="border-t border-slate-200 p-2 dark:border-slate-700">
              <button
                type="button"
                onClick={createFolderName}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-3 text-left text-sm font-semibold text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-slate-800"
              >
                <FolderPlus className="h-4 w-4" />
                Create New Folder: "{search.trim()}"
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
