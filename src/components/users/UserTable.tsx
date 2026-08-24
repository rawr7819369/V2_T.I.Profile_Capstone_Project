import { motion } from 'framer-motion'
import { Eye, MoreHorizontal, PencilLine, ShieldOff, Trash2 } from 'lucide-react'
import UserStatusBadge from './UserStatusBadge'

interface UserTableRow {
  id: number
  name: string
  employeeId: string
  email: string
  department: string
  role: string
  status: string
  lastLogin: string
  createdDate: string
  phone: string
  office: string
  position: string
}

interface UserTableProps {
  users: UserTableRow[]
  selectedIds: number[]
  onToggleSelect: (id: number) => void
  onOpenUser: (user: UserTableRow) => void
}

export default function UserTable({ users, selectedIds, onToggleSelect, onOpenUser }: UserTableProps) {
  return (
    <div className="overflow-hidden rounded-[28px] border border-slate-200/80 bg-white/80 shadow-[0_25px_70px_-35px_rgba(15,23,42,0.26)] dark:border-slate-700 dark:bg-slate-900/80">
      <div className="hidden overflow-x-auto lg:block">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50/90 text-slate-600 dark:bg-slate-800/90 dark:text-slate-300">
            <tr>
              <th className="px-4 py-3"><input type="checkbox" aria-label="Select all users" className="h-4 w-4 rounded border-slate-300" /></th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Employee ID</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Department</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Last Login</th>
              <th className="px-4 py-3">Created Date</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => {
              const isSelected = selectedIds.includes(user.id)
              return (
                <tr key={user.id} className="border-t border-slate-100 bg-white/70 transition hover:bg-slate-50/80 dark:border-slate-700 dark:bg-slate-900/60 dark:hover:bg-slate-800/70">
                  <td className="px-4 py-3"><input type="checkbox" checked={isSelected} onChange={() => onToggleSelect(user.id)} aria-label={`Select ${user.name}`} className="h-4 w-4 rounded border-slate-300 dark:border-slate-600" /></td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">{user.name.split(' ').map((part) => part[0]).join('').slice(0, 2)}</div>
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-slate-100">{user.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{user.position}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{user.employeeId}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{user.email}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{user.department}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{user.role}</td>
                  <td className="px-4 py-3"><UserStatusBadge status={user.status} /></td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{user.lastLogin}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{user.createdDate}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => onOpenUser(user)} className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:text-amber-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300" aria-label={`View ${user.name}`}>
                        <Eye size={15} />
                      </button>
                      <button type="button" className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:text-amber-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300" aria-label={`Edit ${user.name}`}>
                        <PencilLine size={15} />
                      </button>
                      <button type="button" className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:text-amber-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300" aria-label={`Suspend ${user.name}`}>
                        <ShieldOff size={15} />
                      </button>
                      <button type="button" className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:text-amber-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300" aria-label={`Delete ${user.name}`}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 p-3 lg:hidden">
        {users.map((user) => {
          const isSelected = selectedIds.includes(user.id)
          return (
            <motion.button
              whileTap={{ scale: 0.99 }}
              key={user.id}
              onClick={() => onOpenUser(user)}
              className="w-full rounded-[22px] border border-slate-200 bg-white/90 p-4 text-left shadow-sm dark:border-slate-700 dark:bg-slate-900/80"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <input type="checkbox" checked={isSelected} onChange={(event) => { event.stopPropagation(); onToggleSelect(user.id) }} aria-label={`Select ${user.name}`} className="h-4 w-4 rounded border-slate-300 dark:border-slate-600" />
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">{user.name}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{user.department} • {user.role}</p>
                  </div>
                </div>
                <UserStatusBadge status={user.status} />
              </div>
              <div className="mt-3 flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
                <span>{user.email}</span>
                <button type="button" className="rounded-full border border-slate-200 p-2 dark:border-slate-700 dark:bg-slate-800" aria-label={`More actions for ${user.name}`}>
                  <MoreHorizontal size={14} />
                </button>
              </div>
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}
