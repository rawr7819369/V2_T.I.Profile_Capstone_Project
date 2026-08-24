import { AlertTriangle, CheckCircle2, Clock3 } from 'lucide-react'
import OCRStatCard from '../../components/ocr/OCRStatCard'

interface OCRAnalyticsProps {
  queueItems: Array<{
    status: 'Processing' | 'Waiting' | 'Completed' | 'Failed'
  }>
}

export default function OCRAnalytics({ queueItems }: OCRAnalyticsProps) {
  const completed = queueItems.filter((item) => item.status === 'Completed').length
  const processing = queueItems.filter((item) => item.status === 'Processing').length
  const failed = queueItems.filter((item) => item.status === 'Failed').length
  const waiting = queueItems.filter((item) => item.status === 'Waiting').length

  return (
    <div className="rounded-[28px] border border-yellow-500/20 bg-white/90 p-5 shadow-[0_20px_50px_rgba(15,23,42,0.08)]">
      <h3 className="text-lg font-semibold text-slate-900">OCR activity summary</h3>
      <div className="mt-4 grid gap-4 md:grid-cols-4">
        <OCRStatCard title="Completed" value={`${completed}`} trend="Ready for review" icon={<CheckCircle2 className="h-5 w-5" />} />
        <OCRStatCard title="Processing" value={`${processing}`} trend="Currently running" icon={<Clock3 className="h-5 w-5" />} />
        <OCRStatCard title="Waiting" value={`${waiting}`} trend="Queued for start" icon={<Clock3 className="h-5 w-5" />} />
        <OCRStatCard title="Failed" value={`${failed}`} trend="Needs attention" icon={<AlertTriangle className="h-5 w-5" />} />
      </div>
    </div>
  )
}
