import { AnimatePresence, motion } from 'framer-motion'
import { ChevronRight, LayoutGrid, List, Search, SlidersHorizontal, Table2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import SearchBar from '../../components/search/SearchBar'
import SearchEmptyState from '../../components/search/SearchEmptyState'
import SearchFAB from '../../components/search/SearchFAB'
import SearchPreviewDrawer from '../../components/search/SearchPreviewDrawer'
import SearchResultCard from '../../components/search/SearchResultCard'
import SearchSuggestion from '../../components/search/SearchSuggestion'
import SearchTable from '../../components/search/SearchTable'
import AdvancedFilters from './AdvancedFilters'

interface SearchResult {
  id: number
  name: string
  documentType: string
  department: string
  owner: string
  uploadedAt: string
  modifiedAt: string
  ocrStatus: 'Complete' | 'Pending' | 'Review'
  tags: string[]
  labels: string[]
  size: string
  favorites: boolean
  shared: boolean
  archived: boolean
  version: number
  classification: string
  retention: string
  score: number
  previewText: string
  metadata: string[]
  versionHistory: string[]
  comments: string[]
  activity: string[]
  keywords: string[]
}

const mockResults: SearchResult[] = [
  {
    id: 1,
    name: 'Registrar Memo 2026-08',
    documentType: 'Memo',
    department: 'Registrar Office',
    owner: 'M. Santos',
    uploadedAt: '2026-07-10',
    modifiedAt: '2026-07-13',
    ocrStatus: 'Complete',
    tags: ['memo', 'registrar', 'approval'],
    labels: ['urgent', 'review'],
    size: '2.4 MB',
    favorites: true,
    shared: false,
    archived: false,
    version: 3,
    classification: 'Confidential',
    retention: '7 years',
    score: 98,
    previewText: 'The registrar memo outlines student transfer approvals and document handoff procedures.',
    metadata: ['Reference No. 1042', 'Document No. TIP-REG-08'],
    versionHistory: ['v3 reviewed by legal', 'v2 added approval chain'],
    comments: ['Needs sign-off from finance', 'Shared with department heads'],
    activity: ['Downloaded 2 hrs ago', 'OCR updated this morning'],
    keywords: ['transfer', 'approval', 'registrar'],
  },
  {
    id: 2,
    name: 'Scholarship Review Packet',
    documentType: 'Packet',
    department: 'Student Affairs',
    owner: 'R. Gomez',
    uploadedAt: '2026-07-08',
    modifiedAt: '2026-07-12',
    ocrStatus: 'Review',
    tags: ['scholarship', 'student', 'review'],
    labels: ['priority', 'internal'],
    size: '8.1 MB',
    favorites: false,
    shared: true,
    archived: false,
    version: 2,
    classification: 'Internal',
    retention: '5 years',
    score: 90,
    previewText: 'Scholarship packet contains eligibility requirements, financial aid notes, and supporting documents.',
    metadata: ['Memo No. 221', 'Reference No. 1189'],
    versionHistory: ['v2 added new eligibility section'],
    comments: ['Awaiting dean review'],
    activity: ['Shared with admissions'],
    keywords: ['scholarship', 'eligibility', 'aid'],
  },
  {
    id: 3,
    name: 'Facilities Maintenance Archive',
    documentType: 'Archive',
    department: 'Facilities',
    owner: 'A. Cruz',
    uploadedAt: '2026-06-20',
    modifiedAt: '2026-07-01',
    ocrStatus: 'Pending',
    tags: ['maintenance', 'archive', 'facility'],
    labels: ['operational'],
    size: '1.8 MB',
    favorites: true,
    shared: true,
    archived: true,
    version: 1,
    classification: 'Restricted',
    retention: '10 years',
    score: 84,
    previewText: 'Facility maintenance archive includes vendor contracts, inspection logs, and recommended work orders.',
    metadata: ['Document No. FCL-102', 'Reference No. 907'],
    versionHistory: ['v1 uploaded from shared drive'],
    comments: ['Archived for compliance review'],
    activity: ['Archived last week'],
    keywords: ['facility', 'maintenance', 'inspection'],
  },
]

const suggestions = [
  { title: 'Registrar transfer approvals', detail: 'Search memo bodies and approval metadata' },
  { title: 'Scholarship eligibility packet', detail: 'Find OCR text and related tags' },
  { title: 'Archived maintenance contracts', detail: 'Locate archived files and retention notes' },
]

export default function SearchDashboard() {
  const [query, setQuery] = useState('registrar memo')
  const [activeView, setActiveView] = useState<'grid' | 'list' | 'table'>('list')
  const [isLoading, setIsLoading] = useState(false)
  const [selectedResult, setSelectedResult] = useState<SearchResult | null>(null)
  const [activeFilters, setActiveFilters] = useState<string[]>(['OCR'])
  const [showFilters, setShowFilters] = useState(false)
  const [showCommandPalette, setShowCommandPalette] = useState(false)
  const searchInputRef = useRef<HTMLInputElement | null>(null)

  const filteredResults = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return mockResults.filter((result) => {
      if (!normalizedQuery) return true
      const haystack = [result.name, result.documentType, result.department, result.owner, result.previewText, result.metadata.join(' '), result.tags.join(' '), result.labels.join(' '), result.keywords.join(' ')]
        .join(' ')
        .toLowerCase()
      return haystack.includes(normalizedQuery)
    })
  }, [query])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setShowCommandPalette(true)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  useEffect(() => {
    if (showCommandPalette) {
      searchInputRef.current?.focus()
    }
  }, [showCommandPalette])

  const handleSearch = () => {
    setIsLoading(true)
    window.setTimeout(() => setIsLoading(false), 700)
  }

  const toggleFilter = (value: string) => {
    setActiveFilters((current) => (current.includes(value) ? current.filter((item) => item !== value) : [...current, value]))
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 border-b border-slate-200/70 pb-4 dark:border-slate-700">
        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <span>Dashboard</span>
          <ChevronRight className="h-4 w-4" />
          <span>Smart Search</span>
        </div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Smart Search</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">Search across departments, OCR text, metadata, tags, labels, versions, and archived files with a future-ready interface.</p>
      </div>

      <div className="space-y-6">
        <SearchBar
          query={query}
          isLoading={isLoading}
          onQueryChange={setQuery}
          onSearch={handleSearch}
          onOpenCommandPalette={() => setShowCommandPalette(true)}
        />

        <div className="flex flex-wrap items-center gap-2">
        {suggestions.map((suggestion) => (
          <SearchSuggestion
            key={suggestion.title}
            title={suggestion.title}
            detail={suggestion.detail}
            onSelect={() => setQuery(suggestion.title)}
          />
        ))}
      </div>

      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-slate-200/80 bg-white/80 p-4 shadow-sm backdrop-blur-xl">
            <div>
              <p className="text-sm font-semibold text-slate-900">{filteredResults.length} intelligent results</p>
              <p className="text-xs text-slate-500">Relevance scores, OCR confidence, and metadata are surfaced instantly.</p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setShowFilters((value) => !value)} className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
                <SlidersHorizontal className="h-4 w-4" />
                Filters
              </button>
              <div className="flex items-center rounded-2xl border border-slate-200 bg-slate-50 p-1">
                <button type="button" onClick={() => setActiveView('grid')} className={`rounded-xl p-2 ${activeView === 'grid' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}><LayoutGrid className="h-4 w-4" /></button>
                <button type="button" onClick={() => setActiveView('list')} className={`rounded-xl p-2 ${activeView === 'list' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}><List className="h-4 w-4" /></button>
                <button type="button" onClick={() => setActiveView('table')} className={`rounded-xl p-2 ${activeView === 'table' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}><Table2 className="h-4 w-4" /></button>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <AnimatePresence>
              {showFilters && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                >
                  <AdvancedFilters activeFilters={activeFilters} onToggleFilter={toggleFilter} />
                </motion.div>
              )}
            </AnimatePresence>

            {filteredResults.length === 0 ? (
              <SearchEmptyState />
            ) : activeView === 'table' ? (
              <SearchTable results={filteredResults} onPreview={setSelectedResult} />
            ) : (
              <div className={`grid gap-3 ${activeView === 'grid' ? 'md:grid-cols-2' : 'grid-cols-1'}`}>
                {filteredResults.map((result) => (
                  <SearchResultCard key={result.id} result={result} onPreview={() => setSelectedResult(result)} />
                ))}
              </div>
            )}
          </div>
        </div>

      <AnimatePresence>
        {showCommandPalette && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/40 px-4 pt-20 backdrop-blur-sm"
            onClick={() => setShowCommandPalette(false)}
          >
            <motion.div
              initial={{ y: -12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -12, opacity: 0 }}
              className="w-full max-w-2xl rounded-[28px] border border-slate-200 bg-white p-4 shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3">
                <Search className="h-5 w-5 text-slate-500" />
                <input
                  ref={searchInputRef}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Jump to files, tags, labels, departments..."
                  className="w-full border-none bg-transparent text-sm outline-none"
                />
                <div className="rounded-xl border border-slate-200 bg-white px-2 py-1 text-xs text-slate-500">Esc</div>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {suggestions.map((item) => (
                  <button key={item.title} type="button" onClick={() => { setQuery(item.title); setShowCommandPalette(false) }} className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-left transition hover:border-yellow-300 hover:bg-yellow-50">
                    <p className="text-sm font-semibold text-slate-800">{item.title}</p>
                    <p className="mt-1 text-xs text-slate-500">{item.detail}</p>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedResult && (
          <SearchPreviewDrawer result={selectedResult} onClose={() => setSelectedResult(null)} />
        )}
      </AnimatePresence>

      <SearchFAB onOpenSearch={() => setShowCommandPalette(true)} />
    </div>
  )
}
