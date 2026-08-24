import { motion } from 'framer-motion'
import { Users, BriefcaseBusiness, ArrowRightLeft } from 'lucide-react'
import EmptyState from '../../components/departments/EmptyState'
import type { DepartmentStaff as DepartmentStaffType } from '../../types/department'

interface DepartmentStaffProps {
  staff: DepartmentStaffType[]
}

export default function DepartmentStaff({ staff }: DepartmentStaffProps) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24 }} className="space-y-4">
      <div className="rounded-[24px] border border-slate-200/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">Department Staff</p>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Manage staffing hierarchy and staff-to-dean assignments</h2>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <span className="inline-flex items-center gap-2"><Users size={16} /> {staff.length} staff members</span>
          </div>
        </div>
      </div>

      {staff.length === 0 ? (
        <EmptyState title="No staff assigned" description="Create staff assignments to build the department roster." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {staff.map((member) => (
            <div key={member.id} className="rounded-[24px] border border-slate-200/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img src={member.avatar} alt={member.name} className="h-12 w-12 rounded-full object-cover" />
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">{member.name}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{member.position}</p>
                  </div>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${member.status === 'Active' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300' : member.status === 'Pending' ? 'bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300' : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'}`}>
                  {member.status}
                </span>
              </div>

              <div className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                <div className="flex items-center gap-2"><BriefcaseBusiness size={15} /> {member.department}</div>
                <div className="flex items-center gap-2"><ArrowRightLeft size={15} /> Reports to {member.reportsTo}</div>
                <div className="flex items-center gap-2">{member.email}</div>
                <div className="flex items-center gap-2">{member.phone}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  )
}
