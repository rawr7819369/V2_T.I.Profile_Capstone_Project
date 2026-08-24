import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Building2, UserRoundPlus, FileBarChart2, Download } from 'lucide-react'
import { useState } from 'react'

interface FloatingActionButtonProps {
  onCreateDepartment: () => void
}

const actions = [
  { label: 'Create Department', icon: Building2 },
  { label: 'Assign Administrator', icon: UserRoundPlus },
  { label: 'Generate Report', icon: FileBarChart2 },
  { label: 'Export Data', icon: Download },
]

export default function FloatingActionButton({ onCreateDepartment }: FloatingActionButtonProps) {
  const [open, setOpen] = useState(false)

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2">
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className="flex flex-col gap-2">
            {actions.map((action, index) => {
              const Icon = action.icon
              const handleClick = () => {
                if (action.label === 'Create Department') {
                  onCreateDepartment()
                }
                setOpen(false)
              }
              return (
                <motion.button key={action.label} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.04 }} type="button" onClick={handleClick} className="flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-3 py-2 text-sm font-semibold text-slate-700 shadow-lg backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200">
                  <Icon size={16} className="text-amber-500" />
                  {action.label}
                </motion.button>
              )
            })}
          </motion.div>
        )}
      </AnimatePresence>

      <button type="button" onClick={() => setOpen((value) => !value)} className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-900 text-white shadow-[0_15px_40px_-15px_rgba(15,23,42,0.8)] transition hover:scale-105 dark:bg-slate-100 dark:text-slate-900" aria-label="Open department actions">
        <Plus size={24} className={`transition ${open ? 'rotate-45' : ''}`} />
      </button>
    </div>
  )
}
