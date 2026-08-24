import { motion } from 'framer-motion'
import { Search, Sparkles, Star } from 'lucide-react'

interface OCRSearchProps {
  query: string
  onQueryChange: (value: string) => void
  results: Array<{
    id: string
    name: string
    department: string
    accuracy: number
    keywords: string[]
    previewText?: string
    date?: string
  }>
  loading?: boolean
}

const recentSearches = ['memorandum approval', 'policy review', 'certificate issuance']

export default function OCRSearch({ query, onQueryChange, results, loading }: OCRSearchProps) {
  return (
    <div className="rounded-[28px] border border-yellow-500/20 bg-white/90 p-5 shadow-[0_20px_50px_rgba(15,23,42,0.08)]">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Intelligent OCR search</h3>
          <p className="mt-1 text-sm text-slate-500">Search extracted text, metadata, and document attributes</p>
        </div>
        <div className="rounded-full bg-yellow-400/15 p-2 text-yellow-600"><Search className="h-4 w-4" /></div>
      </div>

      <div className="mt-5 rounded-[24px] border border-slate-200 bg-slate-50 p-4">
        <label className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-600">
          <Search className="h-4 w-4 text-slate-400" />
          <input aria-label="Search OCR documents" value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder="Search by text, filename, department, tag, or user" className="w-full bg-transparent outline-none" />
        </label>
        <div className="mt-4 flex flex-wrap gap-2">
          {recentSearches.map((item) => <span key={item} className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">{item}</span>)}
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="rounded-[24px] border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800"><Sparkles className="h-4 w-4 text-yellow-600" /> Search results</div>
          <div className="mt-4 space-y-3">
            {loading ? (
              <div className="animate-pulse space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-16 bg-slate-200 rounded"></div>
                ))}
              </div>
            ) : results.length > 0 ? results.map((result) => (
              <motion.div key={result.id} whileHover={{ y: -2 }} className="rounded-2xl border border-slate-200 bg-white p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">{result.name}</p>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">{result.accuracy}%</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">{result.department}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {result.keywords.map((tag) => <span key={tag} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">{tag}</span>)}
                </div>
              </motion.div>
            )) : <p className="rounded-2xl border border-slate-200 bg-white p-3 text-sm text-slate-600">No matches found for this search.</p>}
          </div>
        </div>

        <div className="rounded-[24px] border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800"><Star className="h-4 w-4 text-yellow-600" /> Saved searches</div>
          <div className="mt-4 space-y-3">
            {['High-confidence contracts', 'Registrar certificates', 'Archived forms'].map((item) => (
              <div key={item} className="rounded-2xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700">{item}</div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
