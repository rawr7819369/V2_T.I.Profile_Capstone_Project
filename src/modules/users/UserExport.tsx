import { motion } from 'framer-motion'
import { Download } from 'lucide-react'

export default function UserExport() {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }} className="rounded-[28px] border border-slate-200/80 bg-white/80 p-6 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="rounded-2xl bg-amber-100 p-3 text-amber-700">
          <Download size={24} />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Export users</h3>
          <p className="text-sm text-slate-500">Prepare a report snapshot for compliance, audits, or future data export workflows.</p>
        </div>
      </div>
      <div className="mt-6 rounded-[24px] border border-slate-200 bg-slate-50/80 p-5 text-sm text-slate-600">
        Export formats such as CSV, XLSX, and PDF will be available once the backend integration layer is connected.
      </div>
    </motion.div>
  )
}
