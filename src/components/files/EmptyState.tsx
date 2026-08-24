import { motion } from 'framer-motion'
import { FileUp, Folder } from 'lucide-react'

export default function EmptyState() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-[32px] border border-dashed border-slate-300 bg-slate-50/50 py-16 text-center"
    >
      <div className="flex justify-center mb-4">
        <div className="rounded-2xl bg-slate-200/50 p-4 text-slate-400">
          <Folder className="h-8 w-8" />
        </div>
      </div>
      <h3 className="text-lg font-semibold text-slate-900">No files found</h3>
      <p className="mt-2 text-sm text-slate-600">Start by uploading your first document or creating a new folder.</p>
      <div className="mt-6 flex justify-center gap-3">
        <button className="inline-flex items-center gap-2 rounded-full bg-yellow-400 px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-yellow-500">
          <FileUp className="h-4 w-4" />
          Upload File
        </button>
        <button className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
          <Folder className="h-4 w-4" />
          New Folder
        </button>
      </div>
    </motion.div>
  )
}
