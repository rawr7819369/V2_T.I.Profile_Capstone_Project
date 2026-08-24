import { motion } from 'framer-motion'
import { FileBarChart2, Sparkles } from 'lucide-react'

const reports = [
  { title: 'Quarterly Audit', detail: 'Preview ready for export' },
  { title: 'Retention Summary', detail: 'Policy overview by department' },
  { title: 'Workspace Health', detail: 'Top issues and adoption signals' },
]

export default function DepartmentReports() {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24 }} className="rounded-[28px] border border-slate-200/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">Department Reports</p>
          <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Executive reporting snapshots</h3>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-2 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
          <FileBarChart2 size={16} />
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {reports.map((report) => (
          <div key={report.title} className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-700 dark:bg-slate-800/70">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
              <Sparkles size={14} className="text-amber-500" /> {report.title}
            </div>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{report.detail}</p>
          </div>
        ))}
      </div>
    </motion.div>
  )
}
