import { ScanSearch, Loader2 } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import DashboardCard from '../../components/admin/DashboardCard'
import { useTheme } from '../../components/admin/ThemeContext'
import { useAdminDocuments } from '../../hooks/useAdminDocuments'
import { getDisplayName } from '../../utils/fileNames'

interface OCRQueueProps {
  isDark?: boolean
}

export default function OCRQueue({
  isDark: propIsDark = false,
}: OCRQueueProps) {
  const { isDark: themeIsDark } = useTheme()
  const isDark = propIsDark || themeIsDark
  const { docs, loading } = useAdminDocuments()

  // Show documents pending OCR or recently OCR-processed
  const pending = docs
    .filter(d => !d.ocrProcessed)
    .slice(0, 3)

  const processed = docs
    .filter(d => d.ocrProcessed)
    .slice(0, 2)

  const queueItems = [...pending, ...processed].slice(0, 5)

  return (
    <DashboardCard
      title="OCR Queue"
      subtitle={`${pending.length} file${
        pending.length !== 1 ? 's' : ''
      } pending processing`}
      icon={<ScanSearch className="h-4 w-4" />}
      isDark={isDark}
    >
      {loading ? (
        <div className="flex items-center justify-center py-6">
          <Loader2 className="h-5 w-5 animate-spin text-amber-400" />
        </div>
      ) : queueItems.length === 0 ? (
        <p
          className={`text-sm ${
            isDark
              ? 'text-slate-400'
              : 'text-slate-500'
          }`}
        >
          No documents in queue.
        </p>
      ) : (
        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {queueItems.map(doc => (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                layout
                className={`flex items-center justify-between rounded-2xl border px-3 py-3 ${
                  isDark
                    ? 'border-slate-700 bg-slate-800/70'
                    : 'border-slate-200 bg-slate-50/80'
                }`}
              >
                <div className="min-w-0">
                  <p
                    className={`truncate text-sm font-semibold ${
                      isDark
                        ? 'text-slate-100'
                        : 'text-slate-800'
                    }`}
                  >
                    {getDisplayName(doc)}
                  </p>

                  <p
                    className={`text-xs ${
                      isDark
                        ? 'text-slate-400'
                        : 'text-slate-500'
                    }`}
                  >
                    {doc.ocrProcessed
                      ? `Processed · ${Math.round(
                          (doc.ocrConfidence || 0) * 100,
                        )}% conf.`
                      : 'Pending OCR'}
                  </p>
                </div>

                <span
                  className={`ml-2 shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                    doc.ocrProcessed
                      ? 'bg-emerald-100 text-emerald-700'
                      : doc.status ===
                          'Pending Verification'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {doc.ocrProcessed
                    ? 'Complete'
                    : doc.status ===
                        'Pending Verification'
                      ? 'Review'
                      : 'Queued'}
                </span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </DashboardCard>
  )
}