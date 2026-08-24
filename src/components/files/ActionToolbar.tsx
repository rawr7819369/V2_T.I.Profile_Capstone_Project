import { motion } from 'framer-motion'
import { Archive, Download, Share2, Tag, Trash2, X } from 'lucide-react'

interface ActionToolbarProps {
  selectedCount: number
  onClose: () => void
}

export default function ActionToolbar({ selectedCount, onClose }: ActionToolbarProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="sticky bottom-4 z-20 left-1/2 -translate-x-1/2 rounded-[24px] border border-slate-200/80 bg-white/90 px-4 py-3 shadow-[0_20px_60px_rgba(15,23,42,0.12)] backdrop-blur-xl flex items-center justify-between"
    >
      <p className="text-sm font-semibold text-slate-900">{selectedCount} item{selectedCount !== 1 ? 's' : ''} selected</p>
      <div className="flex items-center gap-2">
        <button className="p-2 hover:bg-slate-100 rounded-full text-slate-600">
          <Download className="h-4 w-4" />
        </button>
        <button className="p-2 hover:bg-slate-100 rounded-full text-slate-600">
          <Share2 className="h-4 w-4" />
        </button>
        <button className="p-2 hover:bg-slate-100 rounded-full text-slate-600">
          <Tag className="h-4 w-4" />
        </button>
        <button className="p-2 hover:bg-slate-100 rounded-full text-slate-600">
          <Archive className="h-4 w-4" />
        </button>
        <button className="p-2 hover:bg-red-100 rounded-full text-red-600">
          <Trash2 className="h-4 w-4" />
        </button>
        <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-600">
          <X className="h-4 w-4" />
        </button>
      </div>
    </motion.div>
  )
}
