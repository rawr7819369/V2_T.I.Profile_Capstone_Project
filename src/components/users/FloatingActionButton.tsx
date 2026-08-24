import { AnimatePresence, motion } from 'framer-motion'
import { Plus, Upload, Download, Activity, FileBarChart2 } from 'lucide-react'
import { useState } from 'react'

export default function FloatingActionButton() {
  const [open, setOpen] = useState(false)

  const items = [
    { label: 'Add User', icon: Plus },
    { label: 'Import Users', icon: Upload },
    { label: 'Export Users', icon: Download },
    { label: 'View Activity', icon: Activity },
    { label: 'Generate Report', icon: FileBarChart2 },
  ]

  return (
    <div className="fixed bottom-5 right-5 z-40">
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mb-3 flex flex-col items-end gap-2">
            {items.map((item, index) => {
              const Icon = item.icon
              return (
                <motion.button
                  key={item.label}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ delay: index * 0.04 }}
                  type="button"
                  className="flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-3 py-2 text-sm font-semibold text-slate-700 shadow-lg backdrop-blur"
                >
                  <Icon size={15} className="text-amber-600" /> {item.label}
                </motion.button>
              )
            })}
          </motion.div>
        )}
      </AnimatePresence>
      <button type="button" onClick={() => setOpen((value) => !value)} className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-950 text-white shadow-[0_20px_60px_-20px_rgba(15,23,42,0.5)] transition hover:scale-105" aria-label="Toggle user management actions">
        <Plus size={24} className={`transition ${open ? 'rotate-45' : ''}`} />
      </button>
    </div>
  )
}
