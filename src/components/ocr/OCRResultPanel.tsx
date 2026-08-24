import { motion, AnimatePresence } from 'framer-motion'
import { Check, ClipboardCopy, Download, FileText, Trash2, AlertTriangle, CheckCircle, MinusCircle } from 'lucide-react'
import { useState } from 'react'
import type { OCRResult } from '../../lib/tesseract'
import { getConfidenceLabel } from '../../lib/tesseract'

interface OCRResultPanelProps {
  fileName: string
  result: OCRResult
  onDismiss?: () => void
}

export default function OCRResultPanel({ fileName, result, onDismiss }: OCRResultPanelProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(result.text)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2000)
  }

  const handleDownload = () => {
    const blob = new Blob([result.text], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${fileName.replace(/\.[^.]+$/, '')}_ocr.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  const confidenceLabel = getConfidenceLabel(result.confidence)

  const badgeConfig = {
    high: { label: 'High Confidence', icon: CheckCircle, className: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
    medium: { label: 'Medium Confidence', icon: MinusCircle, className: 'border-amber-200 bg-amber-50 text-amber-700' },
    low: { label: 'Low Confidence', icon: AlertTriangle, className: 'border-red-200 bg-red-50 text-red-700' },
  }[confidenceLabel]

  const BadgeIcon = badgeConfig.icon

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="rounded-[28px] border border-yellow-500/20 bg-white/95 p-5 shadow-[0_20px_50px_rgba(15,23,42,0.1)] dark:border-slate-700 dark:bg-slate-950/95"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-yellow-400/15 p-2.5 text-yellow-600">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">OCR Result</h3>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400 truncate max-w-[200px]">{fileName}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${badgeConfig.className}`}>
            <BadgeIcon className="h-3.5 w-3.5" />
            {badgeConfig.label} · {result.confidence.toFixed(1)}%
          </span>
          {onDismiss && (
            <button type="button" onClick={onDismiss} className="rounded-full border border-slate-200 p-1.5 text-slate-400 transition hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Extracted Text */}
      <div className="mt-4 rounded-[22px] border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2 dark:border-slate-700">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Extracted Text</span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {copied ? <><Check className="h-3 w-3 text-emerald-500" /> Copied!</> : <><ClipboardCopy className="h-3 w-3" /> Copy</>}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Download className="h-3 w-3" /> Download .txt
            </button>
          </div>
        </div>
        <div className="max-h-64 overflow-y-auto p-4">
          <pre className="whitespace-pre-wrap font-mono text-sm leading-7 text-slate-700 dark:text-slate-300">
            {result.text || '(No text extracted — the image may be too low resolution or contain no readable content)'}
          </pre>
        </div>
      </div>

      {/* Word Confidence Highlights */}
      {result.words.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Word Confidence Map</p>
          <div className="flex flex-wrap gap-1.5 rounded-[20px] border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900">
            {result.words.slice(0, 80).map((word, i) => {
              const wc = getConfidenceLabel(word.confidence)
              const cls = wc === 'high'
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                : wc === 'medium'
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                : 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300'
              return (
                <span key={i} title={`Confidence: ${word.confidence.toFixed(0)}%`} className={`rounded-lg px-2 py-0.5 text-xs font-medium cursor-default transition ${cls}`}>
                  {word.text}
                </span>
              )
            })}
            {result.words.length > 80 && (
              <span className="rounded-lg px-2 py-0.5 text-xs text-slate-400">+{result.words.length - 80} more words...</span>
            )}
          </div>
          <p className="mt-2 text-xs text-slate-400">
            <span className="mr-3"><span className="inline-block h-2 w-2 rounded-full bg-emerald-400 mr-1" />≥85% High</span>
            <span className="mr-3"><span className="inline-block h-2 w-2 rounded-full bg-amber-400 mr-1" />65–84% Medium</span>
            <span><span className="inline-block h-2 w-2 rounded-full bg-red-400 mr-1" />&lt;65% Low</span>
          </p>
        </div>
      )}
    </motion.div>
  )
}
