import { Download, Eye, FileText, MoreHorizontal } from 'lucide-react'
import type { StorageFileItem } from '../../mock/storageData'

interface StorageTableProps {
  files: StorageFileItem[]
  onPreview?: (file: StorageFileItem) => void
  onDownload?: (file: StorageFileItem) => void
  onDetails?: (file: StorageFileItem) => void
  onViewFile?: (file: StorageFileItem) => void
}

const fileTypeColors: Record<string, string> = {
  PDF: 'bg-rose-100 text-rose-700',
  DOCX: 'bg-sky-100 text-sky-700',
  PNG: 'bg-violet-100 text-violet-700',
  XLSX: 'bg-emerald-100 text-emerald-700',
  JPG: 'bg-amber-100 text-amber-700',
  PPTX: 'bg-indigo-100 text-indigo-700',
}

const statusColors: Record<string, string> = {
  Active: 'bg-emerald-100 text-emerald-700',
  Archived: 'bg-slate-100 text-slate-700',
  Pending: 'bg-amber-100 text-amber-700',
}

export default function StorageTable({ files, onPreview, onDownload, onDetails, onViewFile }: StorageTableProps) {
  const previewFile = onPreview ?? onViewFile
  const downloadFile = onDownload ?? onViewFile
  const detailsFile = onDetails ?? onViewFile
  return (
    <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white/90 shadow-sm dark:border-slate-700 dark:bg-slate-900/80 dark:shadow-slate-950/30">
      <div className="hidden overflow-x-auto lg:block">
        <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-700">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 dark:bg-slate-800/70 dark:text-slate-300">
            <tr>
              <th className="px-4 py-3">File Name</th>
              <th className="px-4 py-3">Owner</th>
              <th className="px-4 py-3">Department</th>
              <th className="px-4 py-3">File Type</th>
              <th className="px-4 py-3">File Size</th>
              <th className="px-4 py-3">Uploaded Date</th>
              <th className="px-4 py-3">Last Modified</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-700 dark:bg-slate-900/80">
            {files.map((file) => (
              <tr key={file.id} className="transition hover:bg-slate-50 dark:hover:bg-slate-800/60">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="rounded-2xl bg-slate-100 p-2 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-slate-100">{file.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Uploaded {file.uploadedAt}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{file.owner}</td>
                <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{file.department ?? 'General'}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${fileTypeColors[file.type] ?? 'bg-slate-100 text-slate-700'}`}>
                    {file.type}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{file.sizeGB.toFixed(1)} GB</td>
                <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{file.uploadedAt}</td>
                <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{file.modifiedAt}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusColors[file.status ?? 'Active'] ?? 'bg-slate-100 text-slate-700'}`}>
                    {file.status ?? 'Active'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => previewFile?.(file)} className="rounded-full border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700" aria-label={`Preview ${file.name}`}>
                      <Eye className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => downloadFile?.(file)} className="rounded-full border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700" aria-label={`Download ${file.name}`}>
                      <Download className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => detailsFile?.(file)} className="rounded-full border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700" aria-label={`View details for ${file.name}`}>
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-3 p-3 lg:hidden">
        {files.map((file) => (
          <div key={file.id} className="rounded-[24px] border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/70">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="rounded-2xl bg-white p-2 text-slate-600 shadow-sm dark:bg-slate-900 dark:text-slate-300">
                  <FileText className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">{file.name}</p>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{file.owner} • {file.department ?? 'General'}</p>
                </div>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${fileTypeColors[file.type] ?? 'bg-slate-100 text-slate-700'}`}>
                {file.type}
              </span>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600 dark:text-slate-300">
              <span>{file.sizeGB.toFixed(1)} GB</span>
              <span>{file.modifiedAt}</span>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <button type="button" onClick={() => previewFile?.(file)} className="flex-1 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">Preview</button>
              <button type="button" onClick={() => downloadFile?.(file)} className="flex-1 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">Download</button>
              <button type="button" onClick={() => detailsFile?.(file)} className="flex-1 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">Details</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
