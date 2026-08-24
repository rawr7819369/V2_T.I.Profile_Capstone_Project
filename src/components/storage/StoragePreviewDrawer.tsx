import { AnimatePresence, motion } from 'framer-motion'
import { Download, Edit3, Printer, X } from 'lucide-react'
import type { StorageFileItem } from '../../mock/storageData'

interface StoragePreviewDrawerProps {
  file: StorageFileItem | null
  onClose: () => void
}

export default function StoragePreviewDrawer({ file, onClose }: StoragePreviewDrawerProps) {
  return (
    <AnimatePresence>
      {file && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            className="fixed left-1/2 top-1/2 z-50 w-[min(96vw,980px)] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[32px] bg-white text-slate-900 shadow-2xl dark:bg-slate-950 dark:text-slate-100"
          >
            <div className="flex flex-col gap-4 border-b border-slate-200 px-6 py-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400">Document viewer</p>
                <h2 className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">{file.name}</h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Annual report-style file preview with details and quick actions.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800">
                  <Edit3 className="h-4 w-4" />
                  Annotate
                </button>
                <button className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800">
                  <Download className="h-4 w-4" />
                  Download
                </button>
                <button className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800">
                  <Printer className="h-4 w-4" />
                  Print
                </button>
                <button type="button" onClick={onClose} className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="grid gap-6 p-6 lg:grid-cols-[1.5fr_1fr]">
              <div className="rounded-[32px] border border-slate-200 bg-slate-50 p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
                <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950">
                  <div className="bg-slate-900 px-6 py-5 text-white">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                      <div>
                        <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Official correspondence</p>
                        <h3 className="mt-2 text-2xl font-semibold">Annual Report 2025</h3>
                      </div>
                      <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] uppercase tracking-[0.24em] text-slate-200">Page 1 of 1</span>
                    </div>
                  </div>

                  <div className="space-y-6 p-6 text-slate-700">
                    <div className="space-y-2 rounded-3xl bg-slate-50 p-4">
                      <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">From</p>
                      <p className="font-semibold text-slate-900">San Miguel Corporation</p>
                      <p className="text-sm text-slate-600">Corporate Secretary’s Office</p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="rounded-3xl bg-slate-50 p-4">
                        <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">Date</p>
                        <p className="mt-1 font-semibold text-slate-900">February 11, 2025</p>
                      </div>
                      <div className="rounded-3xl bg-slate-50 p-4">
                        <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">Document ID</p>
                        <p className="mt-1 font-semibold text-slate-900">IR-20250425-1019</p>
                      </div>
                    </div>

                    <div className="rounded-3xl bg-slate-50 p-4 text-sm leading-7 text-slate-600">
                      <p className="font-semibold text-slate-900">Dear Mr. Herranzon,</p>
                      <p>We are enclosing herewith an electronic copy of the Annual Report (SEC Form 17-A) for the fiscal year ended December 31, 2024. The document summarizes consolidated earnings, operating performance, and governance updates.</p>
                      <p className="mt-3">Please review the attached report and advise if any further documentation is necessary for your compliance filings.</p>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-3xl bg-slate-50 p-4">
                        <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">Recipient</p>
                        <p className="mt-1 font-semibold text-slate-900">Mr. Nino Herranzon</p>
                        <p className="text-sm text-slate-600">Head – Reporting Department</p>
                      </div>
                      <div className="rounded-3xl bg-slate-50 p-4">
                        <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">Prepared by</p>
                        <p className="mt-1 font-semibold text-slate-900">Mary Rose S. Tan</p>
                        <p className="text-sm text-slate-600">Assistant Corporate Secretary</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4 rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm">
                <div className="rounded-[28px] border border-slate-200 bg-slate-950/95 p-8 text-slate-100 shadow-xl">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="text-sm uppercase tracking-[0.24em] text-slate-400">Document preview</span>
                    <span className="rounded-full bg-slate-800 px-3 py-1 text-[11px] uppercase tracking-[0.24em] text-slate-300">Page 1 of 1</span>
                  </div>
                  <div className="text-sm text-slate-400">
                    <p className="text-lg font-semibold text-slate-100">{file.name}</p>
                  </div>
                </div>

                <div className="space-y-4 rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-950/70">
                  <div>
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Document details</p>
                    <div className="mt-4 grid gap-3 text-sm text-slate-700">
                      <div className="rounded-3xl bg-slate-50 p-4">
                        <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">Type</p>
                        <p className="mt-1 font-semibold text-slate-900">{file.type}</p>
                      </div>
                      <div className="rounded-3xl bg-slate-50 p-4">
                        <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">Owner</p>
                        <p className="mt-1 font-semibold text-slate-900">{file.owner}</p>
                      </div>
                      <div className="rounded-3xl bg-slate-50 p-4">
                        <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">Modified</p>
                        <p className="mt-1 font-semibold text-slate-900">{file.modifiedAt}</p>
                      </div>
                      <div className="rounded-3xl bg-slate-50 p-4">
                        <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">Size</p>
                        <p className="mt-1 font-semibold text-slate-900">{file.sizeGB.toFixed(1)} GB</p>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-3 rounded-[28px] border border-slate-200 bg-slate-50 p-4">
                    <p className="text-sm font-semibold text-slate-900">Quick actions</p>
                    <p className="text-sm text-slate-600">Open the file, download a PDF copy, or print directly from the preview window.</p>
                  </div>
                  <div className="grid gap-3">
                    <button className="inline-flex items-center justify-center gap-2 rounded-full bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400">
                      <Download className="h-4 w-4" />
                      Download report
                    </button>
                    <button className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800">
                      <Printer className="h-4 w-4" />
                      Print document
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
