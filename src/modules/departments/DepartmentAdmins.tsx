import { motion } from 'framer-motion'
import { UserCog, Users } from 'lucide-react'
import DepartmentAdminCard from '../../components/departments/DepartmentAdminCard'
import EmptyState from '../../components/departments/EmptyState'
import type { DepartmentAdmin } from '../../types/department'

interface DepartmentAdminsProps {
  admins: DepartmentAdmin[]
  mode?: 'admins' | 'staffs'
}

export default function DepartmentAdmins({ admins, mode = 'admins' }: DepartmentAdminsProps) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24 }} className="space-y-4">
      <div className="rounded-[24px] border border-slate-200/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">{mode === 'staffs' ? 'Department Staff Directory' : 'Department Administrator Directory'}</p>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">{mode === 'staffs' ? 'Manage staff assignments and roles' : 'Coordinate department leadership and assignments'}</h2>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {mode === 'staffs' ? <Users size={18} /> : <UserCog size={18} />}
          </div>
        </div>
      </div>

      {admins.length === 0 ? (
        <EmptyState title="No administrators found" description="Create new assignments to populate this roster." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {admins.map((admin) => (
            <DepartmentAdminCard key={admin.id} admin={admin} />
          ))}
        </div>
      )}
    </motion.div>
  )
}
