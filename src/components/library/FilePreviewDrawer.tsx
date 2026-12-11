import { Download, Eye, FileText, MessageSquare, ScanSearch, Share2, Tag, History, X } from 'lucide-react'
import type { LibraryFile } from '../../types/library'
import OpenDocumentButton from '../files/OpenDocumentButton'
import { OcrStatusBadge, RiskBadge } from './StatusBadge'

interface FilePreviewDrawerProps {
  file: LibraryFile | null
  open: boolean
  onClose: () => void
}

export default function FilePreviewDrawer({ file, open, onClose }: FilePreviewDrawerProps) {
  if (!open || !file) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-2xl flex-col border-l border-slate-200 bg-white shadow-[0_30px_120px_rgba(15,23,42,0.25)]">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Preview</p>
            <h2 className="text-xl font-semibold text-slate-900">{file.name}</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-full border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          <div className="rounded-[24px] border border-slate-200 bg-[linear-gradient(135deg,_rgba(250,204,21,0.15),_rgba(255,255,255,1))] p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-600">Document preview</p>
                <p className="mt-1 text-base font-semibold text-slate-900">{file.previewLabel}</p>
              </div>
              <div className="flex gap-2">
                <OcrStatusBadge status={file.ocrStatus} />
                {file.riskLevel && <RiskBadge level={file.riskLevel} />}
              </div>
            </div>
            <div className="mt-6 rounded-[22px] border border-slate-200 bg-white/70 p-5">
              <div className="flex items-center gap-2 text-slate-700">
                <FileText className="h-4 w-4" />
                <span className="text-sm font-medium">Preview placeholder</span>
              </div>
              <p className="mt-3 text-sm leading-7 text-slate-600">{file.description}</p>
            </div>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <section className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-slate-900">
                <ScanSearch className="h-4 w-4 text-yellow-500" />
                <h3 className="font-semibold">OCR Extracted Text</h3>
              </div>
              <p className="mt-3 text-sm leading-7 text-slate-600">{file.ocrText}</p>
            </section>
            <section className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-slate-900">
                <Tag className="h-4 w-4 text-yellow-500" />
                <h3 className="font-semibold">Metadata</h3>
              </div>
              <div className="mt-3 space-y-2 text-sm text-slate-600">
                {file.metadata?.map((item) => (
                  <div key={item.label} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                    <span>{item.label}</span>
                    <span className="font-medium text-slate-900">{item.value}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <section className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-slate-900">
                <History className="h-4 w-4 text-yellow-500" />
                <h3 className="font-semibold">Version History</h3>
              </div>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                {file.versions?.map((version) => <li key={version} className="rounded-xl bg-slate-50 px-3 py-2">{version}</li>)}
              </ul>
            </section>
            <section className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-slate-900">
                <MessageSquare className="h-4 w-4 text-yellow-500" />
                <h3 className="font-semibold">Activity Timeline</h3>
              </div>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                {file.activity?.map((item) => (
                  <li key={item.time} className="rounded-xl bg-slate-50 px-3 py-2">
                    <span className="font-medium text-slate-900">{item.time}</span> — {item.action}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 border-t border-slate-200 px-6 py-4">
          <OpenDocumentButton
            documentId={file.id}
            label="View original document"
            className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:opacity-50"
          />
          <button type="button" className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700">
            <Download className="h-4 w-4" />
            Download
          </button>
          <button type="button" className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
            <Share2 className="h-4 w-4" />
            Share
          </button>
          <button type="button" className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
            <Eye className="h-4 w-4" />
            View OCR
          </button>
        </div>
      </div>
    </div>
  )
}
