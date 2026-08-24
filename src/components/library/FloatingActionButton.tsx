import { Plus, Search, Sparkles, UploadCloud } from 'lucide-react'

interface FloatingActionButtonProps {
  onAction: (action: string) => void
}

export default function FloatingActionButton({ onAction }: FloatingActionButtonProps) {
  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-2">
      <div className="flex flex-col gap-2 rounded-[24px] border border-slate-200 bg-white/90 p-2 shadow-[0_24px_80px_rgba(15,23,42,0.15)] backdrop-blur">
        {[
          { id: 'upload', label: 'Upload File', icon: UploadCloud },
          { id: 'search', label: 'Search Files', icon: Search },
          { id: 'ocr', label: 'OCR Search', icon: Sparkles },
        ].map((action) => {
          const Icon = action.icon
          return (
            <button key={action.id} type="button" onClick={() => onAction(action.id)} className="flex items-center gap-3 rounded-2xl px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100">
              <Icon className="h-4 w-4 text-yellow-500" />
              {action.label}
            </button>
          )
        })}
      </div>
      <button type="button" aria-label="Quick actions" className="rounded-full bg-slate-900 p-4 text-white shadow-[0_20px_70px_rgba(15,23,42,0.24)] transition hover:scale-105">
        <Plus className="h-6 w-6" />
      </button>
    </div>
  )
}
