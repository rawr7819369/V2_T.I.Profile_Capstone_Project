import { motion } from 'framer-motion'
import { UploadCloud } from 'lucide-react'

export default function UserImport() {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }} className="rounded-[28px] border border-slate-200/80 bg-white/80 p-6 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="rounded-2xl bg-amber-100 p-3 text-amber-700">
          <UploadCloud size={24} />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Import users</h3>
          <p className="text-sm text-slate-500">Upload a CSV or Excel file to prepare a future import workflow.</p>
        </div>
      </div>
      <div className="mt-6 rounded-[24px] border border-dashed border-slate-300 bg-slate-50/80 p-10 text-center text-sm text-slate-600">
        Drag and drop a file here or browse from your device. This action is UI-only for now.
      </div>
    </motion.div>
  )
}
