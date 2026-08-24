import { motion } from 'framer-motion'
import { Camera, Settings2, Sparkles, ScanLine } from 'lucide-react'
import { useState } from 'react'
import StaffLayout from '../../layouts/StaffLayout'

export default function StaffScan() {
  const [scannerState, setScannerState] = useState<'Ready' | 'Scanning' | 'Paused'>('Ready')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages] = useState(4)

  const enhancementToggles = ['Auto Crop', 'Auto Rotate', 'Deskew', 'Noise Removal', 'Contrast Enhancement', 'Blank Page Removal']

  return (
    <StaffLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Scan Hardcopy Document</h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300">Scan physical documents when files are only available in hardcopy form. Scanned documents will require Admin verification before archiving.</p>
        </div>

        {/* Scanner Preview */}
        <div className="rounded-[28px] border border-slate-200/80 bg-slate-950 p-5 text-slate-100 shadow-sm dark:border-slate-700">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold">Scanner Preview</h3>
              <p className="mt-1 text-sm text-slate-300">Live scanner workspace for physical document digitization</p>
            </div>
            <div className="rounded-full bg-yellow-400/15 p-2 text-yellow-300">
              <Camera className="h-4 w-4" />
            </div>
          </div>

          <div className="mt-4 rounded-[24px] border border-white/10 bg-slate-100/90 p-4 dark:bg-slate-900/70 dark:border-slate-700">
            <div className="flex items-center justify-between text-sm text-slate-700 dark:text-slate-300">
              <span>Scanner status: {scannerState}</span>
              <span>Current page: {currentPage} / {totalPages}</span>
            </div>
            <div className="mt-4 overflow-hidden rounded-[22px] border border-white/10 bg-[radial-gradient(circle_at_center,_rgba(250,204,21,0.18),_transparent_55%)] p-6 dark:bg-slate-900/60 dark:border-slate-700">
              <div className="relative flex min-h-[220px] items-center justify-center rounded-[20px] border border-dashed border-white/20 bg-black/20">
                <div className="absolute inset-x-8 top-8 h-1 rounded-full bg-yellow-300/80 shadow-[0_0_24px_rgba(250,204,21,0.8)]" />
                <div className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm text-slate-200">
                  {scannerState === 'Scanning' ? 'Scanning in progress...' : 'Ready to scan'}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-slate-100/90 p-3 dark:bg-slate-900/70 dark:border-slate-700">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Resolution</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">300 DPI</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-slate-100/90 p-3 dark:bg-slate-900/70 dark:border-slate-700">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Output format</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Searchable PDF</p>
            </div>
          </div>
        </div>

        {/* Scanner Controls */}
        <div className="rounded-[28px] border border-slate-200/80 bg-white/70 p-6 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Scanner Controls</h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Control the scanning process and settings</p>
            </div>
            <div className="rounded-full bg-yellow-400/15 p-2 text-yellow-600">
              <Settings2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {[
              { label: 'Start Scan', state: 'Scanning' as const, action: () => setScannerState('Scanning') },
              { label: 'Pause', state: 'Paused' as const, action: () => setScannerState('Paused') },
              { label: 'Stop', state: 'Ready' as const, action: () => setScannerState('Ready') },
            ].map((action) => (
              <button
                key={action.label}
                onClick={action.action}
                type="button"
                className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {action.label}
              </button>
            ))}
          </div>
          <div className="mt-5 grid gap-2 sm:grid-cols-3">
            {['150 DPI', '300 DPI', '600 DPI'].map((dpi) => (
              <button
                key={dpi}
                type="button"
                className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {dpi}
              </button>
            ))}
          </div>
        </div>

        {/* Image Enhancement */}
        <div className="rounded-[28px] border border-slate-200/80 bg-white/70 p-6 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Image Enhancement</h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Pre-processing options for scanned documents</p>
            </div>
            <div className="rounded-full bg-yellow-400/15 p-2 text-yellow-600">
              <Sparkles className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            {enhancementToggles.map((toggle) => (
              <label key={toggle} className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300 text-yellow-500 focus:ring-yellow-400"
                  defaultChecked={toggle === 'Auto Crop' || toggle === 'Auto Rotate'}
                />
                <span>{toggle}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Page Navigation */}
        <div className="rounded-[28px] border border-slate-200/80 bg-white/70 p-6 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Page Navigation</h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Navigate through multi-page documents</p>
            </div>
            <div className="rounded-full bg-yellow-400/15 p-2 text-yellow-600">
              <ScanLine className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-5 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Previous Page
            </button>
            <span className="text-sm text-slate-600 dark:text-slate-300">Page {currentPage} of {totalPages}</span>
            <button
              type="button"
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Next Page
            </button>
          </div>
        </div>
      </motion.div>
    </StaffLayout>
  )
}
