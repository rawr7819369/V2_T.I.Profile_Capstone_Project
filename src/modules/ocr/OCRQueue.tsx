import { motion } from 'framer-motion'
import { FileText, PlayCircle, Check, X } from 'lucide-react'

interface OCRQueueProps {
  queueItems: Array<{
    id: string
    name: string
    date: string
    status: 'Processing' | 'Waiting' | 'Completed' | 'Failed' | 'Pending Review' | 'Approved' | 'Rejected'
    progress: number
    eta: string
    user: string
  }>
  selectedItemId?: string
  onSelectItem: (id: string) => void
  onApprove?: (id: string) => void
  onReject?: (id: string) => void
}

export default function OCRQueue({ queueItems, selectedItemId, onSelectItem, onApprove, onReject }: OCRQueueProps) {
  return (
    <div className="rounded-[28px] border border-yellow-500/20 bg-white/90 p-5 shadow-[0_20px_50px_rgba(15,23,42,0.08)]">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">OCR processing queue</h3>
          <p className="mt-1 text-sm text-slate-500">Select a document to preview the extracted OCR output.</p>
        </div>
        <div className="rounded-full bg-yellow-400/15 p-2 text-yellow-600"><PlayCircle className="h-4 w-4" /></div>
      </div>

      <div className="mt-4 overflow-hidden rounded-[24px] border border-slate-200">
        <div className="hidden md:grid grid-cols-[1.4fr_0.9fr_0.7fr_0.8fr_0.6fr_0.7fr_0.4fr] bg-slate-50 px-4 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
          <span>File Name</span>
          <span>Upload Date</span>
          <span>Status</span>
          <span>Progress</span>
          <span>ETA</span>
          <span>User</span>
          <span>Action</span>
        </div>

        <div className="divide-y divide-slate-200">
          {queueItems.map((item) => {
            const isSelected = item.id === selectedItemId
            const canApprove = item.status === 'Pending Review'
            return (
              <motion.div key={item.id} whileHover={{ backgroundColor: 'rgba(250, 204, 21, 0.05)' }} className={`grid grid-cols-1 gap-3 px-4 py-3 md:grid-cols-[1.4fr_0.9fr_0.7fr_0.8fr_0.6fr_0.7fr_0.4fr] md:items-center ${isSelected ? 'bg-yellow-50/70' : ''}`}>
                <div className="flex items-center gap-2">
                  <div className="rounded-2xl bg-yellow-400/15 p-2 text-yellow-600"><FileText className="h-4 w-4" /></div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                    <p className="text-xs text-slate-500">Document batch</p>
                  </div>
                </div>
                <p className="text-sm text-slate-600">{item.date}</p>
                <span className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold ${
                  item.status === 'Completed' || item.status === 'Approved' ? 'bg-emerald-50 text-emerald-700' : 
                  item.status === 'Processing' ? 'bg-yellow-50 text-yellow-700' : 
                  item.status === 'Waiting' || item.status === 'Pending Review' ? 'bg-slate-100 text-slate-700' : 
                  item.status === 'Rejected' ? 'bg-rose-50 text-rose-700' : 
                  'bg-rose-50 text-rose-700'
                }`}>{item.status}</span>
                <div className="flex items-center gap-2">
                  <div className="h-2 w-full rounded-full bg-slate-200">
                    <div className="h-2 rounded-full bg-yellow-400" style={{ width: `${item.progress}%` }} />
                  </div>
                  <span className="text-xs text-slate-500">{item.progress}%</span>
                </div>
                <p className="text-sm text-slate-600">{item.eta}</p>
                <p className="text-sm text-slate-600">{item.user}</p>
                {canApprove ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onApprove?.(item.id)}
                      className="flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100"
                    >
                      <Check className="h-3 w-3" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => onReject?.(item.id)}
                      className="flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
                    >
                      <X className="h-3 w-3" />
                      Reject
                    </button>
                  </div>
                ) : (
                  <button type="button" onClick={() => onSelectItem(item.id)} className="rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700">
                    {isSelected ? 'Viewing' : 'Open'}
                  </button>
                )}
              </motion.div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
