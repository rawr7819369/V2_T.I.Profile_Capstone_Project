import { motion } from 'framer-motion'
import { ArrowRight, ShieldCheck, UsersRound } from 'lucide-react'
import type { RoleRecord } from '../../pages/super-admin/RolesPermissions'

interface RoleCardProps {
  role: RoleRecord
  accent: string
  selected: boolean
  onSelect: () => void
}

export default function RoleCard({ role, accent, selected, onSelect }: RoleCardProps) {
  return (
    <motion.button
      whileHover={{ y: -4, scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      type="button"
      onClick={onSelect}
      className={`group w-full rounded-[28px] border p-4 text-left shadow-sm transition ${selected ? 'border-amber-400 bg-amber-50/80 dark:border-amber-500/60 dark:bg-amber-400/10' : 'border-slate-200/80 bg-white/70 dark:border-slate-700 dark:bg-slate-900/70'} backdrop-blur-xl`}
    >
      <div className={`inline-flex rounded-2xl bg-gradient-to-br ${accent} p-2 text-white`}>
        {role.id === 'super-admin' ? <ShieldCheck size={18} /> : role.id === 'department-admin' ? <UsersRound size={18} /> : <UsersRound size={18} />}
      </div>
      <div className="mt-4">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{role.name}</h3>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{role.description}</p>
      </div>
      <div className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-400">
        <div className="flex items-center justify-between">
          <span>{role.id === 'super-admin' ? 'Full system control' : role.id === 'department-admin' ? 'Manages one department' : 'Assists Department Admin'}</span>
        </div>
        <div className="flex items-center justify-between">
          <span>{role.permissionCount} Permissions</span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">{role.accessLevel}</span>
        </div>
        <div className="flex items-center justify-between">
          <span>System Role</span>
          <span className="font-semibold text-emerald-600 dark:text-emerald-400">{role.status}</span>
        </div>
      </div>
      <div className="mt-5 flex items-center justify-between text-sm font-semibold text-slate-700 dark:text-slate-200">
        <span>View Details</span>
        <ArrowRight size={16} className="transition group-hover:translate-x-1" />
      </div>
    </motion.button>
  )
}
