import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import ToggleSetting from './ToggleSetting'
import UploadLimitSlider from './UploadLimitSlider'
import StorageWarningSlider from './StorageWarningSlider'

interface StorageSettingsModalProps {
  open: boolean
  onClose: () => void
  onSave: () => void
  onReset: () => void
}

export default function StorageSettingsModal({ open, onClose, onSave, onReset }: StorageSettingsModalProps) {
  if (!open) return null

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.98 }}
          transition={{ duration: 0.22 }}
          onClick={(event) => event.stopPropagation()}
          className="fixed inset-0 z-50 overflow-y-auto p-2 sm:p-3 lg:inset-auto lg:top-1/2 lg:left-1/2 lg:w-[min(96vw,700px)] lg:max-h-[85vh] lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-[20px] lg:p-0"
        >
          <div className="max-h-[calc(100vh-40px)] overflow-y-auto rounded-[20px] border border-slate-200 bg-white p-3 shadow-[0_20px_80px_-30px_rgba(15,23,42,0.35)] dark:border-slate-700 dark:bg-slate-900 lg:max-h-[85vh]">
            <div className="sticky top-0 z-20 flex items-start justify-between gap-2 border-b border-slate-200 bg-white pb-2 dark:border-slate-700 dark:bg-slate-900">
              <div className="flex-1">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-600">Storage Settings</p>
                <h2 className="mt-0.5 text-lg font-semibold text-slate-900 dark:text-slate-100">Configure retention & policies</h2>
              </div>
              <button type="button" onClick={onClose} className="mt-1 rounded-full border border-slate-200 bg-slate-50 p-1.5 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700" aria-label="Close settings">
                <X size={16} />
              </button>
            </div>

            <div className="mt-2 space-y-1.5">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">General</h3>
                <div className="mt-1 space-y-1.5">
                  <label className="flex flex-col gap-0.5 rounded-[14px] border border-slate-200 bg-slate-50/80 p-2.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">Default Storage Unit</span>
                    <select className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                      <option>MB</option>
                      <option selected>GB</option>
                      <option>TB</option>
                    </select>
                  </label>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Upload Size Limit</h3>
                <div className="mt-1">
                  <UploadLimitSlider value={8} onChange={() => undefined} />
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Auto Archive After</h3>
                <div className="mt-1">
                  <label className="flex flex-col gap-0.5 rounded-[14px] border border-slate-200 bg-slate-50/80 p-2.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
                    <input type="number" defaultValue={180} placeholder="Days" className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100" />
                  </label>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Storage Warning Threshold</h3>
                <div className="mt-1">
                  <StorageWarningSlider value={90} onChange={() => undefined} />
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Notifications</h3>
                <div className="mt-1 space-y-1">
                  <ToggleSetting label="Storage Full Alert" description="When threshold reached" checked onToggle={() => undefined} />
                  <ToggleSetting label="Archive Complete" description="When job finishes" checked onToggle={() => undefined} />
                </div>
              </div>
            </div>

            <div className="mt-2 flex flex-col gap-1.5 border-t border-slate-200 pt-2 dark:border-slate-700 sm:flex-row sm:justify-end sm:gap-2">
              <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700">Cancel</button>
              <button type="button" onClick={onReset} className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700">Reset</button>
              <button type="button" onClick={onSave} className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400">Save</button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
