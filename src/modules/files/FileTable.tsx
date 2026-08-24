import type { FileItem } from '../../types/fileManagement'
import FileRow from '../../components/files/FileRow'

interface FileTableProps {
  files: FileItem[]
  onFileSelect: (file: FileItem) => void
}

export default function FileTable({ files, onFileSelect }: FileTableProps) {
  return (
    <div className="rounded-[24px] border border-slate-200/80 dark:border-slate-700/80 bg-white/80 dark:bg-slate-800/80 overflow-hidden shadow-[0_20px_60px_rgba(15,23,42,0.08)] dark:shadow-[0_20px_60px_rgba(0,0,0,0.3)]">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
          <tr>
            <th className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-300">Name</th>
            <th className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-300">Type</th>
            <th className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-300">OCR Status</th>
            <th className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-300">Size</th>
            <th className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-300">Owner</th>
            <th className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-300">Department</th>
            <th className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-300">Uploaded</th>
            <th className="px-4 py-3 font-semibold text-slate-700"></th>
          </tr>
        </thead>
        <tbody>
          {files.map((file) => (
            <FileRow key={file.id} file={file} onSelect={onFileSelect} />
          ))}
        </tbody>
      </table>
    </div>
  )
}
