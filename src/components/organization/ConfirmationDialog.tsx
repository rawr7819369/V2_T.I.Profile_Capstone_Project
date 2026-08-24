import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle } from 'lucide-react'

interface ConfirmationDialogProps {
  open: boolean
  title: string
  description: string
  onCancel: () => void
  onConfirm: () => void
  isDark?: boolean
}

export default function ConfirmationDialog({ open, title, description, onCancel, onConfirm, isDark = false }: ConfirmationDialogProps) {
  return (
    <AnimatePresence>
      {open ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4">
          <motion.div initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.96, opacity: 0 }} className={`w-full max-w-md rounded-[28px] border p-5 shadow-2xl ${isDark ? 'border-slate-800 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-900'}`}>
            <div className="flex items-start gap-3">
              <div className="rounded-2xl bg-amber-400/20 p-2 text-amber-600">
                <AlertTriangle size={18} />
              </div>
              <div>
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{description}</p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={onCancel} className={`rounded-2xl border px-3 py-2 text-sm font-semibold ${isDark ? 'border-slate-700 bg-slate-800 text-slate-200' : 'border-slate-200 bg-white text-slate-700'}`}>Cancel</button>
              <button type="button" onClick={onConfirm} className="rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 px-3 py-2 text-sm font-semibold text-slate-900">Confirm</button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
