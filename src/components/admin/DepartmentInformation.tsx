import { motion } from 'framer-motion'
import type { ProfileUser } from '../../types/profile'

interface DepartmentInformationProps {
  user: ProfileUser
}

export default function DepartmentInformation({ user }: DepartmentInformationProps) {
  const items = [
    { label: 'Department Name', value: user.department },
    { label: 'Assigned Role', value: user.role },
    { label: 'Date Joined', value: user.joinedAt },
  ]

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-[32px] border border-slate-200/80 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)] backdrop-blur-xl"
    >
      <div>
        <h3 className="text-xl font-semibold text-slate-900">Department Information</h3>
        <p className="mt-1 text-sm text-slate-500">Administrative access is scoped to your department.</p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {items.map((item) => (
          <div key={item.label} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <p className="text-xs uppercase tracking-[0.25em] text-slate-500">{item.label}</p>
            <p className="mt-2 text-sm font-semibold text-slate-900">{item.value}</p>
          </div>
        ))}
      </div>
    </motion.section>
  )
}
