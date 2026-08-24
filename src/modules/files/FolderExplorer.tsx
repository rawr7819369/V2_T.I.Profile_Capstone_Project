import type { FolderItem } from '../../types/fileManagement'
import FolderCard from '../../components/files/FolderCard'

interface FolderExplorerProps {
  folders: FolderItem[]
  onFolderSelect?: (folder: FolderItem) => void
}

export default function FolderExplorer({ folders, onFolderSelect }: FolderExplorerProps) {
  if (folders.length === 0) return null

  return (
    <div>
      <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">Folders</h3>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {folders.map((folder) => (
          <div key={folder.id} onClick={() => onFolderSelect?.(folder)}>
            <FolderCard folder={folder} />
          </div>
        ))}
      </div>
    </div>
  )
}
