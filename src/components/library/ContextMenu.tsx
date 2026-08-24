import { Archive, Download, Eye, FileText, RotateCcw, Share2, Star, Trash2, UserRoundPlus } from 'lucide-react'

interface ContextMenuProps {
  open: boolean
  x: number
  y: number
  onClose: () => void
}

const items = [
  { label: 'Open', icon: Eye },
  { label: 'Preview', icon: FileText },
  { label: 'Download', icon: Download },
  { label: 'Share', icon: Share2 },
  { label: 'Star', icon: Star },
  { label: 'Bookmark', icon: UserRoundPlus },
  { label: 'Restore', icon: RotateCcw },
  { label: 'Archive', icon: Archive },
  { label: 'Delete', icon: Trash2 },
]

export default function ContextMenu({ open, x, y, onClose }: ContextMenuProps) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50" onClick={onClose}>
      <div className="absolute min-w-[220px] rounded-[20px] border border-slate-200 bg-white p-2 shadow-[0_24px_80px_rgba(15,23,42,0.16)]" style={{ left: x, top: y }}>
        {items.map((item) => {
          const Icon = item.icon
          return (
            <button key={item.label} type="button" className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-100">
              <Icon className="h-4 w-4 text-slate-500" />
              {item.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
