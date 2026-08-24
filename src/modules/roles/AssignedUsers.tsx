import type { AssignedUser } from '../../pages/super-admin/RolesPermissions'

interface AssignedUsersProps {
  users: AssignedUser[]
  roleName: string
}

export default function AssignedUsers({ users, roleName }: AssignedUsersProps) {
  if (!users.length) {
    return (
      <div className="rounded-[28px] border border-slate-200/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Assigned Users</h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">No matches for this search query yet.</p>
      </div>
    )
  }

  return (
    <div className="rounded-[28px] border border-slate-200/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Assigned Users</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">{roleName} assignments</p>
        </div>
        <div className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{users.length} users</div>
      </div>

      <div className="mt-4 space-y-3">
        {users.map((user) => (
          <div key={user.id} className="flex items-center justify-between rounded-[20px] border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/70">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 font-semibold text-slate-900">{user.initials}</div>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{user.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{user.department}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">{user.status}</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
