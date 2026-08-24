import { motion } from 'framer-motion'
import { Archive, Copy, Download, FolderOpen, Share2, Tag, Trash2, X, Zap } from 'lucide-react'

interface BulkActionsProps {
  selectedCount: number
  onClose: () => void
  onDownload?: () => void
  onShare?: () => void
  onMove?: () => void
  onArchive?: () => void
  onDelete?: () => void
  onOCR?: () => void
  onAddTags?: () => void
  onCopy?: () => void
}

export default function BulkActions({
  selectedCount,
  onClose,
  onDownload,
  onShare,
  onMove,
  onArchive,
  onDelete,
  onOCR,
  onAddTags,
  onCopy,
}: BulkActionsProps) {
  const actions = [
    { icon: Download, label: 'Download', action: onDownload },
    { icon: Share2, label: 'Share', action: onShare },
    { icon: Copy, label: 'Copy', action: onCopy },
    { icon: FolderOpen, label: 'Move', action: onMove },
    { icon: Tag, label: 'Add Tags', action: onAddTags },
    { icon: Archive, label: 'Archive', action: onArchive },
    { icon: Zap, label: 'OCR Process', action: onOCR },
    { icon: Trash2, label: 'Delete', action: onDelete, danger: true },
  ]

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 16 }}
      className="sticky bottom-4 z-20 left-1/2 -translate-x-1/2 rounded-[24px] border border-slate-200/80 bg-white/90 px-6 py-3 shadow-[0_20px_60px_rgba(15,23,42,0.12)] backdrop-blur-xl flex items-center justify-between"
    >
      <div className="flex items-center gap-4">
        <p className="text-sm font-semibold text-slate-900">
          {selectedCount} item{selectedCount !== 1 ? 's' : ''} selected
        </p>
      </div>

      <div className="flex items-center gap-2">
        {actions.map(
          (action) =>
            action.action && (
              <button
                key={action.label}
                onClick={action.action}
                className={`p-2 hover:bg-slate-100 rounded-full text-slate-600 transition ${
                  action.danger ? 'hover:text-red-600 hover:bg-red-50' : ''
                }`}
                title={action.label}
              >
                <action.icon className="h-4 w-4" />
              </button>
            ),
        )}
        <button
          onClick={onClose}
          className="p-2 hover:bg-slate-100 rounded-full text-slate-600"
          title="Close"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </motion.div>
  )
}
