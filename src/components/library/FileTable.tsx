import { Eye, MoreHorizontal, Star } from 'lucide-react'
import type { LibraryFile } from '../../types/library'
import { OcrStatusBadge } from './StatusBadge'

interface FileTableProps {
  files: LibraryFile[]
  onPreview: (file: LibraryFile) => void
  onToggleStar?: (file: LibraryFile) => void
}

export default function FileTable({ files, onPreview, onToggleStar }: FileTableProps) {
  return (
    <div className="overflow-hidden rounded-[24px] border border-slate-200/80 bg-white/90 shadow-[0_24px_80px_rgba(15,23,42,0.08)]">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left">
          <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
            <tr>
              <th className="px-4 py-3">File</th>
              <th className="px-4 py-3">Owner</th>
              <th className="px-4 py-3">Department</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">OCR</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white/70">
            {files.map((file) => (
              <tr key={file.id} className="transition hover:bg-slate-50/80">
                <td className="px-4 py-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-2xl bg-yellow-50 p-2 text-yellow-600">
                      <Eye className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">{file.name}</p>
                      <p className="text-sm text-slate-500">{file.description}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-4 text-sm text-slate-600">{file.owner}</td>
                <td className="px-4 py-4 text-sm text-slate-600">{file.department}</td>
                <td className="px-4 py-4 text-sm text-slate-600">{file.sharedDate ?? file.lastOpened ?? file.deletedDate}</td>
                <td className="px-4 py-4 text-sm text-slate-600">{file.type}</td>
                <td className="px-4 py-4"><OcrStatusBadge status={file.ocrStatus} /></td>
                <td className="px-4 py-4">
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => onPreview(file)} className="rounded-full border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100">
                      <Eye className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => onToggleStar?.(file)} className={`rounded-full p-2 transition ${file.isStarred ? 'bg-yellow-100 text-yellow-600' : 'border border-slate-200 text-slate-600 hover:bg-slate-100'}`}>
                      <Star className={`h-4 w-4 ${file.isStarred ? 'fill-current' : ''}`} />
                    </button>
                    <button type="button" className="rounded-full border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100">
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
