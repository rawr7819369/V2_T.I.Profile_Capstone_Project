import { Download, Eye, MoreVertical } from 'lucide-react'
import type { FileItem } from '../../types/fileManagement'
import OCRBadge from './OCRBadge'

interface FileRowProps {
  file: FileItem
  onSelect?: (file: FileItem) => void
}

export default function FileRow({ file, onSelect }: FileRowProps) {
  return (
    <tr className="border-b border-slate-200/50 dark:border-slate-700/50 hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition group cursor-pointer" onClick={() => onSelect?.(file)}>
      <td className="px-4 py-3 text-sm font-medium text-slate-900 dark:text-white">{file.name}</td>
      <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">{file.type}</td>
      <td className="px-4 py-3">
        <OCRBadge status={file.ocrStatus} />
      </td>
      <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">{file.size}</td>
      <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">{file.owner}</td>
      <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">{file.department}</td>
      <td className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">{file.uploadedAt}</td>
      <td className="px-4 py-3 text-right opacity-0 group-hover:opacity-100 transition">
        <div className="flex justify-end gap-2">
          <button className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full">
            <Eye className="h-4 w-4 text-slate-600 dark:text-slate-400" />
          </button>
          <button className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full">
            <Download className="h-4 w-4 text-slate-600 dark:text-slate-400" />
          </button>
          <button className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full">
            <MoreVertical className="h-4 w-4 text-slate-600 dark:text-slate-400" />
          </button>
        </div>
      </td>
    </tr>
  )
}
