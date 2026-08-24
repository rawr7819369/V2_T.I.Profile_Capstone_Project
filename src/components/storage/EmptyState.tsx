import { FileUp, RotateCcw } from 'lucide-react'

export default function EmptyState() {
  return (
    <div className="rounded-[32px] border border-dashed border-slate-300 bg-white/70 p-10 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900/75 dark:shadow-slate-950/25">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
        <FileUp className="h-8 w-8" />
      </div>
      <h3 className="mt-5 text-xl font-semibold text-slate-900 dark:text-slate-100">No files are currently stored.</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">Institution documents, approvals, and archived reports will appear here once uploaded.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" className="rounded-2xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400">Upload Files</button>
        <button type="button" className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700">
          <span className="flex items-center gap-2"><RotateCcw size={16} />Refresh</span>
        </button>
      </div>
    </div>
  )
}
