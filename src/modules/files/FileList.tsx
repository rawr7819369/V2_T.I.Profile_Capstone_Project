import { Download, Eye, Share2, Trash2 } from 'lucide-react'
import type { FileItem, FolderItem } from '../../types/fileManagement'
import FolderCard from '../../components/files/FolderCard'
import OCRBadge from '../../components/files/OCRBadge'
import TagChip from '../../components/files/TagChip'

interface FileListProps {
  folders: FolderItem[]
  files: FileItem[]
  onFileSelect: (file: FileItem) => void
}

export default function FileList({ folders, files, onFileSelect }: FileListProps) {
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
          <div className="space-y-3">
            {files.map((file) => (
              <div
                key={file.id}
                className="flex items-center justify-between gap-4 rounded-[20px] border border-slate-200 bg-white p-4 hover:shadow-md transition group"
              >
                <div className="flex-1 flex items-center gap-4 min-w-0">
                  {/* File Preview */}
                  <div className="w-16 h-16 rounded-[16px] bg-gradient-to-br from-slate-100 to-slate-50 flex items-center justify-center flex-shrink-0">
                    <p className="text-lg font-bold text-slate-300">{file.type.slice(0, 3).toUpperCase()}</p>
                  </div>

                  {/* File Info */}
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-slate-900 truncate">{file.name}</h4>
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      <span className="text-xs text-slate-500">{file.type} • {file.size}</span>
                      <OCRBadge status={file.ocrStatus} />
                      {file.tags.length > 0 && (
                        <div className="flex gap-1">
                          {file.tags.slice(0, 2).map((tag) => (
                            <TagChip key={tag} label={tag} />
                          ))}
                          {file.tags.length > 2 && (
                            <span className="text-xs text-slate-500">+{file.tags.length - 2}</span>
                          )}
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {file.owner} • {file.uploadedAt}
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition">
                  <button
                    onClick={() => onFileSelect(file)}
                    className="p-2 hover:bg-slate-100 rounded-full transition"
                    title="Preview"
                  >
                    <Eye className="h-4 w-4 text-slate-600" />
                  </button>
                  <button className="p-2 hover:bg-slate-100 rounded-full transition" title="Download">
                    <Download className="h-4 w-4 text-slate-600" />
                  </button>
                  <button className="p-2 hover:bg-slate-100 rounded-full transition" title="Share">
                    <Share2 className="h-4 w-4 text-slate-600" />
                  </button>
                  <button className="p-2 hover:bg-red-50 rounded-full transition" title="Delete">
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
