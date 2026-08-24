import { motion } from 'framer-motion'
import { Cloud, File, FileText, Folder } from 'lucide-react'

export default function StorageSummary() {
  const stats = [
    { label: 'Storage Used', value: '84.2 GB', detail: 'of 500 GB', icon: Cloud },
    { label: 'Total Files', value: '2,184', detail: 'All departments', icon: File },
    { label: 'OCR Processed', value: '1,376', detail: '63% completion', icon: FileText },
    { label: 'Active Folders', value: '48', detail: 'Organized storage', icon: Folder },
  ]

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {stats.map(({ label, value, detail, icon: Icon }) => (
        <motion.div
          key={label}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          whileHover={{ y: -2, scale: 1.01 }}
          className="rounded-[24px] border border-slate-200/80 dark:border-slate-700/80 bg-white/80 dark:bg-slate-800/80 p-4 shadow-[0_20px_60px_rgba(15,23,42,0.08)] dark:shadow-[0_20px_60px_rgba(0,0,0,0.3)]"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
              <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
              <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">{detail}</p>
            </div>
            <div className="rounded-2xl bg-yellow-400/15 dark:bg-yellow-400/10 p-3 text-yellow-600 dark:text-yellow-500">
              <Icon className="h-5 w-5" />
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  )
}
