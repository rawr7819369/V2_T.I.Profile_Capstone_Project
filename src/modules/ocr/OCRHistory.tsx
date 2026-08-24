import { motion } from 'framer-motion'
import { Download, Eye, Trash2 } from 'lucide-react'

interface OCRHistoryProps {
  historyItems: Array<{
    id: string
    queueItemId: string
    document: string
    user: string
    date: string
    accuracy: string
    status: 'Completed' | 'Needs Review'
    fileUrl?: string
  }>
  onPreviewItem: (item: { id: string; queueItemId: string; document: string; user: string; date: string; accuracy: string; status: 'Completed' | 'Needs Review' }) => void
  onDeleteItem: (id: string) => void
  onDownloadItem?: (id: string) => void
  loading?: boolean
}

export default function OCRHistory({ historyItems, onPreviewItem, onDeleteItem, onDownloadItem, loading }: OCRHistoryProps) {
  if (loading) {
    return (
      <div className="rounded-[28px] border border-yellow-500/20 bg-white/90 p-5 shadow-[0_20px_50px_rgba(15,23,42,0.08)]">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">OCR history</h3>
            <p className="mt-1 text-sm text-slate-500">Review recent OCR activity and open any document from the history list.</p>
          </div>
        </div>
        <div className="mt-4 animate-pulse space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-12 bg-slate-200 rounded"></div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-[28px] border border-yellow-500/20 bg-white/90 p-5 shadow-[0_20px_50px_rgba(15,23,42,0.08)]">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">OCR history</h3>
          <p className="mt-1 text-sm text-slate-500">Review recent OCR activity and open any document from the history list.</p>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-[24px] border border-slate-200">
        <div className="grid grid-cols-[1.3fr_0.8fr_0.8fr_0.7fr_0.8fr_0.8fr] bg-slate-50 px-4 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
          <span>Document</span>
          <span>User</span>
          <span>Date</span>
          <span>Accuracy</span>
          <span>Status</span>
          <span>Actions</span>
        </div>
        <div className="divide-y divide-slate-200">
          {historyItems.map((item) => (
            <motion.div key={item.id} whileHover={{ backgroundColor: 'rgba(250,204,21,0.04)' }} className="grid grid-cols-[1.3fr_0.8fr_0.8fr_0.7fr_0.8fr_0.8fr] items-center gap-3 px-4 py-3 text-sm">
              <p className="font-semibold text-slate-900">{item.document}</p>
              <p className="text-slate-600">{item.user}</p>
              <p className="text-slate-600">{item.date}</p>
              <p className="text-slate-600">{item.accuracy}</p>
              <span className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${item.status === 'Completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-yellow-50 text-yellow-700'}`}>{item.status}</span>
              <div className="flex gap-2">
                <button type="button" onClick={() => onPreviewItem(item)} className="rounded-full border border-slate-200 bg-white p-2 text-slate-600"><Eye className="h-4 w-4" /></button>
                <button type="button" onClick={() => onDownloadItem?.(item.id)} disabled={!item.fileUrl} className="rounded-full border border-slate-200 bg-white p-2 text-slate-600 disabled:opacity-50"><Download className="h-4 w-4" /></button>
                <button type="button" onClick={() => onDeleteItem(item.id)} className="rounded-full border border-slate-200 bg-white p-2 text-slate-600"><Trash2 className="h-4 w-4" /></button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  )
}
