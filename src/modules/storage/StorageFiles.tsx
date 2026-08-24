import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2 } from 'lucide-react'
import StorageToolbar from '../../components/storage/StorageToolbar'
import StorageTable from '../../components/storage/StorageTable'
import StoragePreviewDrawer from '../../components/storage/StoragePreviewDrawer'
import EmptyState from '../../components/storage/EmptyState'
import SkeletonLoader from '../../components/storage/SkeletonLoader'
import { storageFiles, type StorageFileItem } from '../../mock/storageData'

export default function StorageFiles() {
  const [isLoading, setIsLoading] = useState(true)
  const [files, setFiles] = useState<StorageFileItem[]>([])
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState('All Types')
  const [filterDepartment, setFilterDepartment] = useState('All Departments')
  const [filterStatus, setFilterStatus] = useState('All Status')
  const [sortBy, setSortBy] = useState('Name')
  const [previewFile, setPreviewFile] = useState<StorageFileItem | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setFiles(storageFiles)
      setIsLoading(false)
    }, 650)

    return () => window.clearTimeout(timer)
  }, [])

  const filteredFiles = useMemo(() => {
    const query = search.toLowerCase()
    const sorted = [...files].filter((file) => {
      const matchesQuery = [file.name, file.owner, file.department ?? ''].join(' ').toLowerCase().includes(query)
      const matchesType = filterType === 'All Types' || file.type === filterType
      const matchesDepartment = filterDepartment === 'All Departments' || file.department === filterDepartment
      const matchesStatus = filterStatus === 'All Status' || file.status === filterStatus
      return matchesQuery && matchesType && matchesDepartment && matchesStatus
    })

    switch (sortBy) {
      case 'File Size':
        return sorted.sort((a, b) => b.sizeGB - a.sizeGB)
      case 'Upload Date':
        return sorted.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt))
      case 'Last Modified':
        return sorted.sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt))
      default:
        return sorted.sort((a, b) => a.name.localeCompare(b.name))
    }
  }, [files, filterDepartment, filterStatus, filterType, search, sortBy])

  const showToast = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(null), 2000)
  }

  return (
    <div className="space-y-4">
      <StorageToolbar
        search={search}
        onSearchChange={setSearch}
        filterType={filterType}
        onFilterTypeChange={setFilterType}
        filterDepartment={filterDepartment}
        onFilterDepartmentChange={setFilterDepartment}
        filterStatus={filterStatus}
        onFilterStatusChange={setFilterStatus}
        sortBy={sortBy}
        onSortByChange={setSortBy}
      />

      {isLoading ? (
        <SkeletonLoader />
      ) : filteredFiles.length === 0 ? (
        <EmptyState />
      ) : (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
          <StorageTable
            files={filteredFiles}
            onPreview={(file) => {
              setPreviewFile(file)
              showToast(`Previewing ${file.name}`)
            }}
            onDownload={(file) => showToast(`Downloaded ${file.name}`)}
            onDetails={(file) => showToast(`Viewing ${file.name} details`)}
          />
        </motion.div>
      )}

      <StoragePreviewDrawer file={previewFile} onClose={() => setPreviewFile(null)} />

      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} className="fixed bottom-24 right-5 z-50 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700 shadow-lg dark:border-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
