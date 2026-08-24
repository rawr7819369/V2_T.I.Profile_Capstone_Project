import { Search } from 'lucide-react'

export default function SearchEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-[28px] border border-dashed border-slate-300 bg-white/70 px-6 py-16 text-center shadow-sm">
      <div className="rounded-full bg-yellow-50 p-4 text-yellow-600">
        <Search className="h-8 w-8" />
      </div>
      <h3 className="mt-4 text-xl font-semibold text-slate-900">No matching documents found.</h3>
      <p className="mt-2 max-w-md text-sm text-slate-600">Try broadening your query, clearing filters, or browsing the latest files from the department workspace.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" className="rounded-2xl bg-slate-900 px-4 py-2 text-sm font-medium text-white">Clear Filters</button>
        <button type="button" className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700">Browse Files</button>
        <button type="button" className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700">Search Tips</button>
      </div>
    </div>
  )
}
