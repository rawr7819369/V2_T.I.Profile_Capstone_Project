import type { FileItem, FolderItem } from '../../types/fileManagement'
import FileCard from '../../components/files/FileCard'
import FolderCard from '../../components/files/FolderCard'

interface FileGridProps {
  folders: FolderItem[]
  files: FileItem[]
  onFileSelect: (file: FileItem) => void
}

export default function FileGrid({ folders, files, onFileSelect }: FileGridProps) {
  return (
    <div className="space-y-6">
      {folders.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">Folders</h3>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {folders.map((folder) => (
              <FolderCard key={folder.id} folder={folder} />
            ))}
          </div>
        </div>
      )}
      {files.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">Files</h3>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {files.map((file) => (
              <FileCard key={file.id} file={file} onSelect={onFileSelect} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
