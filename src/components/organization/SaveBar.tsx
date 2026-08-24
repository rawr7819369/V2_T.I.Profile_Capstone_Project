import { motion } from 'framer-motion'
import { CheckCircle2, RotateCcw, Save } from 'lucide-react'

interface SaveBarProps {
  isVisible: boolean
  hasChanges: boolean
  onDiscard: () => void
  onSave: () => void
  isDark?: boolean
}

export default function SaveBar({ isVisible, hasChanges, onDiscard, onSave, isDark = false }: SaveBarProps) {
  if (!isVisible || !hasChanges) return null

  return (
    <motion.div initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 24, opacity: 0 }} className={`sticky bottom-4 z-20 mx-auto flex w-[calc(100%-1rem)] max-w-6xl items-center justify-between gap-3 rounded-[24px] border px-4 py-3 shadow-2xl backdrop-blur-xl ${isDark ? 'border-slate-800 bg-slate-900/90 text-slate-100' : 'border-slate-200 bg-white/90 text-slate-900'}`}>
      <div className="flex items-center gap-2">
        <CheckCircle2 size={18} className="text-amber-500" />
        <span className="text-sm font-semibold">You have unsaved changes.</span>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" onClick={onDiscard} className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-sm font-semibold transition ${isDark ? 'border-slate-700 bg-slate-800/70 text-slate-200' : 'border-slate-200 bg-white text-slate-700'}`}>
          <RotateCcw size={15} />
          Discard
        </button>
        <button type="button" onClick={onSave} className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 px-3 py-2 text-sm font-semibold text-slate-900">
          <Save size={15} />
          Save Changes
        </button>
      </div>
    </motion.div>
  )
}
