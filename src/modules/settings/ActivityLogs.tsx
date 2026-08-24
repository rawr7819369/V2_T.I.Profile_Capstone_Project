import { motion } from 'framer-motion'
import { Activity, Clock3, Search, UserRound } from 'lucide-react'
import SettingCard from '../../components/settings/SettingCard'

const logs = [
  { action: 'Profile Updated', user: 'Alicia Dela Cruz', date: '2026-07-15', detail: 'Updated department profile and office hours' },
  { action: 'Folder Created', user: 'Kim Santos', date: '2026-07-14', detail: 'Created Approval workflow folder' },
  { action: 'Storage Changed', user: 'Rhea Lim', date: '2026-07-13', detail: 'Adjusted storage threshold to 85%' },
  { action: 'OCR Settings Updated', user: 'Ben Torres', date: '2026-07-12', detail: 'Changed OCR confidence threshold' },
]

export default function ActivityLogs() {
  return (
    <div className="space-y-6">
      <SettingCard title="Recent Activity" subtitle="Department activity stream" badge="Timeline">
        <div className="space-y-3">
          {logs.map((entry, index) => (
            <motion.div key={entry.action} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.03 }} className="flex flex-col gap-3 rounded-[22px] border border-slate-200 bg-slate-50/80 p-4 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-white p-2 text-amber-600 shadow-sm"><Activity className="h-4 w-4" /></div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{entry.action}</p>
                  <p className="text-sm text-slate-500">{entry.detail}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
                <span className="flex items-center gap-1"><UserRound className="h-4 w-4" /> {entry.user}</span>
                <span className="flex items-center gap-1"><Clock3 className="h-4 w-4" /> {entry.date}</span>
              </div>
            </motion.div>
          ))}
        </div>
      </SettingCard>

      <SettingCard title="Search Activity" subtitle="Useful for auditing recent changes" badge="Search">
        <div className="rounded-[24px] border border-dashed border-slate-300 bg-white/70 p-4 text-sm text-slate-600">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <Search className="h-4 w-4 text-amber-600" /> Quick filter
          </div>
          <p className="mt-2">Search by action, user, or date to surface audit trails for the department workspace.</p>
        </div>
      </SettingCard>
    </div>
  )
}
