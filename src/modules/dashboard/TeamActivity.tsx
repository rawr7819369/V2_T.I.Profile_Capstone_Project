import {
  Activity,
  Loader2,
  CheckCircle,
  XCircle,
  Clock,
  Upload,
  Archive,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import DashboardCard from '../../components/admin/DashboardCard'
import { useTheme } from '../../components/admin/ThemeContext'
import { useAdminDocuments } from '../../hooks/useAdminDocuments'
import { getDisplayName } from '../../utils/fileNames'

function safeTimeAgo(value: string | null | undefined): string {
  try {
    if (!value) return '—'

    const ms = new Date(value).getTime()

    if (Number.isNaN(ms)) return '—'

    const diff = Date.now() - ms

    if (diff < 60_000) return 'just now'
    if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} min ago`
    if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} hr ago`

    const days = Math.floor(diff / 86_400_000)

    return `${days} day${days !== 1 ? 's' : ''} ago`
  } catch {
    return '—'
  }
}

function safeTimestamp(value: string | null | undefined): number {
  if (!value) return 0

  const timestamp = new Date(value).getTime()

  return Number.isNaN(timestamp) ? 0 : timestamp
}

function statusIcon(status: string) {
  switch (status) {
    case 'Verified':
      return <CheckCircle className="h-4 w-4 text-emerald-500" />

    case 'Returned for Correction':
      return <XCircle className="h-4 w-4 text-rose-500" />

    case 'Pending Verification':
      return <Clock className="h-4 w-4 text-amber-500" />

    case 'Archived':
      return <Archive className="h-4 w-4 text-violet-500" />

    default:
      return <Upload className="h-4 w-4 text-blue-500" />
  }
}

function actionLabel(status: string) {
  switch (status) {
    case 'Verified':
      return 'Approved document'

    case 'Returned for Correction':
      return 'Rejected document'

    case 'Pending Verification':
      return 'Submitted for review'

    case 'Archived':
      return 'Archived document'

    default:
      return 'Uploaded document'
  }
}

interface TeamActivityProps {
  isDark?: boolean
}

export default function TeamActivity({
  isDark: propIsDark = false,
}: TeamActivityProps) {
  const { isDark: themeIsDark } = useTheme()
  const isDark = propIsDark || themeIsDark
  const { docs, loading } = useAdminDocuments()

  // Use the 5 most recently updated docs as activity feed
  const recentActivity = [...docs]
    .sort((a, b) => {
      const ta = safeTimestamp(a.updatedAt ?? a.uploadedAt)
      const tb = safeTimestamp(b.updatedAt ?? b.uploadedAt)

      return tb - ta
    })
    .slice(0, 5)

  return (
    <DashboardCard
      title="Recent Activity"
      subtitle="Document updates in real time"
      icon={<Activity className="h-4 w-4" />}
      isDark={isDark}
    >
      {loading ? (
        <div className="flex items-center justify-center py-6">
          <Loader2 className="h-5 w-5 animate-spin text-amber-400" />
        </div>
      ) : recentActivity.length === 0 ? (
        <p
          className={`text-sm ${
            isDark ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          No recent activity.
        </p>
      ) : (
        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {recentActivity.map((doc) => (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                layout
                className={`rounded-2xl border p-3 ${
                  isDark
                    ? 'border-slate-700 bg-slate-800/70'
                    : 'border-slate-200 bg-slate-50/80'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {statusIcon(doc.status)}

                    <p
                      className={`truncate text-sm font-semibold ${
                        isDark
                          ? 'text-slate-100'
                          : 'text-slate-800'
                      }`}
                    >
                      {actionLabel(doc.status)}
                    </p>
                  </div>

                  <span
                    className={`shrink-0 text-xs ${
                      isDark
                        ? 'text-slate-400'
                        : 'text-slate-500'
                    }`}
                  >
                    {safeTimeAgo(doc.updatedAt ?? doc.uploadedAt)}
                  </span>
                </div>

                <p
                  className={`mt-1 truncate text-sm ${
                    isDark
                      ? 'text-slate-300'
                      : 'text-slate-600'
                  }`}
                >
                  {getDisplayName(doc)}
                </p>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </DashboardCard>
  )
}