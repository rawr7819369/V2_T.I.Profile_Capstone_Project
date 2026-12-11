import { motion } from 'framer-motion'
import { Copy, FileText, RotateCw, Search, ZoomIn, Check, X } from 'lucide-react'
import OCRConfidenceBadge from '../../components/ocr/OCRConfidenceBadge'
import { useState } from 'react'
import { downloadStoredDocument } from '../../utils/openStoredDocument'

type DocumentStatus = 'Processing' | 'Waiting' | 'Completed' | 'Failed' | 'Pending Review' | 'Approved' | 'Rejected'

interface OCRViewerProps {
  document: {
    id: string
    name: string
    date: string
    status: DocumentStatus
    progress: number
    eta: string
    user: string
    previewText: string
    fullText?: string
    keywords: string[]
    accuracy: number
    department: string
  } | null
}

export default function OCRViewer({ document }: OCRViewerProps) {
  const [copied, setCopied] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [showSearch, setShowSearch] = useState(false)
  const [downloadError, setDownloadError] = useState('')

  const handleCopyText = async () => {
    if (!document) return
    const textToCopy = document.fullText || document.previewText
    try {
      await navigator.clipboard.writeText(textToCopy)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.error('Failed to copy text:', error)
    }
  }

  const handleDownload = async () => {
    if (!document) return

    try {
      setDownloadError('')
      await downloadStoredDocument(document.id, document.name)
    } catch (error) {
      console.error('Download error:', error)
      setDownloadError(
        error instanceof Error
          ? error.message
          : 'Unable to download this document. Please try again.',
      )
    }
  }

  const displayText = document?.fullText || document?.previewText || ''

  const highlightText = (text: string, query: string) => {
    if (!query) return text
    const regex = new RegExp(`(${query})`, 'gi')
    const parts = text.split(regex)
    return parts.map((part, i) => 
      regex.test(part) ? (
        <mark key={i} className="bg-yellow-300 text-slate-900 px-1 rounded">{part}</mark>
      ) : part
    )
  }

  const filteredText = searchQuery ? highlightText(displayText, searchQuery) : displayText
  const matchCount = searchQuery ? (displayText.match(new RegExp(searchQuery, 'gi')) || []).length : 0

  return (
    <div className="rounded-[28px] border border-yellow-500/20 bg-white/90 p-5 shadow-[0_20px_50px_rgba(15,23,42,0.08)]">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">OCR document viewer</h3>
          <p className="mt-1 text-sm text-slate-500">Preview the selected document and its extracted OCR text.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="rounded-full border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">Zoom</button>
          <button type="button" className="rounded-full border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">Rotate</button>
          <button type="button" onClick={handleDownload} disabled={!document} className="rounded-full border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 disabled:opacity-50">Download</button>
        </div>
      </div>
      {downloadError && (
        <div role="alert" className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          <span>{downloadError}</span>
          <button type="button" onClick={() => void handleDownload()} className="font-semibold underline">
            Retry
          </button>
        </div>
      )}

      <div className="mt-5 grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <div className="rounded-[24px] border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <FileText className="h-4 w-4 text-yellow-600" />
              {document ? document.name : 'Select a document'}
            </div>
            <div className="flex gap-2">
              <button type="button" className="rounded-full border border-slate-200 bg-white p-2 text-slate-600"><ZoomIn className="h-4 w-4" /></button>
              <button type="button" className="rounded-full border border-slate-200 bg-white p-2 text-slate-600"><RotateCw className="h-4 w-4" /></button>
            </div>
          </div>
          <div className="mt-4 rounded-[22px] border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">
            <p className="font-semibold text-slate-900">{document ? 'OCR preview ready' : 'No document selected'}</p>
            <p className="mt-2">{document ? `Department: ${document.department} • ${document.progress}% processed` : 'Pick a document in the queue to review its OCR content.'}</p>
          </div>
        </div>

        <div className="rounded-[24px] border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-slate-900">Extracted text</p>
              <p className="text-xs text-slate-500">Live OCR output for the selected document</p>
            </div>
            {document ? <OCRConfidenceBadge confidence={document.accuracy} /> : null}
          </div>
          <div className="mt-4 rounded-[22px] border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap gap-2">
              {document?.keywords.map((keyword) => (
                <span key={keyword} className="rounded-full bg-yellow-400/15 px-2.5 py-1 text-xs font-semibold text-yellow-700">{keyword}</span>
              ))}
            </div>
            
            {showSearch && (
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <Search className="h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search in document..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-1 bg-transparent text-sm outline-none"
                />
                {searchQuery && (
                  <span className="text-xs text-slate-500">{matchCount} match{matchCount !== 1 ? 'es' : ''}</span>
                )}
                <button type="button" onClick={() => { setSearchQuery(''); setShowSearch(false) }} className="text-slate-400 hover:text-slate-600">
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <div className="mt-4 space-y-3">
              {document ? (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-2xl border border-slate-200 bg-slate-50 p-3 max-h-96 overflow-y-auto">
                  <pre className="whitespace-pre-wrap text-sm leading-7 text-slate-700 font-sans">{filteredText}</pre>
                </motion.div>
              ) : (
                <p className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">Select a queue item to show the extracted text.</p>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => setShowSearch(!showSearch)} disabled={!document} className="rounded-full border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 disabled:opacity-50">
              {showSearch ? <X className="mr-2 inline h-4 w-4" /> : <Search className="mr-2 inline h-4 w-4" />}
              {showSearch ? 'Close Search' : 'Search inside document'}
            </button>
            <button type="button" onClick={handleCopyText} disabled={!document} className="rounded-full border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 disabled:opacity-50">
              {copied ? <Check className="mr-2 inline h-4 w-4 text-emerald-600" /> : <Copy className="mr-2 inline h-4 w-4" />}
              {copied ? 'Copied!' : 'Copy text'}
            </button>
            <button type="button" onClick={handleDownload} disabled={!document} className="rounded-full border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 disabled:opacity-50">Download</button>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-3 rounded-[22px] border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
        <span><strong>OCR Accuracy:</strong> {document ? `${document.accuracy}%` : '—'}</span>
        <span><strong>Language:</strong> English</span>
        <span><strong>OCR Engine:</strong> Live mock engine</span>
        <span><strong>Date:</strong> {document ? document.date : '—'}</span>
        <span><strong>Pages:</strong> 4</span>
        <span><strong>Tags:</strong> {document ? document.keywords.join(', ') : '—'}</span>
      </div>
    </div>
  )
}
