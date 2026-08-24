import { Users, Building2 } from 'lucide-react'
import { useAuditLog } from '../../context/AuditLogContext'
import { useAuthContext } from '../../context/AuthContext'
import { useState, useEffect } from 'react'

export default function ActiveStaffCount() {
  const { getActiveStaffCount, getTotalStaffCount } = useAuditLog()
  const { userProfile } = useAuthContext()
  const [totalStaffCount, setTotalStaffCount] = useState<number>(0)

  const deptId = (userProfile?.department || 'general').toLowerCase().trim()
  const activeStaffCount = getActiveStaffCount(deptId)

  useEffect(() => {
    const fetchTotalStaff = async () => {
      const total = await getTotalStaffCount(deptId)
      setTotalStaffCount(total)
    }
    fetchTotalStaff()
  }, [deptId, getTotalStaffCount])

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-amber-400/15 p-3 text-amber-600">
          <Users className="h-6 w-6" />
        </div>
        <div>
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Staff Count</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">
            {activeStaffCount} <span className="text-lg font-normal text-slate-500 dark:text-slate-400">/ {totalStaffCount}</span>
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Active / Total
          </p>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <Building2 className="h-3 w-3" />
        <span>{userProfile?.department || 'General'} Department</span>
      </div>
    </div>
  )
}
