import { motion } from 'framer-motion'
import { GraduationCap, ShieldCheck, Sparkles } from 'lucide-react'
import DepartmentAdminCard from '../../components/departments/DepartmentAdminCard'
import EmptyState from '../../components/departments/EmptyState'
import type { DepartmentAdmin } from '../../types/department'

interface DepartmentAdministratorsProps {
  deans: DepartmentAdmin[]
}

export default function DepartmentAdministrators({ deans }: DepartmentAdministratorsProps) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24 }} className="space-y-4">
      <div className="rounded-[24px] border border-slate-200/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">Department Administrators</p>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Track deans and department leadership coverage</h2>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-700 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300">
            <span className="inline-flex items-center gap-2"><GraduationCap size={16} /> {deans.length} assigned deans</span>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="rounded-[24px] border border-slate-200/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
          {deans.length === 0 ? (
            <EmptyState title="No deans assigned" description="Create a department leadership assignment to populate this view." />
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {deans.map((dean) => (
                <DepartmentAdminCard key={dean.id} admin={dean} />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-[24px] border border-slate-200/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
              <ShieldCheck size={16} className="text-emerald-500" /> Leadership coverage
            </div>
            <div className="mt-4 rounded-2xl border border-emerald-100 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-300">
              98% of departments have a dean or acting administrator assigned.
            </div>
          </div>

          <div className="rounded-[24px] border border-slate-200/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
              <Sparkles size={16} className="text-amber-500" /> Next actions
            </div>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
              <li>• Replace an acting dean when a permanent appointment is approved.</li>
              <li>• Review pending assignments for inactive departments.</li>
              <li>• Reassign staff to the correct department lead.</li>
            </ul>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
