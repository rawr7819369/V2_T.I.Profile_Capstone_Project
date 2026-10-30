import { useEffect, useState } from 'react'
import { Users, Building2 } from 'lucide-react'
import { supabase } from '../../supabase/config'
import { useAuthContext } from '../../context/AuthContext'

export default function ActiveStaffCount() {
  const { userProfile } = useAuthContext()

  const [totalStaffCount, setTotalStaffCount] = useState(0)
  const [activeStaffCount, setActiveStaffCount] = useState(0)

  const department = userProfile?.department || 'General'

  const loadStaffCount = async () => {
    try {
      const { data, error } = await supabase.rpc(
        'get_department_staff_count',
      )

      if (error) {
        console.error(
          '[ActiveStaffCount] Failed to load staff count:',
          error,
        )
        return
      }

      const result = Array.isArray(data) ? data[0] : data

      setTotalStaffCount(Number(result?.total_staff ?? 0))
      setActiveStaffCount(Number(result?.active_staff ?? 0))
    } catch (error) {
      console.error(
        '[ActiveStaffCount] Unexpected error:',
        error,
      )
    }
  }

  useEffect(() => {
    if (!userProfile) return

    void loadStaffCount()

    const channel = supabase
      .channel('admin-staff-count')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles',
        },
        () => {
          void loadStaffCount()
        },
      )
      .subscribe((status) => {
        console.log(
          '[ActiveStaffCount] Realtime status:',
          status,
        )
      })

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [userProfile?.email])

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-amber-400/15 p-3 text-amber-600">
          <Users className="h-6 w-6" />
        </div>

        <div>
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
            Staff Count
          </p>

          <p className="text-2xl font-bold text-slate-900 dark:text-white">
            {activeStaffCount}{' '}
            <span className="text-lg font-normal text-slate-500 dark:text-slate-400">
              / {totalStaffCount}
            </span>
          </p>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Active / Total
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <Building2 className="h-3 w-3" />
        <span>{department} Department</span>
      </div>
    </div>
  )
}