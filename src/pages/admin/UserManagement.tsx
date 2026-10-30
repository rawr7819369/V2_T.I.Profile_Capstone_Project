import { motion } from 'framer-motion'
import { useMemo, useState } from 'react'
import { ChevronRight, UsersRound } from 'lucide-react'
import AdminLayout from '../../layouts/AdminLayout'
import AllUsers from '../../modules/users/AllUsers'
import SuspendedUsers from '../../modules/users/SuspendedUsers'
import UserActivity from '../../modules/users/UserActivity'

const tabs = [
  { id: 'all-users', label: 'Staff Users' },
  { id: 'suspended-users', label: 'Suspended Users' },
  { id: 'user-activity', label: 'User Activity' },
]

export default function AdminUserManagementPage() {
  const [activeTab, setActiveTab] = useState('all-users')

  const tabContent = useMemo(() => {
    switch (activeTab) {
      case 'suspended-users':
        return <SuspendedUsers />
      case 'user-activity':
        return <UserActivity />
      default:
        return <AllUsers />
    }
  }, [activeTab])

  return (
    <AdminLayout>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="space-y-6"
      >
        <section className="rounded-[32px] border border-slate-200/80 bg-white/70 p-5 shadow-[0_30px_90px_-30px_rgba(15,23,42,0.24)] backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-600 dark:text-amber-400">
                <UsersRound size={16} />
                User Management
              </div>

              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">
                Admin · Staff User Management
              </h1>

              <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                <span>Dashboard</span>
                <ChevronRight size={14} />
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  Staff Users
                </span>
              </p>

              <p className="mt-1 inline-flex rounded-2xl border border-amber-200/70 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-700 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-300">
                ?? As Admin, you can create and manage Staff users only.
              </p>
            </div>
          </div>
        </section>

        <div className="flex flex-wrap gap-2 rounded-[24px] border border-slate-200/80 bg-white/70 p-2 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
          {tabs.map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-2xl px-4 py-2 text-sm font-semibold transition ${
                activeTab === tab.id
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {tabContent}
      </motion.div>
    </AdminLayout>
  )
}
