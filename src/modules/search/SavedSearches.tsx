import { BookmarkCheck } from 'lucide-react'

interface SavedSearchesProps {
  items: Array<{
    name: string
    query: string
    createdAt: string
    lastUsed: string
  }>
}

export default function SavedSearches({ items }: SavedSearchesProps) {
  return (
    <div className="rounded-[24px] border border-slate-200/80 bg-white/80 p-4 shadow-sm backdrop-blur-xl">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-900">Saved searches</p>
          <p className="text-xs text-slate-500">Pinned queries for repeated workflows.</p>
        </div>
        <div className="rounded-2xl bg-yellow-50 p-2 text-yellow-600">
          <BookmarkCheck className="h-4 w-4" />
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {items.map((item) => (
          <div key={item.name} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-800">{item.name}</p>
              <span className="rounded-full bg-yellow-100 px-2.5 py-1 text-xs font-medium text-slate-700">Pinned</span>
            </div>
            <p className="mt-2 text-xs text-slate-600">{item.query}</p>
            <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
              <span>Created {item.createdAt}</span>
              <span>Last used {item.lastUsed}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
