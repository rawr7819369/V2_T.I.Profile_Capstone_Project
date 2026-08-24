import { motion } from 'framer-motion'
import { CalendarDays, Filter, Search } from 'lucide-react'
import UserActivityTimeline from '../../components/users/UserActivityTimeline'

const activityItems = [
  { date: '2026-07-16 08:14', user: 'Alex Mendoza', action: 'Login', module: 'Authentication', ip: '192.168.1.22', device: 'Windows 11 • Edge' },
  { date: '2026-07-16 07:50', user: 'Maria Santos', action: 'File Upload', module: 'Documents', ip: '192.168.1.31', device: 'Mac • Safari' },
  { date: '2026-07-15 17:02', user: 'Noah Villanueva', action: 'AI Draft', module: 'Memorandum', ip: '192.168.1.18', device: 'iPhone • Safari' },
  { date: '2026-07-15 14:12', user: 'Jasper Lee', action: 'Password Reset', module: 'Security', ip: '192.168.1.40', device: 'Windows 10 • Chrome' },
]

export default function UserActivity() {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }} className="space-y-4">
      <div className="flex flex-col gap-3 rounded-[24px] border border-slate-200/80 bg-white/80 p-3 shadow-sm lg:flex-row lg:items-center lg:justify-between dark:border-slate-700 dark:bg-slate-900/80">
        <label className="flex flex-1 items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800/70">
          <Search size={16} className="text-slate-400" />
          <input aria-label="Search activity" placeholder="Filter by user or action" className="w-full bg-transparent text-sm outline-none text-slate-900 placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-500" />
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <CalendarDays size={15} /> Date
          </button>
          <button type="button" className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <Filter size={15} /> Department
          </button>
        </div>
      </div>

      <UserActivityTimeline items={activityItems} />
    </motion.div>
  )
}
