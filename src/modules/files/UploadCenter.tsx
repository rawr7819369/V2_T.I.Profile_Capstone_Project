import { motion } from 'framer-motion'
import { Upload, X } from 'lucide-react'
import type { UploadItem } from '../../types/fileManagement'

interface UploadCenterProps {
  uploads: UploadItem[]
  onRemove: (id: number) => void
}

export default function UploadCenter({ uploads, onRemove }: UploadCenterProps) {
  if (uploads.length === 0) return null

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-[24px] border border-slate-200/80 bg-white/80 p-4 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Upload className="h-5 w-5 text-yellow-600" />
          <h3 className="font-semibold text-slate-900">Uploads</h3>
          <span className="text-sm text-slate-500">({uploads.length})</span>
        </div>
      </div>
      <div className="space-y-3">
        {uploads.map((upload) => (
          <div key={upload.id} className="flex items-center gap-3">
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm font-medium text-slate-900">{upload.name}</p>
                <span className="text-xs text-slate-500">{upload.progress}%</span>
              </div>
              <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                <motion.div initial={{ width: 0 }} animate={{ width: `${upload.progress}%` }} className="h-full bg-yellow-400" />
              </div>
            </div>
            <button onClick={() => onRemove(upload.id)} className="p-1 hover:bg-slate-100 rounded">
              <X className="h-4 w-4 text-slate-600" />
            </button>
          </div>
        ))}
      </div>
    </motion.div>
  )
}
