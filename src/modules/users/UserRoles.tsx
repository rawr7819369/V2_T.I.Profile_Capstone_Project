import { motion } from 'framer-motion'

const roles = [
  { name: 'Super Admin', users: 3, permissions: 'Full system control' },
]

export default function UserRoles() {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }} className="grid gap-4 lg:grid-cols-2">
      {roles.map((role) => (
        <div key={role.name} className="rounded-[24px] border border-slate-200 bg-white/80 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-lg font-semibold text-slate-900">{role.name}</p>
              <p className="text-sm text-slate-500">{role.permissions}</p>
            </div>
            <div className="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-700">{role.users} users</div>
          </div>
        </div>
      ))}
    </motion.div>
  )
}
