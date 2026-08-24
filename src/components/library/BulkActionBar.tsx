import { Archive, Download, Share2, Sparkles, Star, Trash2, RotateCcw } from 'lucide-react'

interface BulkActionBarProps {
  selectedCount: number
  onAction: (action: string) => void
}

export default function BulkActionBar({ selectedCount, onAction }: BulkActionBarProps) {
  const actions = [
    { id: 'download', label: 'Download', icon: Download },
    { id: 'share', label: 'Share', icon: Share2 },
    { id: 'star', label: 'Star', icon: Star },
    { id: 'archive', label: 'Archive', icon: Archive },
    { id: 'restore', label: 'Restore', icon: RotateCcw },
    { id: 'delete', label: 'Delete', icon: Trash2 },
  ]

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-yellow-200 bg-yellow-50/80 px-4 py-3 shadow-sm">
      <p className="text-sm font-semibold text-slate-900">{selectedCount} selected</p>
      <div className="flex flex-wrap gap-2">
        {actions.map((action) => {
          const Icon = action.icon
          return (
            <button key={action.id} type="button" onClick={() => onAction(action.id)} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
              <Icon className="h-4 w-4" />
              {action.label}
            </button>
          )
        })}
        <button type="button" onClick={() => onAction('export')} className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-3 py-2 text-sm font-semibold text-white transition hover:bg-slate-700">
          <Sparkles className="h-4 w-4" />
          Export metadata
        </button>
      </div>
    </div>
  )
}
