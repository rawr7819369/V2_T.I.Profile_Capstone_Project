import { motion } from 'framer-motion'
import { Camera, CircleCheckBig, Mail, ShieldCheck } from 'lucide-react'
import type { ProfileUser } from '../../types/profile'

interface ProfileHeaderProps {
  user: ProfileUser
}

export default function ProfileHeader({ user }: ProfileHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-[32px] border border-slate-200/80 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)] backdrop-blur-xl"
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-4">
          <div className="group relative">
            <img src={user.avatar} alt={user.fullName} className="h-24 w-24 rounded-3xl border border-slate-200 object-cover shadow-lg" />
            <button
              type="button"
              aria-label="Change profile picture"
              className="absolute inset-0 flex items-center justify-center rounded-3xl bg-slate-950/60 opacity-0 transition-opacity group-hover:opacity-100"
            >
              <Camera className="h-5 w-5 text-white" />
            </button>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-semibold text-slate-900">{user.fullName}</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700">
                <CircleCheckBig className="h-3.5 w-3.5" />
                {user.status}
              </span>
            </div>
            <p className="mt-1 text-sm font-medium text-slate-600">{user.position}</p>
            <p className="mt-1 text-sm text-slate-500">{user.department}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-500">
              <span className="rounded-full bg-slate-100 px-3 py-1">ID: {user.employeeId}</span>
              <span className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1">
                <Mail className="h-4 w-4" />
                {user.email}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-[24px] border border-yellow-200 bg-yellow-50/70 p-4 text-sm text-slate-700">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <ShieldCheck className="h-4 w-4 text-yellow-500" />
            Secure Administrator Access
          </div>
          <p className="mt-2 max-w-xs text-slate-600">Your profile is protected with enterprise-grade privacy controls.</p>
        </div>
      </div>
    </motion.div>
  )
}
