import { motion } from 'framer-motion'

export default function SaveChangesBar() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="sticky bottom-4 z-20 mt-6 flex flex-col gap-3 rounded-[24px] border border-slate-200/80 bg-white/80 px-4 py-4 shadow-[0_20px_60px_rgba(15,23,42,0.08)] backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-sm text-slate-600">You have unsaved changes. Review and save when ready.</p>
      <div className="flex gap-3">
        <button type="button" className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">Cancel</button>
        <button type="button" className="rounded-full bg-yellow-400 px-4 py-2 text-sm font-semibold text-slate-900">Save Changes</button>
      </div>
    </motion.div>
  )
}
