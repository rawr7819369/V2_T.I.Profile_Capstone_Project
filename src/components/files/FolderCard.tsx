import { motion } from 'framer-motion'
import { Folder as FolderIcon } from 'lucide-react'
import type { FolderItem } from '../../types/fileManagement'

interface FolderCardProps {
  folder: FolderItem
}

export default function FolderCard({ folder }: FolderCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ y: -4, scale: 1.02 }}
      className="group relative rounded-[20px] border border-slate-200/80 dark:border-slate-700/80 bg-white/80 dark:bg-slate-800/80 p-4 shadow-[0_20px_60px_rgba(15,23,42,0.08)] dark:shadow-[0_20px_60px_rgba(0,0,0,0.3)] cursor-pointer transition"
    >
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl bg-amber-100/70 p-3 text-amber-600 group-hover:bg-amber-200/70">
            <FolderIcon className="h-5 w-5" />
          </div>
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">{folder.name}</p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{folder.fileCount} items</p>
            <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">Modified {folder.modifiedAt}</p>
          </div>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span className="rounded-full bg-slate-100 dark:bg-slate-700 px-2 py-1 text-slate-700 dark:text-slate-300">{folder.department}</span>
        {folder.shared && <span className="rounded-full bg-blue-100 dark:bg-blue-900 px-2 py-1 text-blue-700 dark:text-blue-300">Shared</span>}
      </div>
    </motion.div>
  )
}
