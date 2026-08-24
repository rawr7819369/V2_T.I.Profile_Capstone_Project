import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { BarChart3, FileText, ScanSearch, Search, Upload, Workflow } from 'lucide-react'
import OCRStatCard from '../../components/ocr/OCRStatCard'
import { collection, query, where, onSnapshot } from 'firebase/firestore'
import { db } from '../../firebase/config'
import { useAuthContext } from '../../context/AuthContext'
import type { InstitutionDocument } from '../../firebase/documents'

interface OCRDashboardProps {
  onAction: (action: string) => void
}

interface OCRStats {
  completed: number
  processing: number
  waiting: number
  failed: number
}

const quickActions = [
  { id: 'upload', title: 'Upload Document', description: 'Queue a new OCR intake workflow', icon: <Upload className="h-5 w-5" /> },
  { id: 'scan', title: 'Scan Hardcopy', description: 'Digitize paper records with a guided scanner workspace', icon: <ScanSearch className="h-5 w-5" /> },
  { id: 'batch', title: 'View Document', description: 'Open the current document in the OCR workspace', icon: <Workflow className="h-5 w-5" /> },
  { id: 'search', title: 'OCR Search', description: 'Search extracted text and indexed metadata', icon: <Search className="h-5 w-5" /> },
  { id: 'history', title: 'OCR History', description: 'View recent OCR activity and document outcomes', icon: <BarChart3 className="h-5 w-5" /> },
]

export default function OCRDashboard({ onAction }: OCRDashboardProps) {
  const { userProfile } = useAuthContext()
  const [stats, setStats] = useState<OCRStats>({
    completed: 0,
    processing: 0,
    waiting: 0,
    failed: 0,
  })

  useEffect(() => {
    if (!userProfile) return

    const deptId = (userProfile.department || 'general').toLowerCase().trim()
    
    // Real-time listener for documents
    const q = query(
      collection(db, 'documents'),
      where('departmentId', '==', deptId)
    )

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const documents = snapshot.docs.map(doc => doc.data() as InstitutionDocument)
      
      const completed = documents.filter((doc) => doc.ocrProcessed && doc.tracking.status === 'approved').length
      const processing = documents.filter((doc) => doc.ocrProcessed && doc.tracking.status === 'pending_review').length
      const waiting = documents.filter((doc) => !doc.ocrProcessed).length
      const failed = documents.filter((doc) => doc.ocrProcessed && doc.tracking.status === 'rejected').length

      setStats({ completed, processing, waiting, failed })
    }, (error) => {
      console.error('Error loading OCR stats:', error)
    })

    return () => unsubscribe()
  }, [userProfile])

  const statsData = [
    { title: 'Completed', value: stats.completed.toString(), trend: 'Ready for review', icon: <FileText className="h-5 w-5" /> },
    { title: 'Processing', value: stats.processing.toString(), trend: 'Currently running', icon: <Workflow className="h-5 w-5" /> },
    { title: 'Waiting', value: stats.waiting.toString(), trend: 'Queued for start', icon: <Search className="h-5 w-5" /> },
    { title: 'Failed', value: stats.failed.toString(), trend: 'Needs attention', icon: <ScanSearch className="h-5 w-5" /> },
  ]

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statsData.map((item) => (
          <OCRStatCard key={item.title} {...item} />
        ))}
      </section>

      <section className="rounded-[28px] border border-yellow-500/20 bg-white/90 p-5 shadow-[0_20px_50px_rgba(15,23,42,0.08)] dark:border-slate-800 dark:bg-slate-950/95">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Quick actions</h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Launch OCR intake or scanning workflows instantly</p>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {quickActions.map((action) => (
            <motion.button key={action.title} whileHover={{ y: -2, scale: 1.01 }} onClick={() => onAction(action.id)} type="button" className="rounded-[22px] border border-yellow-500/20 bg-yellow-500/10 p-4 text-left shadow-sm transition hover:bg-yellow-500/15 dark:border-yellow-400/20 dark:bg-yellow-500/15 dark:text-white dark:hover:bg-yellow-500/20">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-yellow-400/15 text-yellow-600">{action.icon}</div>
              <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">{action.title}</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-200">{action.description}</p>
            </motion.button>
          ))}
        </div>
      </section>
    </div>
  )
}
