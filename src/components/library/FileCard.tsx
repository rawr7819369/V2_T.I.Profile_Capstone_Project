import { Clock3, Eye, FileText, MoreHorizontal, Star, UserRound } from 'lucide-react'
import type { LibraryFile } from '../../types/library'
import { OcrStatusBadge } from './StatusBadge'

interface FileCardProps {
  file: LibraryFile
  onPreview: (file: LibraryFile) => void
  onToggleStar?: (file: LibraryFile) => void
}

export default function FileCard({ file, onPreview, onToggleStar }: FileCardProps) {
  return (
    <article className="group flex h-full flex-col rounded-[24px] border border-slate-200/80 bg-white/90 p-4 shadow-[0_20px_70px_rgba(15,23,42,0.06)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_28px_90px_rgba(15,23,42,0.14)]">
      <div className="flex items-start justify-between gap-3">
        <div className="rounded-2xl bg-yellow-50 p-3 text-yellow-600">
          <FileText className="h-5 w-5" />
        </div>
        <button type="button" onClick={() => onToggleStar?.(file)} className={`rounded-full p-2 transition ${file.isStarred ? 'bg-yellow-100 text-yellow-600' : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'}`}>
          <Star className={`h-4 w-4 ${file.isStarred ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="mt-5 flex-1">
        <h3 className="text-base font-semibold text-slate-900">{file.name}</h3>
        <p className="mt-2 text-sm leading-6 text-slate-600">{file.description}</p>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-600">{file.type}</span>
        <OcrStatusBadge status={file.ocrStatus} />
      </div>

      <div className="mt-4 space-y-2 border-t border-slate-200/80 pt-4 text-sm text-slate-600">
        <div className="flex items-center gap-2">
          <UserRound className="h-4 w-4 text-slate-400" />
          <span>{file.owner}</span>
        </div>
        <div className="flex items-center gap-2">
          <Clock3 className="h-4 w-4 text-slate-400" />
          <span>{file.lastOpened ?? file.sharedDate ?? file.deletedDate}</span>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between">
        <span className="text-sm font-medium text-slate-500">{file.department}</span>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => onPreview(file)} className="rounded-full border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900">
            <Eye className="h-4 w-4" />
          </button>
          <button type="button" className="rounded-full border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900">
            <MoreHorizontal className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  )
}
