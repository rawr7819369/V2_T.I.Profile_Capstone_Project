import { motion } from 'framer-motion'
import { BellRing, DatabaseZap, ShieldCheck, Sparkles, UserPlus } from 'lucide-react'

interface ActivityItem {
  title: string
  time: string
  detail: string
  icon: React.ReactNode
  accent: 'amber' | 'emerald' | 'rose' | 'slate'
}

const activities: ActivityItem[] = [
  { title: 'New User Created', time: '4 min ago', detail: '12 faculty accounts were provisioned for the new semester.', icon: <UserPlus size={16} />, accent: 'emerald' },
  { title: 'Department Created', time: '18 min ago', detail: 'The Center for Innovation department was added to the network.', icon: <Sparkles size={16} />, accent: 'amber' },
  { title: 'Backup Completed', time: '42 min ago', detail: 'Institution-wide backup executed successfully with 99.8% integrity.', icon: <DatabaseZap size={16} />, accent: 'slate' },
  { title: 'Security Alert', time: '1 hr ago', detail: 'A suspicious login attempt was blocked and logged for review.', icon: <ShieldCheck size={16} />, accent: 'rose' },
  { title: 'Announcement Published', time: '2 hrs ago', detail: 'A new system-wide memo was broadcast to all departments.', icon: <BellRing size={16} />, accent: 'amber' },
]

const accentClasses = {
  amber: 'bg-amber-50 text-amber-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  rose: 'bg-rose-50 text-rose-600',
  slate: 'bg-slate-100 text-slate-600',
}

export default function ActivityTimeline() {
  return (
    <div className="rounded-[28px] border border-slate-200/80 bg-white/80 p-4 shadow-[0_20px_60px_-20px_rgba(15,23,42,0.18)] backdrop-blur-xl">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Recent Activities</h3>
          <p className="text-sm text-slate-500">Institutional operations and governance updates</p>
        </div>
        <div className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Live feed</div>
      </div>
      <div className="space-y-3">
        {activities.map((activity, index) => (
          <motion.div
            key={activity.title}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
            className="flex gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3"
          >
            <div className={`mt-1 rounded-2xl p-2 ${accentClasses[activity.accent]}`}>{activity.icon}</div>
            <div className="flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-900">{activity.title}</p>
                <span className="text-xs font-medium text-slate-400">{activity.time}</span>
              </div>
              <p className="mt-1 text-sm text-slate-500">{activity.detail}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
