import { motion } from 'framer-motion'
import { RotateCcw } from 'lucide-react'
import EmptyState from '../../components/users/EmptyState'

const suspendedUsers = [
  { name: 'Rina Cruz', department: 'Library', suspensionDate: '2026-06-22', reason: 'Policy review', suspendedBy: 'Alex Mendoza', status: 'Suspended' },
  { name: 'David Ortiz', department: 'Admissions', suspensionDate: '2026-06-18', reason: 'Security hold', suspendedBy: 'Maria Santos', status: 'Suspended' },
]

export default function SuspendedUsers() {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }} className="space-y-4">
      <div className="overflow-hidden rounded-[28px] border border-slate-200/80 bg-white/80 shadow-[0_25px_70px_-35px_rgba(15,23,42,0.26)] dark:border-slate-700 dark:bg-slate-900/80">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50/90 text-slate-600 dark:bg-slate-800/90 dark:text-slate-300">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Department</th>
              <th className="px-4 py-3">Suspension Date</th>
              <th className="px-4 py-3">Reason</th>
              <th className="px-4 py-3">Suspended By</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {suspendedUsers.map((user) => (
              <tr key={user.name} className="border-t border-slate-100 bg-white/70 dark:border-slate-700 dark:bg-slate-900/60">
                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">{user.name}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{user.department}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{user.suspensionDate}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{user.reason}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{user.suspendedBy}</td>
                <td className="px-4 py-3"><span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs font-semibold text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">{user.status}</span></td>
                <td className="px-4 py-3">
                  <button type="button" className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    <RotateCcw size={14} /> Reactivate
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {suspendedUsers.length === 0 && <EmptyState title="No suspended users" description="Suspended accounts will appear here when they are placed on hold." />}
    </motion.div>
  )
}
