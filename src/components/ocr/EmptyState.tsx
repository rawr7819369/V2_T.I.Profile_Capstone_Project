import { ScanLine } from 'lucide-react'
import { motion } from 'framer-motion'

interface EmptyStateProps {
  title?: string
  description?: string
  onUpload?: () => void
  onScan?: () => void
}

export default function EmptyState({ title = 'No OCR documents have been processed yet.', description = 'Start by uploading a document or scanning a hardcopy to build your OCR workflow.', onUpload, onScan }: EmptyStateProps) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-[28px] border border-dashed border-yellow-400/40 bg-white/80 p-10 text-center shadow-[0_16px_40px_rgba(15,23,42,0.08)]">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-yellow-400/15 text-yellow-600">
        <ScanLine className="h-8 w-8" />
      </div>
      <h3 className="mt-6 text-xl font-semibold text-slate-900">{title}</h3>
      <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-600">{description}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={onUpload} className="rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white">Upload First Document</button>
        <button type="button" onClick={onScan} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700">Scan Hardcopy</button>
      </div>
    </motion.div>
  )
}
