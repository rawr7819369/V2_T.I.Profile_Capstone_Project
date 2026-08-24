import ProfileCard from '../../components/profile/ProfileCard'
import PermissionBadge from '../../components/profile/PermissionBadge'

const permissions = [
  'Full system access',
  'User management',
  'Department management',
  'Roles & permissions',
  'Security center',
  'Audit logs',
  'Reports',
  'Backup & recovery',
  'License management',
  'System settings',
  'Maintenance mode',
  'Integrations',
  'Announcement center',
]

export default function RolePermissions() {
  return (
    <ProfileCard title="Role & permissions" subtitle="Institutional authority and operational scope">
      <div className="rounded-[24px] border border-slate-200 bg-white/70 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800/70">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-slate-400 dark:text-slate-300">Role</p>
            <p className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-100">Super Administrator</p>
          </div>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-700">Highest privilege</span>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {permissions.map((permission) => (
            <PermissionBadge key={permission} label={permission} />
          ))}
        </div>
      </div>
    </ProfileCard>
  )
}
