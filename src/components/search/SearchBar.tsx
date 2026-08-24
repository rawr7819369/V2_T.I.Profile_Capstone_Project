import { Command, LoaderCircle, MoreVertical, Search, Settings2, Sparkles, History } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

interface SearchBarProps {
  query: string
  isLoading: boolean
  onQueryChange: (value: string) => void
  onSearch: () => void
  onOpenCommandPalette: () => void
}

export default function SearchBar({ query, isLoading, onQueryChange, onSearch, onOpenCommandPalette }: SearchBarProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeModal, setActiveModal] = useState<'settings' | 'history' | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div className="rounded-[28px] border border-slate-200/80 bg-white/80 p-3 shadow-[0_24px_70px_-30px_rgba(17,24,39,0.35)] backdrop-blur-xl">
      <div className="flex flex-col gap-3 rounded-[24px] border border-slate-200/70 bg-[linear-gradient(135deg,_rgba(250,204,21,0.15)_0%,_rgba(255,255,255,0.95)_100%)] p-3 sm:flex-row sm:items-center">
        <div className="flex flex-1 items-center gap-3 rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-3 shadow-sm">
          <Search className="h-5 w-5 text-slate-500" />
          <input
            aria-label="Search documents"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                onSearch()
              }
            }}
            placeholder="Search documents, OCR text, tags, labels, owners, departments..."
            className="h-full w-full border-none bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white/90 px-3 py-2 text-sm text-slate-600 transition hover:border-yellow-300 hover:text-slate-900"
          >
            <Command className="h-4 w-4" />
            <span className="hidden sm:inline">Ctrl + K</span>
          </button>

          <button
            type="button"
            onClick={onSearch}
            className="flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            {isLoading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            <span>{isLoading ? 'Searching…' : 'Search'}</span>
          </button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              aria-label="Open search options"
              onClick={() => setMenuOpen((value) => !value)}
              className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white/90 text-slate-600 transition hover:border-yellow-300 hover:text-slate-900"
            >
              <MoreVertical className="h-4 w-4" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 z-20 mt-2 w-52 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    setActiveModal('settings')
                    setMenuOpen(false)
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-50"
                >
                  <Settings2 className="h-4 w-4 text-slate-500" />
                  Search Settings
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveModal('history')
                    setMenuOpen(false)
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-50"
                >
                  <History className="h-4 w-4 text-slate-500" />
                  Search History
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {activeModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/45 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[28px] border border-slate-200 bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  {activeModal === 'settings' ? 'Search Settings' : 'Search History'}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  {activeModal === 'settings'
                    ? 'Configure your preferred search experience and display behavior.'
                    : 'Review recent searches and quickly reopen previous queries.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-full border border-slate-200 px-2.5 py-1 text-sm text-slate-600"
              >
                Close
              </button>
            </div>

            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
              {activeModal === 'settings' ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2">
                    <span>Default scope</span>
                    <span className="font-semibold text-slate-800">All departments</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2">
                    <span>OCR search</span>
                    <span className="font-semibold text-slate-800">Enabled</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2">
                    <span>Auto suggestions</span>
                    <span className="font-semibold text-slate-800">On</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="rounded-xl bg-white px-3 py-2">transfer approval memo • 2m ago</div>
                  <div className="rounded-xl bg-white px-3 py-2">scholarship eligibility • 18m ago</div>
                  <div className="rounded-xl bg-white px-3 py-2">maintenance archive • 1h ago</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
