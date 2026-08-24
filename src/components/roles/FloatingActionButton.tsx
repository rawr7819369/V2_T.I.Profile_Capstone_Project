import { motion } from 'framer-motion'
import { Download, Plus, RefreshCw } from 'lucide-react'

interface FloatingActionButtonProps {
  onExport: () => void
  onRefresh: () => void
}

export default function FloatingActionButton({ onExport, onRefresh }: FloatingActionButtonProps) {
  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col gap-2">
      <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} type="button" onClick={onExport} className="rounded-2xl border border-slate-200 bg-white/90 p-3 text-slate-700 shadow-lg backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-100" aria-label="Export permissions">
        <Download size={18} />
      </motion.button>
      <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} type="button" onClick={onRefresh} className="rounded-2xl border border-slate-200 bg-white/90 p-3 text-slate-700 shadow-lg backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-100" aria-label="Refresh permissions">
        <RefreshCw size={18} />
      </motion.button>
      <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} type="button" className="rounded-[20px] bg-slate-900 p-3 text-white shadow-lg dark:bg-slate-100 dark:text-slate-900" aria-label="Open quick actions">
        <Plus size={20} />
      </motion.button>
    </div>
  )
}
