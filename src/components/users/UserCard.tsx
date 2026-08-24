import { motion } from 'framer-motion'
import { Mail, Phone, ShieldCheck } from 'lucide-react'
import UserStatusBadge from './UserStatusBadge'

interface UserCardProps {
  user: {
    name: string
    email: string
    department: string
    role: string
    status: string
    employeeId: string
    phone: string
  }
  onOpen: () => void
}

export default function UserCard({ user, onOpen }: UserCardProps) {
  return (
    <motion.button
      whileHover={{ y: -2, scale: 1.01 }}
      onClick={onOpen}
      className="w-full rounded-[24px] border border-slate-200/80 bg-white/80 p-4 text-left shadow-[0_18px_45px_-30px_rgba(15,23,42,0.2)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-base font-semibold text-slate-900">{user.name}</p>
          <p className="mt-1 text-sm text-slate-500">{user.employeeId}</p>
        </div>
        <UserStatusBadge status={user.status} />
      </div>
      <div className="mt-4 space-y-2 text-sm text-slate-600">
        <div className="flex items-center gap-2"><Mail size={14} /> {user.email}</div>
        <div className="flex items-center gap-2"><Phone size={14} /> {user.phone}</div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{user.department}</span>
        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700">{user.role}</span>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 flex items-center gap-1"><ShieldCheck size={12} /> Secure</span>
      </div>
    </motion.button>
  )
}
