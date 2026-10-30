import AdminLayout from '../../layouts/AdminLayout.tsx'
import ActiveStaffCount from '../../components/admin/ActiveStaffCount.tsx'
import { useState, useEffect } from 'react'
import { supabase } from '../../supabase/config'
import { useAuthContext } from '../../context/AuthContext'
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip,
} from 'recharts'

type DocumentStatus =
  | 'draft'
  | 'Pending Verification'
  | 'Verified'
  | 'Returned for Correction'
  | 'Archived'
  | 'deleted'

interface DashboardDocument {
  id: string
  file_name: string | null
  file_type: string | null
  uploaded_by: string | null
  uploaded_at: string | null
  updated_at: string | null
  department_id: string | null
  assigned_to: string[] | null
  status: string | null
  metadata: Record<string, unknown> | null
}

interface DashboardStats {
  approved: number
  rejected: number
  pending: number
  draft: number
}

const COLORS = {
  approved: '#10b981',
  rejected: '#ef4444',
  pending: '#f59e0b',
  draft: '#6b7280',
}

function getGreeting(): string {
  const hour = new Date().getHours()

  if (hour < 12) return 'Good Morning'
  if (hour < 18) return 'Good Afternoon'

  return 'Good Evening'
}

function getFirstName(
  fullName: string | null | undefined
): string {
  if (!fullName?.trim()) return 'Admin'

  return fullName.trim().split(/\s+/)[0]
}

function getDocumentTitle(document: DashboardDocument): string {
  const metadata = document.metadata

  if (
    metadata &&
    typeof metadata.title === 'string' &&
    metadata.title.trim()
  ) {
    return metadata.title
  }

  return document.file_name || 'Untitled Document'
}

function getFileType(fileType: string | null): string {
  if (!fileType) return 'FILE'

  const normalized = fileType.toLowerCase()

  if (normalized.includes('pdf')) return 'PDF'

  if (
    normalized.includes('jpeg') ||
    normalized.includes('jpg')
  ) {
    return 'JPG'
  }

  if (normalized.includes('png')) return 'PNG'

  const extension = normalized.split('/')[1]

  return extension ? extension.toUpperCase() : 'FILE'
}

function formatDate(value: string | null): string {
  if (!value) return 'Unknown'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Unknown'
  }

  return date.toLocaleDateString()
}

function normalizeStatus(value: string | null): DocumentStatus {
  switch (value) {
    case 'Verified':
      return 'Verified'

    case 'Returned for Correction':
      return 'Returned for Correction'

    case 'Pending Verification':
      return 'Pending Verification'

    case 'Archived':
      return 'Archived'

    case 'deleted':
      return 'deleted'

    case 'draft':
    default:
      return 'draft'
  }
}

