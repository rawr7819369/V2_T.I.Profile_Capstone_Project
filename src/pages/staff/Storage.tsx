import { motion } from 'framer-motion'
import { HardDrive, Cloud, FileText, Image, FileSpreadsheet } from 'lucide-react'
import { useState, useEffect } from 'react'
import StaffLayout from '../../layouts/StaffLayout'
import { getUserDocuments, getDocumentStats } from '../../firebase/documents'
import { useAuthContext } from '../../context/AuthContext'

const ALLOCATED_STORAGE_GB = 50

export default function StaffStorage() {
  const { userProfile } = useAuthContext()
  const [documents, setDocuments] = useState<any[]>([])
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadStorageData()
    // Set up periodic refresh for real-time updates
    const interval = setInterval(() => {
      loadStorageData()
    }, 10000) // Refresh every 10 seconds

    return () => clearInterval(interval)
  }, [userProfile])

  const loadStorageData = async () => {
    if (!userProfile) return
    setLoading(true)
    try {
      const [userDocs, docStats] = await Promise.all([
        getUserDocuments(userProfile.uid, userProfile.department?.toLowerCase()),
        getDocumentStats(userProfile.department?.toLowerCase())
      ])
      setDocuments(userDocs)
      setStats(docStats)
    } catch (error) {
      console.error('Error loading storage data:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
  }

  const calculateStorageBreakdown = () => {
    let pdfSize = 0
    let spreadsheetSize = 0
    let imageSize = 0
    let otherSize = 0

    documents.forEach((doc) => {
      const fileType = doc.fileType.toLowerCase()
      if (fileType.includes('pdf')) {
        pdfSize += doc.fileSize
      } else if (fileType.includes('sheet') || fileType.includes('excel') || fileType.includes('csv')) {
        spreadsheetSize += doc.fileSize
      } else if (fileType.includes('image') || fileType.includes('jpg') || fileType.includes('png') || fileType.includes('jpeg')) {
        imageSize += doc.fileSize
      } else {
        otherSize += doc.fileSize
      }
    })

    const totalSize = pdfSize + spreadsheetSize + imageSize + otherSize
    const total = totalSize || 1 // Avoid division by zero

    return {
      pdf: { size: pdfSize, percentage: (pdfSize / total) * 100 },
      spreadsheet: { size: spreadsheetSize, percentage: (spreadsheetSize / total) * 100 },
      image: { size: imageSize, percentage: (imageSize / total) * 100 },
      other: { size: otherSize, percentage: (otherSize / total) * 100 },
      total: totalSize,
    }
  }

  const breakdown = calculateStorageBreakdown()
  const usedGB = breakdown.total / (1024 * 1024 * 1024)
  const remainingGB = ALLOCATED_STORAGE_GB - usedGB
  const usagePercentage = (usedGB / ALLOCATED_STORAGE_GB) * 100
  const storageHealth = usagePercentage < 50 ? 'Optimal' : usagePercentage < 80 ? 'Good' : 'Warning'

  return (
    <StaffLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Staff Storage Overview</h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            Monitor storage usage for your uploaded documents and assigned department folder quota.
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-slate-500">Loading storage data...</div>
          </div>
        ) : (
          <>
            {/* Quota Progress Banner */}
            <div className="rounded-[28px] border border-slate-200/80 bg-white/70 p-6 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div className="flex items-center gap-4">
                  <div className="rounded-2xl bg-yellow-400/20 p-3.5 text-yellow-600 dark:bg-yellow-400/15 dark:text-yellow-300">
                    <HardDrive className="h-8 w-8" />
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">Department Scope Storage</p>
                    <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
                      {formatBytes(breakdown.total)} used <span className="text-sm font-normal text-slate-500">/ {ALLOCATED_STORAGE_GB} GB allocated</span>
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {userProfile?.department || 'Your Department'} • {remainingGB.toFixed(1)} GB space remaining
                    </p>
                  </div>
                </div>
                <span className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                  storageHealth === 'Optimal' 
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300'
                    : storageHealth === 'Good'
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300'
                    : 'bg-red-100 text-red-800 dark:bg-red-400/15 dark:text-red-300'
                }`}>
                  {storageHealth} Storage Health
                </span>
              </div>

              <div className="mt-6">
                <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div 
                    className="h-full rounded-full bg-gradient-to-r from-yellow-400 to-amber-500" 
                    style={{ width: `${Math.min(usagePercentage, 100)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Storage Breakdown Cards */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-[24px] border border-slate-200/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
                <div className="flex items-center justify-between">
                  <span className="rounded-xl bg-blue-50 p-2.5 text-blue-600 dark:bg-blue-400/15 dark:text-blue-300">
                    <FileText className="h-5 w-5" />
                  </span>
                  <span className="text-xs text-slate-500">{breakdown.pdf.percentage.toFixed(0)}% of total</span>
                </div>
                <p className="mt-3 text-xl font-bold text-slate-900 dark:text-white">{formatBytes(breakdown.pdf.size)}</p>
                <p className="text-xs text-slate-500">PDF Documents (Memos & Policies)</p>
              </div>

              <div className="rounded-[24px] border border-slate-200/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
                <div className="flex items-center justify-between">
                  <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600 dark:bg-emerald-400/15 dark:text-emerald-300">
                    <FileSpreadsheet className="h-5 w-5" />
                  </span>
                  <span className="text-xs text-slate-500">{breakdown.spreadsheet.percentage.toFixed(0)}% of total</span>
                </div>
                <p className="mt-3 text-xl font-bold text-slate-900 dark:text-white">{formatBytes(breakdown.spreadsheet.size)}</p>
                <p className="text-xs text-slate-500">Spreadsheets & Data Sheets</p>
              </div>

              <div className="rounded-[24px] border border-slate-200/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
                <div className="flex items-center justify-between">
                  <span className="rounded-xl bg-purple-50 p-2.5 text-purple-600 dark:bg-purple-400/15 dark:text-purple-300">
                    <Image className="h-5 w-5" />
                  </span>
                  <span className="text-xs text-slate-500">{breakdown.image.percentage.toFixed(0)}% of total</span>
                </div>
                <p className="mt-3 text-xl font-bold text-slate-900 dark:text-white">{formatBytes(breakdown.image.size)}</p>
                <p className="text-xs text-slate-500">Scanned Hardcopy Images</p>
              </div>
            </div>

            {/* Document Count Stats */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-[24px] border border-slate-200/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{documents.length}</p>
                <p className="text-sm text-slate-600 dark:text-slate-300">Total Documents</p>
              </div>
              <div className="rounded-[24px] border border-slate-200/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{documents.filter(d => d.ocrProcessed).length}</p>
                <p className="text-sm text-slate-600 dark:text-slate-300">OCR Processed</p>
              </div>
              <div className="rounded-[24px] border border-slate-200/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats?.byStatus?.approved || 0}</p>
                <p className="text-sm text-slate-600 dark:text-slate-300">Approved</p>
              </div>
              <div className="rounded-[24px] border border-slate-200/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats?.byStatus?.pending_review || 0}</p>
                <p className="text-sm text-slate-600 dark:text-slate-300">Pending Review</p>
              </div>
            </div>

            {/* Institutional Policy Notice */}
            <div className="rounded-[28px] border border-slate-200/80 bg-slate-950 p-6 text-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <Cloud className="h-5 w-5 text-yellow-400" />
                <h4 className="font-semibold text-white">Staff Storage Policy Notice</h4>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                Storage limit is monitored by system administrators. Files uploaded by staff users are automatically optimized upon OCR indexing. Archived documents older than 5 years are automatically backed up to long-term cold storage.
              </p>
            </div>
          </>
        )}
      </motion.div>
    </StaffLayout>
  )
}
