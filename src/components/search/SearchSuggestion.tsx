interface SearchSuggestionProps {
  title: string
  detail: string
  accent?: string
  onSelect: () => void
}

export default function SearchSuggestion({ title, detail, accent = 'bg-yellow-50 text-slate-700', onSelect }: SearchSuggestionProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`rounded-2xl border border-slate-200 px-3 py-2 text-left transition hover:-translate-y-0.5 hover:shadow-sm ${accent}`}
    >
      <p className="text-sm font-semibold">{title}</p>
      <p className="mt-1 text-xs text-slate-500">{detail}</p>
    </button>
  )
}
