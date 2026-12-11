import { motion } from 'framer-motion'
import {
  FileText,
  Clock,
  Upload,
  Search,
  ScanLine,
  FolderOpen,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import StaffLayout from '../../layouts/StaffLayout'
import { useAuthContext } from '../../context/AuthContext'
import {
  subscribeToUserDocuments,
} from '../../supabase/documents'
import type { InstitutionDocument } from '../../supabase/documents'
import { getDisplayName } from '../../utils/fileNames'

export default function StaffDashboard() {
  const navigate = useNavigate()
  const { userProfile } = useAuthContext()

  const [documents, setDocuments] = useState<
    InstitutionDocument[]
  >([])

  const [loading, setLoading] = useState(true)
  useEffect(() => {
    if (!userProfile?.uid) {
      setDocuments([])
      setLoading(false)
      return
    }

    setLoading(true)

    const unsubscribe = subscribeToUserDocuments(
      userProfile.uid,
      userDocuments => {
        setDocuments(userDocuments)
        setLoading(false)
      },
      userProfile.department,
    )

    return () => {
      unsubscribe()
    }
  }, [
    userProfile?.uid,
    userProfile?.department,
  ])

  const userStats = useMemo(() => {
    return {
      total: documents.length,

      pending: documents.filter(
        document =>
          document.status ===
          'Pending Verification',
      ).length,

      verified: documents.filter(
        document =>
          document.status === 'Verified',
      ).length,

      returned: documents.filter(
        document =>
          document.status ===
          'Returned for Correction',
      ).length,
    }
  }, [documents])

  const getRelativeTime = (
    timestamp: string | null | undefined,
  ) => {
    if (!timestamp) {
      return 'Unknown date'
    }

    const date = new Date(timestamp)

    if (Number.isNaN(date.getTime())) {
      return 'Unknown date'
    }

    const now = new Date()
    const diffMs =
      now.getTime() - date.getTime()

    if (diffMs < 0) {
      return date.toLocaleDateString()
    }

    const diffHours = Math.floor(
      diffMs / (1000 * 60 * 60),
    )

    const diffDays = Math.floor(
      diffMs / (1000 * 60 * 60 * 24),
    )

    if (diffHours < 1) {
      return 'Just now'
    }

    if (diffHours < 24) {
      return `${diffHours} hours ago`
    }

    if (diffDays < 7) {
      return `${diffDays} days ago`
    }

    return date.toLocaleDateString()
  }

  const getDocumentTitle = (
    document: InstitutionDocument,
  ) => {
    return (
      document.metadata?.title ||
      getDisplayName(document)
    )
  }

  const getFileType = (
    document: InstitutionDocument,
  ) => {
    if (!document.fileType) {
      return 'FILE'
    }

    const parts =
      document.fileType.split('/')

    return (
      parts[1]?.toUpperCase() ||
      document.fileType.toUpperCase()
    )
  }

  const getStatusClass = (
    status: string | undefined,
  ) => {
    if (status === 'Verified') {
      return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300'
    }

    if (
      status ===
      'Pending Verification'
    ) {
      return 'bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300'
    }

    if (
      status ===
      'Returned for Correction'
    ) {
      return 'bg-red-100 text-red-700 dark:bg-red-400/15 dark:text-red-300'
    }

    if (status === 'Archived') {
      return 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
    }

    return 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
  }

  const recentDocuments = useMemo(() => {
    return [...documents]
      .sort((a, b) => {
        const dateA = a.uploadedAt
          ? new Date(
              a.uploadedAt,
            ).getTime()
          : 0

        const dateB = b.uploadedAt
          ? new Date(
              b.uploadedAt,
            ).getTime()
          : 0

        return dateB - dateA
      })
      .slice(0, 5)
  }, [documents])

  const staffName =
    userProfile?.fullName ||
    'Staff User'

  return (
    <StaffLayout>
      <motion.div
        initial={{
          opacity: 0,
          y: 20,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        className="space-y-6"
      >
        {/* Welcome Banner */}
        <div className="rounded-[28px] border border-yellow-500/20 bg-gradient-to-r from-yellow-50 to-amber-50 p-6 shadow-sm dark:border-yellow-400/20 dark:from-yellow-400/10 dark:to-amber-400/10">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Welcome back, {staffName}
          </h1>

          <p className="mt-2 text-slate-600 dark:text-slate-300">
            You have{' '}
            {userStats.pending}{' '}
            documents pending verification
            and {userStats.total}{' '}
            documents uploaded by you.
          </p>
        </div>

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: 'Total Documents',
              value: userStats.total,
              icon: (
                <FileText className="h-5 w-5" />
              ),
              description:
                'Your documents',
            },
            {
              label: 'Pending Review',
              value: userStats.pending,
              icon: (
                <Clock className="h-5 w-5" />
              ),
              description:
                'Awaiting verification',
            },
            {
              label: 'Verified',
              value: userStats.verified,
              icon: (
                <FolderOpen className="h-5 w-5" />
              ),
              description:
                'Approved documents',
            },
            {
              label: 'Returned',
              value: userStats.returned,
              icon: (
                <FileText className="h-5 w-5" />
              ),
              description:
                'Needs correction',
            },
          ].map(stat => (
            <div
              key={stat.label}
              className="rounded-[24px] border border-slate-200/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70"
            >
              <div className="flex items-center justify-between">
                <div className="rounded-2xl bg-yellow-400/15 p-2 text-yellow-600 dark:bg-yellow-400/15 dark:text-yellow-300">
                  {stat.icon}
                </div>

                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {stat.description}
                </span>
              </div>

              <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
                {stat.value}
              </p>

              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {stat.label}
              </p>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="rounded-[28px] border border-slate-200/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Quick Actions
          </h2>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: 'Upload Document',
                icon: (
                  <Upload className="h-5 w-5" />
                ),
                path: '/staff/upload',
                color:
                  'bg-emerald-50 text-emerald-600 dark:bg-emerald-400/15 dark:text-emerald-300',
              },
              {
                label: 'Scan Document',
                icon: (
                  <ScanLine className="h-5 w-5" />
                ),
                path: '/staff/scan',
                color:
                  'bg-blue-50 text-blue-600 dark:bg-blue-400/15 dark:text-blue-300',
              },
              {
                label: 'OCR Review',
                icon: (
                  <FileText className="h-5 w-5" />
                ),
                path: '/staff/ocr-review',
                color:
                  'bg-purple-50 text-purple-600 dark:bg-purple-400/15 dark:text-purple-300',
              },
              {
                label: 'Search Documents',
                icon: (
                  <Search className="h-5 w-5" />
                ),
                path: '/staff/search',
                color:
                  'bg-amber-50 text-amber-600 dark:bg-amber-400/15 dark:text-amber-300',
              },
            ].map(action => (
              <button
                key={action.label}
                type="button"
                onClick={() =>
                  navigate(action.path)
                }
                className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-left transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700"
              >
                <div
                  className={`rounded-xl p-2 ${action.color}`}
                >
                  {action.icon}
                </div>

                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  {action.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Recent Documents */}
        <div className="rounded-[28px] border border-slate-200/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Recent Documents
            </h2>

            <button
              type="button"
              onClick={() =>
                navigate(
                  '/staff/documents',
                )
              }
              className="text-sm font-medium text-yellow-600 hover:text-yellow-700 dark:text-yellow-400"
            >
              View All
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {loading ? (
              <div className="py-4 text-center text-slate-500 dark:text-slate-400">
                Loading documents...
              </div>
            ) : recentDocuments.length ===
              0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 py-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                You have not uploaded any
                documents yet.
              </div>
            ) : (
              recentDocuments.map(
                document => (
                  <div
                    key={document.id}
                    className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="rounded-xl bg-blue-50 p-2 text-blue-600 dark:bg-blue-400/15 dark:text-blue-300">
                        <FileText className="h-4 w-4" />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                          {getDocumentTitle(
                            document,
                          )}
                        </p>

                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {getFileType(
                            document,
                          )}{' '}
                          •{' '}
                          {getRelativeTime(
                            document.uploadedAt,
                          )}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`ml-3 shrink-0 rounded-full px-2 py-1 text-xs font-semibold ${getStatusClass(
                        document.status,
                      )}`}
                    >
                      {document.status ||
                        'Unknown'}
                    </span>
                  </div>
                ),
              )
            )}
          </div>
        </div>

      </motion.div>
    </StaffLayout>
  )
}