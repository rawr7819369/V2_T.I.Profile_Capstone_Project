import AdminLayout from '../../layouts/AdminLayout.tsx'
import WelcomeBanner from '../../components/admin/WelcomeBanner.tsx'
import AuditLogViewer from '../../components/admin/AuditLogViewer.tsx'
import ActiveStaffCount from '../../components/admin/ActiveStaffCount.tsx'
import { useState, useEffect, useRef } from 'react'
import { collection, query, where, onSnapshot, type Unsubscribe } from 'firebase/firestore'
import { db } from '../../firebase/config'
import { useAuthContext } from '../../context/AuthContext'
import type { InstitutionDocument } from '../../firebase/documents'
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts'

const COLORS = {
  approved: '#10b981',
  rejected: '#ef4444',
  pending: '#f59e0b',
  draft: '#6b7280',
}

export default function Dashboard() {
  const { userProfile } = useAuthContext()
  const [documents, setDocuments] = useState<InstitutionDocument[]>([])
  const [stats, setStats] = useState({
    approved: 0,
    rejected: 0,
    pending: 0,
    draft: 0,
  })

  const unsubscribeRef = useRef<Unsubscribe | null>(null)

  useEffect(() => {
    if (!userProfile) return

    const deptId = (userProfile.department || 'general').toLowerCase().trim()

    const q = query(
      collection(db, 'documents'),
      where('departmentId', '==', deptId)
    )

    unsubscribeRef.current = onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs.map((d) => d.data() as InstitutionDocument)
        setDocuments(docs)
        
        // Calculate stats
        const stats = docs.reduce((acc, doc) => {
          const status = doc.tracking.status
          if (status === 'approved') acc.approved++
          else if (status === 'rejected') acc.rejected++
          else if (status === 'pending_review') acc.pending++
          else if (status === 'draft') acc.draft++
          return acc
        }, { approved: 0, rejected: 0, pending: 0, draft: 0 })
        
        setStats(stats)
      },
      (error) => {
        console.error('Error fetching dashboard data:', error)
      }
    )

    return () => {
      unsubscribeRef.current?.()
    }
  }, [userProfile])

  const chartData = [
    { name: 'Approved', value: stats.approved, color: COLORS.approved },
    { name: 'Rejected', value: stats.rejected, color: COLORS.rejected },
    { name: 'Pending', value: stats.pending, color: COLORS.pending },
    { name: 'Draft', value: stats.draft, color: COLORS.draft },
  ]

  const pendingDocuments = documents
    .filter(doc => doc.tracking.status === 'pending_review')
    .sort((a, b) => b.uploadedAt?.toMillis?.() - a.uploadedAt?.toMillis?.())
    .slice(0, 5)

  return (
    <AdminLayout>
      <div className="space-y-6">
        <WelcomeBanner />

        {/* Stats Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-[28px] border border-emerald-500/20 bg-emerald-50/50 p-6 dark:border-emerald-500/10 dark:bg-emerald-950/20">
            <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">Approved</p>
            <p className="mt-2 text-3xl font-bold text-emerald-900 dark:text-emerald-100">{stats.approved}</p>
          </div>
          <div className="rounded-[28px] border border-rose-500/20 bg-rose-50/50 p-6 dark:border-rose-500/10 dark:bg-rose-950/20">
            <p className="text-sm font-medium text-rose-700 dark:text-rose-400">Rejected</p>
            <p className="mt-2 text-3xl font-bold text-rose-900 dark:text-rose-100">{stats.rejected}</p>
          </div>
          <div className="rounded-[28px] border border-amber-500/20 bg-amber-50/50 p-6 dark:border-amber-500/10 dark:bg-amber-950/20">
            <p className="text-sm font-medium text-amber-700 dark:text-amber-400">Pending Review</p>
            <p className="mt-2 text-3xl font-bold text-amber-900 dark:text-amber-100">{stats.pending}</p>
          </div>
          <div className="rounded-[28px] border border-slate-500/20 bg-slate-50/50 p-6 dark:border-slate-500/10 dark:bg-slate-950/20">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-400">Draft</p>
            <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-slate-100">{stats.draft}</p>
          </div>
          <ActiveStaffCount />
        </div>

        {/* Charts and Notifications */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Pie Chart */}
          <div className="rounded-[28px] border border-slate-200/80 bg-white/80 p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Document Status Overview</h2>
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => percent && percent > 0 ? `${name}: ${(percent * 100).toFixed(0)}%` : ''}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Notifications */}
          <div className="rounded-[28px] border border-slate-200/80 bg-white/80 p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Pending Approvals</h2>
            <div className="mt-4 space-y-3">
              {pendingDocuments.length === 0 ? (
                <p className="text-sm text-slate-600 dark:text-slate-400">No pending approvals</p>
              ) : (
                pendingDocuments.map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/20">
                    <div>
                      <p className="font-medium text-slate-900 dark:text-slate-100">{doc.metadata.title}</p>
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        Submitted by {doc.uploadedBy} • {doc.uploadedAt?.toDate?.().toLocaleDateString() || 'Unknown date'}
                      </p>
                    </div>
                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                      Pending
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Document Submissions Table */}
        <div className="rounded-[28px] border border-slate-200/80 bg-white/80 p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Recent Submissions</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700">
                  <th className="pb-3 text-left text-sm font-medium text-slate-600 dark:text-slate-400">File Name</th>
                  <th className="pb-3 text-left text-sm font-medium text-slate-600 dark:text-slate-400">File Type</th>
                  <th className="pb-3 text-left text-sm font-medium text-slate-600 dark:text-slate-400">Submitted By</th>
                  <th className="pb-3 text-left text-sm font-medium text-slate-600 dark:text-slate-400">Date Submitted</th>
                  <th className="pb-3 text-left text-sm font-medium text-slate-600 dark:text-slate-400">Status</th>
                </tr>
              </thead>
              <tbody>
                {documents.slice(0, 10).map((doc) => (
                  <tr key={doc.id} className="border-b border-slate-100 dark:border-slate-800">
                    <td className="py-3 text-sm text-slate-900 dark:text-slate-100">{doc.metadata.title}</td>
                    <td className="py-3 text-sm text-slate-600 dark:text-slate-400">{doc.fileType?.split('/')[1]?.toUpperCase() || 'FILE'}</td>
                    <td className="py-3 text-sm text-slate-600 dark:text-slate-400">{doc.uploadedBy || 'Unknown'}</td>
                    <td className="py-3 text-sm text-slate-600 dark:text-slate-400">
                      {doc.uploadedAt?.toDate?.().toLocaleDateString() || 'Unknown'}
                    </td>
                    <td className="py-3">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        doc.tracking.status === 'approved' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' :
                        doc.tracking.status === 'rejected' ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300' :
                        doc.tracking.status === 'pending_review' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' :
                        'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                      }`}>
                        {doc.tracking.status.replace('_', ' ')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Audit Log */}
        <AuditLogViewer />
      </div>
    </AdminLayout>
  )
}