export default function Dashboard() {
  const { userProfile } = useAuthContext()

  const [greeting, setGreeting] = useState<string>(getGreeting)

  const [documents, setDocuments] = useState<
    DashboardDocument[]
  >([])

  const [stats, setStats] = useState<DashboardStats>({
    approved: 0,
    rejected: 0,
    pending: 0,
    draft: 0,
  })

  // Update the greeting automatically as the local time changes.
  useEffect(() => {
    const updateGreeting = () => {
      setGreeting(getGreeting())
    }

    const intervalId = window.setInterval(
      updateGreeting,
      60_000
    )

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        updateGreeting()
      }
    }

    document.addEventListener(
      'visibilitychange',
      handleVisibilityChange
    )

    return () => {
      window.clearInterval(intervalId)

      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange
      )
    }
  }, [])

  useEffect(() => {
    if (!userProfile) {
      setDocuments([])

      setStats({
        approved: 0,
        rejected: 0,
        pending: 0,
        draft: 0,
      })

      return
    }

    let active = true

    const loadDashboard = async () => {
      try {
        const { data, error } = await supabase
          .from('documents')
          .select(`
            id,
            file_name,
            file_type,
            uploaded_by,
            uploaded_at,
            updated_at,
            department_id,
            assigned_to,
            status,
            metadata
          `)
          .order('uploaded_at', {
            ascending: false,
          })

        if (error) {
          throw error
        }

        if (!active) return

        const rows = (data || []) as DashboardDocument[]

        setDocuments(rows)

        const nextStats = rows.reduce<DashboardStats>(
          (accumulator, document) => {
            const status = normalizeStatus(document.status)

            if (status === 'Verified') {
              accumulator.approved += 1
            } else if (
              status === 'Returned for Correction'
            ) {
              accumulator.rejected += 1
            } else if (
              status === 'Pending Verification'
            ) {
              accumulator.pending += 1
            } else if (status === 'draft') {
              accumulator.draft += 1
            }

            return accumulator
          },
          {
            approved: 0,
            rejected: 0,
            pending: 0,
            draft: 0,
          }
        )

        setStats(nextStats)
      } catch (error) {
        console.error(
          'Error fetching dashboard data:',
          error
        )

        if (active) {
          setDocuments([])

          setStats({
            approved: 0,
            rejected: 0,
            pending: 0,
            draft: 0,
          })
        }
      }
    }

    void loadDashboard()

    const channel = supabase
      .channel(`admin-dashboard-${userProfile.uid}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'documents',
        },
        () => {
          void loadDashboard()
        }
      )
      .subscribe()

    return () => {
      active = false
      void supabase.removeChannel(channel)
    }
  }, [userProfile])

  const chartData = [
    {
      name: 'Approved',
      value: stats.approved,
      color: COLORS.approved,
    },
    {
      name: 'Rejected',
      value: stats.rejected,
      color: COLORS.rejected,
    },
    {
      name: 'Pending',
      value: stats.pending,
      color: COLORS.pending,
    },
    {
      name: 'Draft',
      value: stats.draft,
      color: COLORS.draft,
    },
  ]

  const pendingDocuments = documents
    .filter(
      (document) =>
        normalizeStatus(document.status) ===
        'Pending Verification'
    )
    .slice(0, 5)

  const adminName = getFirstName(userProfile?.fullName)

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Dashboard Welcome Bar */}
        <section className="relative overflow-hidden rounded-[28px] border border-blue-200/70 bg-gradient-to-r from-blue-50 via-white to-indigo-50 p-6 shadow-sm dark:border-blue-900/60 dark:from-[#020618] dark:via-slate-950 dark:to-blue-950/40 sm:p-8">
          <div
            className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-blue-400/10 blur-3xl"
            aria-hidden="true"
          />

          <div
            className="pointer-events-none absolute -bottom-20 right-1/4 h-40 w-40 rounded-full bg-indigo-400/10 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative z-10">
            <p className="text-sm font-semibold tracking-wide text-blue-700 dark:text-blue-300">
              T.I.Pro-File Administration
            </p>

            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {greeting}, {adminName}!
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300 sm:text-base">
              Welcome to your admin dashboard. Review document
              submissions, monitor verification progress, and
              manage your department&apos;s records in one place.
            </p>
          </div>
        </section>

        {/* Stats Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-[28px] border border-emerald-500/20 bg-emerald-50/50 p-6 dark:border-emerald-500/10 dark:bg-emerald-950/20">
            <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
              Approved
            </p>

            <p className="mt-2 text-3xl font-bold text-emerald-900 dark:text-emerald-100">
              {stats.approved}
            </p>
          </div>

          <div className="rounded-[28px] border border-rose-500/20 bg-rose-50/50 p-6 dark:border-rose-500/10 dark:bg-rose-950/20">
            <p className="text-sm font-medium text-rose-700 dark:text-rose-400">
              Rejected
            </p>

            <p className="mt-2 text-3xl font-bold text-rose-900 dark:text-rose-100">
              {stats.rejected}
            </p>
          </div>

          <div className="rounded-[28px] border border-amber-500/20 bg-amber-50/50 p-6 dark:border-amber-500/10 dark:bg-amber-950/20">
            <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
              Pending Review
            </p>

            <p className="mt-2 text-3xl font-bold text-amber-900 dark:text-amber-100">
              {stats.pending}
            </p>
          </div>

          <div className="rounded-[28px] border border-slate-500/20 bg-slate-50/50 p-6 dark:border-slate-500/10 dark:bg-slate-950/20">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-400">
              Draft
            </p>

            <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-slate-100">
              {stats.draft}
            </p>
          </div>

          <ActiveStaffCount />
        </div>

        {/* Charts and Pending Approvals */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Pie Chart */}
          <div className="rounded-[28px] border border-slate-200/80 bg-white/80 p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Document Status Overview
            </h2>

            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) =>
                      percent && percent > 0
                        ? `${name}: ${(percent * 100).toFixed(0)}%`
                        : ''
                    }
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.color}
                      />
                    ))}
                  </Pie>

                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Pending Approvals */}
          <div className="rounded-[28px] border border-slate-200/80 bg-white/80 p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Pending Approvals
            </h2>

            <div className="mt-4 space-y-3">
              {pendingDocuments.length === 0 ? (
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  No pending approvals
                </p>
              ) : (
                pendingDocuments.map((document) => (
                  <div
                    key={document.id}
                    className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/20"
                  >
                    <div className="min-w-0">
                      <p className="break-words font-medium text-slate-900 dark:text-slate-100">
                        {getDocumentTitle(document)}
                      </p>

                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        Submitted by{' '}
                        {document.uploaded_by || 'Unknown'}{' '}
                        • {formatDate(document.uploaded_at)}
                      </p>
                    </div>

                    <span className="ml-3 shrink-0 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                      Pending
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Recent Submissions */}
        <div className="rounded-[28px] border border-slate-200/80 bg-white/80 p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Recent Submissions
          </h2>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700">
                  <th className="pb-3 text-left text-sm font-medium text-slate-600 dark:text-slate-400">
                    File Name
                  </th>

                  <th className="pb-3 text-left text-sm font-medium text-slate-600 dark:text-slate-400">
                    File Type
                  </th>

                  <th className="pb-3 text-left text-sm font-medium text-slate-600 dark:text-slate-400">
                    Submitted By
                  </th>

                  <th className="pb-3 text-left text-sm font-medium text-slate-600 dark:text-slate-400">
                    Date Submitted
                  </th>

                  <th className="pb-3 text-left text-sm font-medium text-slate-600 dark:text-slate-400">
                    Status
                  </th>
                </tr>
              </thead>

              <tbody>
                {documents.slice(0, 10).map((document) => {
                  const status = normalizeStatus(document.status)

                  return (
                    <tr
                      key={document.id}
                      className="border-b border-slate-100 dark:border-slate-800"
                    >
                      <td className="py-3 text-sm text-slate-900 dark:text-slate-100">
                        {getDocumentTitle(document)}
                      </td>

                      <td className="py-3 text-sm text-slate-600 dark:text-slate-400">
                        {getFileType(document.file_type)}
                      </td>

                      <td className="py-3 text-sm text-slate-600 dark:text-slate-400">
                        {document.uploaded_by || 'Unknown'}
                      </td>

                      <td className="py-3 text-sm text-slate-600 dark:text-slate-400">
                        {formatDate(document.uploaded_at)}
                      </td>

                      <td className="py-3">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            status === 'Verified'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                              : status === 'Returned for Correction'
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
                                : status === 'Pending Verification'
                                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                                  : status === 'Archived'
                                    ? 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                                    : 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}