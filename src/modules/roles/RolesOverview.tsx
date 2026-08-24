import { motion } from 'framer-motion'
import RoleCard from '../../components/roles/RoleCard'
import type { RoleRecord } from '../../pages/super-admin/RolesPermissions'

interface RolesOverviewProps {
  roles: RoleRecord[]
  selectedRoleId: string
  onSelectRole: (roleId: string) => void
}

export default function RolesOverview({ roles, selectedRoleId, onSelectRole }: RolesOverviewProps) {
  return (
    <div className="grid gap-4 xl:grid-cols-3">
      {roles.map((role, index) => {
        const accent = role.id === 'super-admin' ? 'from-amber-500 to-orange-500' : role.id === 'department-admin' ? 'from-sky-500 to-cyan-500' : 'from-emerald-500 to-lime-500'
        return (
          <motion.div key={role.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }}>
            <RoleCard
              role={role}
              accent={accent}
              selected={role.id === selectedRoleId}
              onSelect={() => onSelectRole(role.id)}
            />
          </motion.div>
        )
      })}
    </div>
  )
}
