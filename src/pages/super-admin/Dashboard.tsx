import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import {
  Users,
  Building2,
  Settings2,
  ClipboardList,
  ArrowRight,
  RefreshCw,
} from 'lucide-react'
import { useState } from 'react'

import { useSuperAdmin } from '../../context/SuperAdminContext'

export default function SuperAdminDashboardPage() {
  const navigate = useNavigate()

  const {
    users,
    departmentAssignments,
    auditLogs,
    refreshData,
  } = useSuperAdmin()

  const [lastRefresh, setLastRefresh] =
    useState('Just now')

  /*
   * REFRESH DASHBOARD DATA.
   */
  const handleRefresh = async () => {
    try {
      await refreshData()
      setLastRefresh('Just now')
    } catch (error) {
      console.error(
        'Error refreshing data:',
        error,
      )

      alert(
        'Failed to refresh data. Please try again.',
      )
    }
  }

  const quickActions = [
    {
      title: 'Manage Department Admins',
      description:
        'Create, edit, deactivate, and reset credentials for Department Admin accounts',
      icon: Users,
      path: '/super-admin/users',
      color: 'bg-blue-500',
    },
    {
      title: 'Assign Departments',
      description:
        'Assign Admin to specific departments or offices',
      icon: Building2,
      path: '/super-admin/departments',
      color: 'bg-emerald-500',
    },
    {
      title: 'System Settings',
      description:
        'Configure file type limits, department list, and notification preferences',
      icon: Settings2,
      path: '/super-admin/settings',
      color: 'bg-amber-500',
    },
    {
      title: 'View Audit Log',
      description:
        'View record of account-provisioning actions with timestamps',
      icon: ClipboardList,
      path: '/super-admin/audit',
      color: 'bg-purple-500',
    },
  ]

  const formatLastLogin = (
    dateString: string,
  ) => {
    const date = new Date(dateString)
    const now = new Date()

    const diffMs =
      now.getTime() - date.getTime()

    const diffMins =
      Math.floor(diffMs / 60000)

    const diffHours =
      Math.floor(diffMs / 3600000)

    const diffDays =
      Math.floor(diffMs / 86400000)

    if (diffMins < 1) {
      return 'Just now'
    }

    if (diffMins < 60) {
      return `${diffMins} min ago`
    }

    if (diffHours < 24) {
      return `${diffHours} hour${
        diffHours > 1 ? 's' : ''
      } ago`
    }

    return `${diffDays} day${
      diffDays > 1 ? 's' : ''
    } ago`
  }

  return (
    <motion.div
      initial={{
        opacity: 0,
        y: 16,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      transition={{
        duration: 0.35,
      }}
      className="space-y-6"
    >
      {/* =================================================
          WELCOME
          ================================================= */}
      <section
        className="
          overflow-hidden
          rounded-[32px]
          border
          border-slate-200/80
          bg-white/70
          p-5
          shadow-[0_30px_90px_-30px_rgba(15,23,42,0.24)]
          backdrop-blur-xl
          dark:border-slate-700
          dark:bg-slate-900/70
        "
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">
              Welcome back, Super Admin
            </h1>

            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Technological Institute of
              the Philippines – Quezon City
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            className="
              rounded-2xl
              border
              border-slate-200
              bg-white/80
              px-3
              py-2
              text-sm
              font-semibold
              text-slate-700
              transition
              hover:bg-slate-100
              dark:border-slate-700
              dark:bg-slate-800/80
              dark:text-slate-200
              dark:hover:bg-slate-700
            "
          >
            <span className="flex items-center gap-2">
              <RefreshCw size={16} />
              Refresh Data
            </span>
          </button>
        </div>
      </section>

      {/* =================================================
          QUICK ACTIONS
          ================================================= */}
      <section>
        <h2 className="mb-4 text-xl font-semibold text-slate-900 dark:text-slate-100">
          Quick Actions
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((action) => {
            const Icon = action.icon

            return (
              <button
                key={action.path}
                type="button"
                onClick={() =>
                  navigate(action.path)
                }
                className="
                  group
                  flex
                  flex-col
                  items-start
                  rounded-2xl
                  border
                  border-slate-200/80
                  bg-white/70
                  p-5
                  text-left
                  shadow-sm
                  transition
                  hover:-translate-y-1
                  hover:shadow-md
                  dark:border-slate-700
                  dark:bg-slate-900/70
                "
              >
                <div
                  className={`mb-3 rounded-xl ${action.color} p-3 text-white`}
                >
                  <Icon size={24} />
                </div>

                <h3 className="mb-2 font-semibold text-slate-900 dark:text-slate-100">
                  {action.title}
                </h3>

                <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">
                  {action.description}
                </p>

                <div className="mt-auto flex items-center gap-1 text-sm font-semibold text-amber-600 dark:text-amber-400">
                  <span>
                    Go to page
                  </span>

                  <ArrowRight
                    size={16}
                    className="transition group-hover:translate-x-1"
                  />
                </div>
              </button>
            )
          })}
        </div>
      </section>

      {/* =================================================
          SYSTEM OVERVIEW
          ================================================= */}
      <section
        className="
          rounded-[32px]
          border
          border-slate-200/80
          bg-white/70
          p-5
          shadow-sm
          backdrop-blur-xl
          dark:border-slate-700
          dark:bg-slate-900/70
        "
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            System Overview
          </h2>

          <span className="text-sm text-slate-500 dark:text-slate-400">
            Last updated:{' '}
            {lastRefresh}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/70">
            <div className="text-sm text-slate-500 dark:text-slate-400">
              Total Department Admins
            </div>

            <div className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
              {
                users.filter(
                  (u) =>
                    u.role ===
                    'Department Admin',
                ).length
              }
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/70">
            <div className="text-sm text-slate-500 dark:text-slate-400">
              Total Staff
            </div>

            <div className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
              {
                users.filter(
                  (u) =>
                    u.role === 'Staff',
                ).length
              }
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/70">
            <div className="text-sm text-slate-500 dark:text-slate-400">
              Departments
            </div>

            <div className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
              {
                departmentAssignments.length
              }
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/70">
            <div className="text-sm text-slate-500 dark:text-slate-400">
              Recent Audit Actions
            </div>

            <div className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
              {auditLogs.length}
            </div>
          </div>
        </div>
      </section>

      {/* =================================================
          RECENT ACTIVITY
          ================================================= */}
      <section
        className="
          rounded-[32px]
          border
          border-slate-200/80
          bg-white/70
          p-5
          shadow-sm
          backdrop-blur-xl
          dark:border-slate-700
          dark:bg-slate-900/70
        "
      >
        <h2 className="mb-4 text-xl font-semibold text-slate-900 dark:text-slate-100">
          Recent Activity
        </h2>

        <div className="space-y-3">
          {auditLogs
            .slice(0, 5)
            .map((log) => (
              <div
                key={log.id}
                className="
                  flex
                  items-start
                  gap-3
                  rounded-xl
                  border
                  border-slate-100
                  bg-slate-50/50
                  p-3
                  dark:border-slate-800
                  dark:bg-slate-800/50
                "
              >
                <div
                  className={`mt-1 rounded-full p-2 ${
                    log.category ===
                    'Account Creation'
                      ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-400/15 dark:text-emerald-300'
                      : log.category ===
                          'Account Deactivation'
                        ? 'bg-red-100 text-red-600 dark:bg-red-400/15 dark:text-red-300'
                        : log.category ===
                            'Credential Reset'
                          ? 'bg-amber-100 text-amber-600 dark:bg-amber-400/15 dark:text-amber-300'
                          : log.category ===
                              'Department Assignment'
                            ? 'bg-blue-100 text-blue-600 dark:bg-blue-400/15 dark:text-blue-300'
                            : 'bg-purple-100 text-purple-600 dark:bg-purple-400/15 dark:text-purple-300'
                  }`}
                >
                  <ClipboardList size={16} />
                </div>

                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {log.action}
                    </p>

                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {formatLastLogin(
                        log.timestamp,
                      )}
                    </span>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {log.target}
                  </p>

                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    by {log.actor}
                  </p>
                </div>
              </div>
            ))}
        </div>
      </section>
    </motion.div>
  )
}