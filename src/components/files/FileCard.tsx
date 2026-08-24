import { motion } from 'framer-motion'
import { Download, Eye, MoreVertical } from 'lucide-react'
import type { FileItem } from '../../types/fileManagement'
import OCRBadge from './OCRBadge'
import TagChip from './TagChip'

interface FileCardProps {
  file: FileItem
  onSelect?: (file: FileItem) => void
}

export default function FileCard({ file, onSelect }: FileCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ y: -4, scale: 1.02 }}
      onClick={() => onSelect?.(file)}
      className="group relative rounded-[20px] border border-slate-200/80 dark:border-slate-700/80 bg-white/80 dark:bg-slate-800/80 p-4 shadow-[0_20px_60px_rgba(15,23,42,0.08)] dark:shadow-[0_20px_60px_rgba(0,0,0,0.3)] cursor-pointer transition"
    >
      <div className="aspect-square rounded-[16px] bg-gradient-to-br from-slate-100 dark:from-slate-700 to-slate-50 dark:to-slate-600 flex items-center justify-center mb-3">
        <div className="text-center">
          <p className="text-3xl font-bold text-slate-300 dark:text-slate-500">{file.type.slice(0, 3).toUpperCase()}</p>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">{file.type}</p>
        </div>
      </div>
      <p className="font-semibold text-slate-900 dark:text-white truncate">{file.name}</p>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{file.size}</p>
      <div className="mt-3 flex gap-2">
        <OCRBadge status={file.ocrStatus} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {file.tags.slice(0, 2).map((tag) => (
          <TagChip key={tag} label={tag} />
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between opacity-0 group-hover:opacity-100 transition">
        <p className="text-xs text-slate-500 dark:text-slate-400">{file.uploadedAt}</p>
        <div className="flex gap-2">
          <button className="rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 hover:bg-slate-50 dark:hover:bg-slate-700">
            <Eye className="h-4 w-4 text-slate-600 dark:text-slate-400" />
          </button>
          <button className="rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 hover:bg-slate-50 dark:hover:bg-slate-700">
            <Download className="h-4 w-4 text-slate-600 dark:text-slate-400" />
          </button>
          <button className="rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 hover:bg-slate-50 dark:hover:bg-slate-700">
            <MoreVertical className="h-4 w-4 text-slate-600 dark:text-slate-400" />
          </button>
        </div>
      </div>
    </motion.div>
  )
}
