import { motion } from 'framer-motion'
import { FileText, Clock, Upload, Search, Bell, ChevronRight, FolderOpen } from 'lucide-react'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import StaffLayout from '../../layouts/StaffLayout'
import { subscribeToUserDocuments } from '../../firebase/documents'
import { useAuthContext } from '../../context/AuthContext'
import type { InstitutionDocument } from '../../firebase/documents'

const searchShortcuts = [
  { label: 'Recent Uploads', path: '/staff/recent' },
  { label: 'Pending Documents', path: '/staff/submitted' },
  { label: 'Department Files', path: '/staff/filtered' },
  { label: 'Upload History', path: '/staff/upload-history' },
]

const mockAnnouncements = [
  { id: 1, title: 'System Maintenance Scheduled', date: 'July 28, 2026', priority: 'High' },
  { id: 2, title: 'New OCR Features Available', date: 'July 25, 2026', priority: 'Medium' },
  { id: 3, title: 'Document Retention Policy Update', date: 'July 20, 2026', priority: 'Low' },
]

export default function StaffDashboard() {
  const navigate = useNavigate()
  const { userProfile } = useAuthContext()
  const [documents, setDocuments] = useState<InstitutionDocument[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userProfile) return

    // Real-time listener for user documents
    const unsubscribeDocs = subscribeToUserDocuments(
      userProfile.uid,
      (userDocs) => {
        setDocuments(userDocs)
        setLoading(false)
      },
      userProfile.department?.toLowerCase()
    )

    return () => {
      unsubscribeDocs()
    }
  }, [userProfile?.uid])

  // Calculate stats from user's own documents
  const userStats = {
    total: documents.length,
    byStatus: {
      draft: documents.filter((d) => d.tracking.status === 'draft').length,
      pending_review: documents.filter((d) => d.tracking.status === 'pending_review').length,
      approved: documents.filter((d) => d.tracking.status === 'approved').length,
      rejected: documents.filter((d) => d.tracking.status === 'rejected').length,
      archived: documents.filter((d) => d.tracking.status === 'archived').length,
    },
  }

  const getRelativeTime = (timestamp: any) => {
    const date = new Date(timestamp.toMillis())
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

    if (diffHours < 1) return 'Just now'
    if (diffHours < 24) return `${diffHours} hours ago`
    if (diffDays < 7) return `${diffDays} days ago`
    return date.toLocaleDateString()
  }

  const recentDocuments = documents.slice(0, 5)
  const departmentDocuments = documents.slice(0, 5)

  return (
    <StaffLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        {/* Welcome Banner */}
        <div className="rounded-[28px] border border-yellow-500/20 bg-gradient-to-r from-yellow-50 to-amber-50 p-6 shadow-sm dark:border-yellow-400/20 dark:from-yellow-400/10 dark:to-amber-400/10">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Welcome back, Staff User</h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            You have {userStats?.byStatus?.pending_review || 0} documents pending verification and {userStats?.total || 0} documents uploaded by you.
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Total Documents', value: userStats?.total || 0, icon: <FileText className="h-5 w-5" />, trend: `${userStats?.total || 0} total` },
            { label: 'Pending Review', value: userStats?.byStatus?.pending_review || 0, icon: <Clock className="h-5 w-5" />, trend: 'Awaiting approval' },
            { label: 'Uploaded by You', value: documents.length, icon: <Upload className="h-5 w-5" />, trend: 'Your uploads' },
            { label: 'Approved', value: userStats?.byStatus?.approved || 0, icon: <FolderOpen className="h-5 w-5" />, trend: 'Verified docs' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-[24px] border border-slate-200/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
              <div className="flex items-center justify-between">
                <div className="rounded-2xl bg-yellow-400/15 p-2 text-yellow-600 dark:bg-yellow-400/15 dark:text-yellow-300">
                  {stat.icon}
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400">{stat.trend}</span>
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">{stat.value}</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="rounded-[28px] border border-slate-200/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Quick Actions</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Upload Document', icon: <Upload className="h-5 w-5" />, path: '/staff/upload', color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-400/15 dark:text-emerald-300' },
              { label: 'Scan Document', icon: <Search className="h-5 w-5" />, path: '/staff/scan', color: 'bg-blue-50 text-blue-600 dark:bg-blue-400/15 dark:text-blue-300' },
              { label: 'OCR Review', icon: <FileText className="h-5 w-5" />, path: '/staff/ocr-review', color: 'bg-purple-50 text-purple-600 dark:bg-purple-400/15 dark:text-purple-300' },
              { label: 'Search Documents', icon: <Search className="h-5 w-5" />, path: '/staff/search', color: 'bg-amber-50 text-amber-600 dark:bg-amber-400/15 dark:text-amber-300' },
            ].map((action) => (
              <button
                key={action.label}
                type="button"
                onClick={() => navigate(action.path)}
                className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-left transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700"
              >
                <div className={`rounded-xl p-2 ${action.color}`}>{action.icon}</div>
                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{action.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Recent Documents */}
        <div className="rounded-[28px] border border-slate-200/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Recent Documents</h2>
            <button onClick={() => navigate('/staff/documents')} className="text-sm font-medium text-yellow-600 hover:text-yellow-700 dark:text-yellow-400">View All</button>
          </div>
          <div className="mt-4 space-y-3">
            {loading ? (
              <div className="text-center py-4 text-slate-500">Loading...</div>
            ) : recentDocuments.length === 0 ? (
              <div className="text-center py-4 text-slate-500">No recent documents</div>
            ) : (
              recentDocuments.map((doc) => (
                <div key={doc.id} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-blue-50 p-2 text-blue-600 dark:bg-blue-400/15 dark:text-blue-300">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">{doc.metadata.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{doc.fileType.split('/')[1].toUpperCase()} • {getRelativeTime(doc.uploadedAt)}</p>
                    </div>
                  </div>
                  <span className={`rounded-full px-2 py-1 text-xs font-semibold ${doc.tracking.status === 'approved' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300' : doc.tracking.status === 'pending_review' ? 'bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300' : 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'}`}>
                    {doc.tracking.status.replace('_', ' ')}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Department Documents & Announcements */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Department Documents */}
          <div className="rounded-[28px] border border-slate-200/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Department Documents</h2>
              <button onClick={() => navigate('/staff/filtered')} className="text-sm font-medium text-yellow-600 hover:text-yellow-700 dark:text-yellow-400">View All</button>
            </div>
            <div className="mt-4 space-y-3">
              {loading ? (
                <div className="text-center py-4 text-slate-500">Loading...</div>
              ) : departmentDocuments.length === 0 ? (
                <div className="text-center py-4 text-slate-500">No department documents</div>
              ) : (
                departmentDocuments.map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800">
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-purple-50 p-2 text-purple-600 dark:bg-purple-400/15 dark:text-purple-300">
                        <FolderOpen className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-white">{doc.metadata.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{doc.departmentId} • {doc.fileType.split('/')[1].toUpperCase()}</p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Announcements */}
          <div className="rounded-[28px] border border-slate-200/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Announcements</h2>
              <button className="text-sm font-medium text-yellow-600 hover:text-yellow-700 dark:text-yellow-400">View All</button>
            </div>
            <div className="mt-4 space-y-3">
              {mockAnnouncements.map((announcement) => (
                <div key={announcement.id} className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800">
                  <div className={`rounded-xl p-2 ${announcement.priority === 'High' ? 'bg-red-50 text-red-600 dark:bg-red-400/15 dark:text-red-300' : announcement.priority === 'Medium' ? 'bg-amber-50 text-amber-600 dark:bg-amber-400/15 dark:text-amber-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'}`}>
                    <Bell className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-900 dark:text-white">{announcement.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{announcement.date}</p>
                  </div>
                  <span className={`rounded-full px-2 py-1 text-xs font-semibold ${announcement.priority === 'High' ? 'bg-red-100 text-red-700 dark:bg-red-400/15 dark:text-red-300' : announcement.priority === 'Medium' ? 'bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300' : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'}`}>
                    {announcement.priority}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Search Shortcuts */}
        <div className="rounded-[28px] border border-slate-200/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Search Shortcuts</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {searchShortcuts.map((shortcut) => (
              <button
                key={shortcut.label}
                type="button"
                onClick={() => navigate(shortcut.path)}
                className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {shortcut.label}
              </button>
            ))}
          </div>
        </div>
      </motion.div>
    </StaffLayout>
  )
}
