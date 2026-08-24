import { AnimatePresence, motion } from 'framer-motion'
import { Copy, Download, Eye, Lock, QrCode, Share2, Trash2, Zap } from 'lucide-react'

interface ContextMenuProps {
  x: number
  y: number
  onClose: () => void
  onPreview?: () => void
  onDownload?: () => void
  onCopy?: () => void
  onShare?: () => void
  onDelete?: () => void
}

export default function ContextMenu({
  x,
  y,
  onClose,
  onPreview,
  onDownload,
  onCopy,
  onShare,
  onDelete,
}: ContextMenuProps) {
  const menuItems = [
    { icon: Eye, label: 'Preview', action: onPreview, divider: true },
    { icon: Download, label: 'Download', action: onDownload },
    { icon: Copy, label: 'Copy', action: onCopy },
    { icon: Share2, label: 'Share', action: onShare, divider: true },
    { icon: QrCode, label: 'QR Code', action: () => {}, divider: true },
    { icon: Zap, label: 'OCR Extract', action: () => {}, divider: true },
    { icon: Lock, label: 'Permissions', action: () => {} },
    { icon: Trash2, label: 'Delete', action: onDelete, danger: true },
  ]

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        style={{ top: y, left: x }}
        className="fixed z-50 rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden"
      >
        {menuItems.map((item, idx) => (
          <div key={idx}>
            <button
              onClick={() => {
                item.action?.()
                onClose()
              }}
              className={`w-full text-left px-4 py-2.5 text-sm font-medium flex items-center gap-3 hover:bg-slate-50 transition ${
                item.danger ? 'text-red-600' : 'text-slate-700'
              } ${idx === 0 ? 'rounded-t-2xl' : ''} ${idx === menuItems.length - 1 ? 'rounded-b-2xl' : ''}`}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </button>
            {item.divider && <div className="h-px bg-slate-200" />}
          </div>
        ))}
      </motion.div>
      <div className="fixed inset-0 z-40" onClick={onClose} />
    </AnimatePresence>
  )
}
