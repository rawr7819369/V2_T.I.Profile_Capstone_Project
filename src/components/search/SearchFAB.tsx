import { Sparkles, Zap } from 'lucide-react'

interface SearchFABProps {
  onOpenSearch: () => void
}

export default function SearchFAB({ onOpenSearch }: SearchFABProps) {
  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2">
      <button type="button" onClick={onOpenSearch} className="rounded-full bg-slate-900 p-4 text-white shadow-xl transition hover:scale-105">
        <Sparkles className="h-5 w-5" />
      </button>
      <div className="rounded-2xl border border-slate-200 bg-white/90 p-3 shadow-lg backdrop-blur">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
          <Zap className="h-4 w-4 text-yellow-500" />
          New search • Advanced filters • OCR search
        </div>
      </div>
    </div>
  )
}
