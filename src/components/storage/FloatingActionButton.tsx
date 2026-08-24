import { AnimatePresence, motion } from 'framer-motion'
import { Download, Plus, RefreshCw, Settings2 } from 'lucide-react'
import { useState } from 'react'

interface FloatingActionButtonProps {
  onOpenSettings: () => void
  onRefresh: () => void
  onExport: () => void
}

export default function FloatingActionButton({ onOpenSettings, onRefresh, onExport }: FloatingActionButtonProps) {
  const [open, setOpen] = useState(false)

  const actions = [
    { label: 'Export Storage List', icon: Download, onClick: onExport },
    { label: 'Refresh Storage', icon: RefreshCw, onClick: onRefresh },
    { label: 'Open Storage Settings', icon: Settings2, onClick: onOpenSettings },
  ]

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2">
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className="space-y-2">
            {actions.map((action, index) => {
              const Icon = action.icon
              return (
                <motion.button
                  key={action.label}
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 12 }}
                  transition={{ delay: index * 0.04 }}
                  type="button"
                  onClick={() => {
                    action.onClick()
                    setOpen(false)
                  }}
                  className="flex items-center gap-3 rounded-full border border-slate-200 bg-white/90 px-4 py-3 text-sm font-semibold text-slate-700 shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-100"
                >
                  <Icon className="h-4 w-4 text-amber-600" />
                  {action.label}
                </motion.button>
              )
            })}
          </motion.div>
        )}
      </AnimatePresence>

      <button type="button" onClick={() => setOpen((value) => !value)} className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-900 text-white shadow-lg transition hover:scale-105 dark:bg-amber-500 dark:text-slate-950" aria-label="Toggle storage actions">
        <motion.span animate={{ rotate: open ? 45 : 0 }} transition={{ duration: 0.2 }}>
          <Plus className="h-6 w-6" />
        </motion.span>
      </button>
    </div>
  )
}
