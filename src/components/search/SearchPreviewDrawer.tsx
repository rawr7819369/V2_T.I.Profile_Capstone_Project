import { motion } from 'framer-motion'
import { Copy, Download, FileText, MessageSquare, Share2, Sparkles, X } from 'lucide-react'

interface SearchPreviewDrawerProps {
  result: {
    id: number
    name: string
    department: string
    owner: string
    previewText: string
    metadata: string[]
    versionHistory: string[]
    comments: string[]
    activity: string[]
    keywords: string[]
    documentType: string
    ocrStatus: string
    score: number
  }
  onClose: () => void
}

export default function SearchPreviewDrawer({ result, onClose }: SearchPreviewDrawerProps) {
  return (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', stiffness: 240, damping: 28 }}
      className="fixed right-0 top-0 z-40 h-full w-full max-w-xl border-l border-slate-200 bg-white/95 p-4 shadow-2xl backdrop-blur-xl"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Preview</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-900">{result.name}</h2>
        </div>
        <button type="button" onClick={onClose} className="rounded-full border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-4 rounded-[24px] border border-slate-200 bg-slate-50/80 p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <Sparkles className="h-4 w-4 text-yellow-500" />
          Search highlights
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {result.keywords.map((keyword) => (
            <span key={keyword} className="rounded-full bg-yellow-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{keyword}</span>
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="rounded-[24px] border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <FileText className="h-4 w-4 text-yellow-500" />
            OCR excerpt
          </div>
          <p className="mt-3 text-sm leading-6 text-slate-600">{result.previewText}</p>
        </div>
        <div className="rounded-[24px] border border-slate-200 bg-white p-4">
          <div className="text-sm font-semibold text-slate-800">Metadata</div>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            {result.metadata.map((item) => <li key={item} className="rounded-xl bg-slate-50 px-3 py-2">{item}</li>)}
          </ul>
        </div>
      </div>

      <div className="mt-4 rounded-[24px] border border-slate-200 bg-white p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <MessageSquare className="h-4 w-4 text-yellow-500" />
          Version history & activity
        </div>
        <div className="mt-3 space-y-2 text-sm text-slate-600">
          {result.versionHistory.map((item) => <div key={item} className="rounded-2xl bg-slate-50 px-3 py-2">{item}</div>)}
          {result.activity.map((item) => <div key={item} className="rounded-2xl bg-slate-50 px-3 py-2">{item}</div>)}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="flex items-center gap-2 rounded-2xl bg-slate-900 px-3 py-2 text-sm font-medium text-white">
          <Download className="h-4 w-4" />
          Download
        </button>
        <button type="button" className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600">
          <Share2 className="h-4 w-4" />
          Share
        </button>
        <button type="button" className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600">
          <Copy className="h-4 w-4" />
          Copy link
        </button>
      </div>
    </motion.div>
  )
}
