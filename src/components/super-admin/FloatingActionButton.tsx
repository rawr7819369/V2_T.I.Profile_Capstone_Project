import { AnimatePresence, motion } from 'framer-motion'
import { Plus, UserPlus, Building2, Megaphone, FileBarChart2, ShieldCheck } from 'lucide-react'
import { useState } from 'react'

const actions = [
  { label: 'Add User', icon: UserPlus },
  { label: 'Add Department', icon: Building2 },
  { label: 'Create Announcement', icon: Megaphone },
  { label: 'Generate Report', icon: FileBarChart2 },
  { label: 'Open Security Center', icon: ShieldCheck },
]

export default function FloatingActionButton() {
  const [open, setOpen] = useState(false)

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2">
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} className="flex flex-col gap-2">
            {actions.map((action, index) => {
              const Icon = action.icon
              return (
                <motion.button
                  key={action.label}
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 8 }}
                  transition={{ delay: index * 0.04 }}
                  type="button"
                  className="flex items-center gap-3 rounded-full border border-slate-200 bg-white/90 px-3 py-2.5 text-sm font-semibold text-slate-700 shadow-xl backdrop-blur"
                >
                  <span className="rounded-full bg-amber-50 p-2 text-amber-600"><Icon size={16} /></span>
                  {action.label}
                </motion.button>
              )
            })}
          </motion.div>
        )}
      </AnimatePresence>
      <button type="button" onClick={() => setOpen((value) => !value)} className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-slate-900 shadow-2xl transition hover:scale-105">
        <Plus size={24} className={`${open ? 'rotate-45' : ''} transition`} />
      </button>
    </div>
  )
}
