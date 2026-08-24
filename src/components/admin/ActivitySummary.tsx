import { motion } from 'framer-motion'
import { ArrowUpRight, FileCheck2, ScanSearch, Sparkles, Warehouse } from 'lucide-react'

const stats = [
  { label: 'Files Uploaded', value: '2,184', detail: '+12% this month', icon: FileCheck2 },
  { label: 'OCR Documents Processed', value: '1,376', detail: '+8% efficiency', icon: ScanSearch },
  { label: 'Documents Approved', value: '318', detail: '+5 approvals', icon: FileCheck2 },
  { label: 'Storage Used', value: '84.2 GB', detail: 'Healthy capacity', icon: Warehouse },
  { label: 'Reports Generated', value: '214', detail: 'Auto-scheduled', icon: Sparkles },
]

export default function ActivitySummary() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-[32px] border border-slate-200/80 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)] backdrop-blur-xl"
    >
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-semibold text-slate-900">Activity Summary</h3>
          <p className="mt-1 text-sm text-slate-500">A snapshot of your recent administrative performance.</p>
        </div>
        <div className="rounded-full bg-yellow-50 px-3 py-1 text-sm font-medium text-yellow-700">Live insights</div>
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {stats.map(({ label, value, detail, icon: Icon }) => (
          <motion.div
            key={label}
            whileHover={{ y: -3, scale: 1.01 }}
            className="rounded-[24px] border border-slate-200 bg-slate-50/70 p-4"
          >
            <div className="flex items-center justify-between">
              <div className="rounded-2xl bg-yellow-400/15 p-2 text-yellow-600">
                <Icon className="h-4 w-4" />
              </div>
              <ArrowUpRight className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-4 text-2xl font-semibold text-slate-900">{value}</p>
            <p className="mt-1 text-sm font-medium text-slate-600">{label}</p>
            <p className="mt-1 text-xs text-slate-500">{detail}</p>
          </motion.div>
        ))}
      </div>
    </motion.section>
  )
}
