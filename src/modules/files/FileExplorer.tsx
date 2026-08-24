import type { FileItem } from '../../types/fileManagement'
import FileGrid from './FileGrid'
import FileList from './FileList'
import FileTable from './FileTable'

interface FileExplorerProps {
  files: FileItem[]
  viewMode: 'grid' | 'list' | 'table'
  onFileSelect: (file: FileItem) => void
}

export default function FileExplorer({
  files,
  viewMode,
  onFileSelect,
}: FileExplorerProps) {
  if (files.length === 0) {
    return null
  }

  return (
    <div>
      <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">Files</h3>
      {viewMode === 'grid' && (
        <FileGrid files={files} folders={[]} onFileSelect={onFileSelect} />
      )}
      {viewMode === 'list' && (
        <FileList files={files} folders={[]} onFileSelect={onFileSelect} />
      )}
      {viewMode === 'table' && (
        <FileTable files={files} onFileSelect={onFileSelect} />
      )}
    </div>
  )
}
