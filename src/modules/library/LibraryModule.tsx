import { AnimatePresence, motion } from 'framer-motion'
import { ChevronRight, FolderOpen } from 'lucide-react'
import { useMemo, useState } from 'react'
import ContextMenu from '../../components/library/ContextMenu'
import EmptyState from '../../components/library/EmptyState'
import FileCard from '../../components/library/FileCard'
import FilePreviewDrawer from '../../components/library/FilePreviewDrawer'
import FileTable from '../../components/library/FileTable'
import FileToolbar from '../../components/library/FileToolbar'
import FilterSidebar from '../../components/library/FilterSidebar'
import type { FilterOption, LibraryFile, LibraryViewMode } from '../../types/library'

interface LibraryModuleProps {
  eyebrow: string
  title: string
  subtitle: string
  files: LibraryFile[]
  filterGroups: FilterOption[]
  stats: Array<{ label: string; value: string }>
  emptyTitle: string
  emptyDescription: string
}

export default function LibraryModule({ eyebrow, title, subtitle, files, filterGroups, stats: _stats, emptyTitle, emptyDescription }: LibraryModuleProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [viewMode, setViewMode] = useState<LibraryViewMode>('table')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [selectedFilters, setSelectedFilters] = useState<Record<string, string[]>>({})
  const [previewFile, setPreviewFile] = useState<LibraryFile | null>(null)
  const [contextMenu, setContextMenu] = useState<{ open: boolean; x: number; y: number }>({ open: false, x: 0, y: 0 })
  const [items, setItems] = useState(files)

  const filteredFiles = useMemo(() => {
    const term = searchTerm.toLowerCase()

    return items.filter((file) => {
      const matchesSearch = [file.name, file.owner, file.department, file.tags.join(' '), file.ocrText, file.sharedDate ?? '', file.lastOpened ?? '', file.deletedDate ?? '', file.folder]
        .join(' ')
        .toLowerCase()
        .includes(term)

      const matchesFilters = Object.entries(selectedFilters).every(([key, values]) => {
        if (!values.length) return true
        if (key === 'favorites') return true

        const fieldValue = file[key as keyof LibraryFile]
        if (Array.isArray(fieldValue) && fieldValue.every((item) => typeof item === 'string')) {
          return values.some((value) => fieldValue.includes(value))
        }
        if (typeof fieldValue === 'string') return values.includes(fieldValue)
        return false
      })

      return matchesSearch && matchesFilters
    })
  }, [items, searchTerm, selectedFilters])

  const toggleStar = (file: LibraryFile) => {
    setItems((current) => current.map((item) => (item.id === file.id ? { ...item, isStarred: !item.isStarred } : item)))
  }

  const handleContextMenu = (event: React.MouseEvent<HTMLElement>, file: LibraryFile) => {
    event.preventDefault()
    setContextMenu({ open: true, x: event.clientX, y: event.clientY })
    setPreviewFile(file)
  }

  const toggleFilter = (key: string, value: string) => {
    setSelectedFilters((current) => {
      const values = current[key] ?? []
      return {
        ...current,
        [key]: values.includes(value) ? values.filter((item) => item !== value) : [...values, value],
      }
    })
  }

  const clearFilters = () => setSelectedFilters({})

  return (
    <>
      <motion.header initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-10 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500 mb-3">
            <span>Dashboard</span>
            <ChevronRight className="h-4 w-4" />
            <span>{eyebrow}</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">{title}</h1>
          <p className="mt-2 text-sm leading-7 text-slate-600 dark:text-slate-300">{subtitle}</p>
        </div>
      </motion.header>

      <div className="space-y-6">
        <div className="space-y-3">
          <FileToolbar
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            onToggleFilters={() => setFiltersOpen((value) => !value)}
            filtersActiveCount={Object.values(selectedFilters).reduce((count, values) => count + values.length, 0)}
          />

          <AnimatePresence>
            {filtersOpen && (
              <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="w-full max-w-2xl">
                <FilterSidebar open={filtersOpen} onClose={() => setFiltersOpen(false)} options={filterGroups} selected={selectedFilters} onToggle={toggleFilter} onClear={clearFilters} dropdown />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="mt-6 grid gap-6">
          <div className="space-y-4">
            {filteredFiles.length === 0 ? (
              <EmptyState title={emptyTitle} description={emptyDescription} onAction={() => setSearchTerm('')} />
            ) : viewMode === 'table' ? (
              <FileTable files={filteredFiles} onPreview={setPreviewFile} onToggleStar={toggleStar} />
            ) : viewMode === 'grid' ? (
              <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                {filteredFiles.map((file) => (
                  <div key={file.id} onContextMenu={(event) => handleContextMenu(event, file)}>
                    <FileCard file={file} onPreview={setPreviewFile} onToggleStar={toggleStar} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredFiles.map((file) => (
                  <motion.div
                    key={file.id}
                    layout
                    onContextMenu={(event) => handleContextMenu(event, file)}
                    className="flex flex-col gap-3 rounded-[24px] border border-slate-200/80 bg-white/90 p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-[0_20px_70px_rgba(15,23,42,0.08)] md:flex-row md:items-center md:justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div className="rounded-2xl bg-yellow-50 p-3 text-yellow-600">
                        <FolderOpen className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">{file.name}</p>
                        <p className="text-sm text-slate-500">{file.owner} • {file.department}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
                      <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1">{file.type}</span>
                      <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1">{file.lastOpened ?? file.sharedDate ?? file.deletedDate}</span>
                      <button type="button" onClick={() => setPreviewFile(file)} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 transition hover:bg-slate-100">Preview</button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>

      <FilePreviewDrawer file={previewFile} open={Boolean(previewFile)} onClose={() => setPreviewFile(null)} />
      <ContextMenu open={contextMenu.open} x={contextMenu.x} y={contextMenu.y} onClose={() => setContextMenu((current) => ({ ...current, open: false }))} />
    </>
  )
}
