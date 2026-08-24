import { motion } from 'framer-motion'
import { ArrowRight, BadgeCheck, Clock3, FileCheck2, ScanSearch, Sparkles } from 'lucide-react'
import type { ProfileUser } from '../../types/profile'

interface ProfileCardProps {
  user: ProfileUser
}

export default function ProfileCard({ user }: ProfileCardProps) {
  const stats = [
    { label: 'Files Uploaded', value: '2,184', icon: FileCheck2 },
    { label: 'OCR Jobs', value: '1,376', icon: ScanSearch },
    { label: 'Reports Generated', value: '318', icon: Sparkles },
    { label: 'Last Login', value: '09:42 AM', icon: Clock3 },
  ]

  return (
    <motion.div
      initial={{ opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      className="rounded-[32px] border border-slate-200/80 bg-[linear-gradient(135deg,_#ffffff_0%,_#fefce8_100%)] p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)]"
    >
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-semibold text-slate-900">{user.department}</h3>
        </div>
        <div className="rounded-2xl bg-yellow-400/20 p-2 text-yellow-600">
          <BadgeCheck className="h-5 w-5" />
        </div>
      </div>

      <div className="mt-6 grid gap-3">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="flex items-center justify-between rounded-2xl border border-slate-200/70 bg-white/70 px-3 py-3">
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <Icon className="h-4 w-4 text-yellow-500" />
              {label}
            </div>
            <span className="font-semibold text-slate-900">{value}</span>
          </div>
        ))}
      </div>

      <button type="button" className="mt-6 flex items-center gap-2 text-sm font-semibold text-slate-700">
        View full admin report
        <ArrowRight className="h-4 w-4" />
      </button>
    </motion.div>
  )
}
