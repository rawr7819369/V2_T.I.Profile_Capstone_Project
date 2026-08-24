import { Download, Eye, FileText, Share2, Sparkles, Star } from 'lucide-react'

interface SearchResultCardProps {
  result: {
    id: number
    name: string
    documentType: string
    department: string
    owner: string
    uploadedAt: string
    modifiedAt: string
    ocrStatus: string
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
    keywords: string[]
  }
  onPreview: () => void
}

export default function SearchResultCard({ result, onPreview }: SearchResultCardProps) {
  return (
    <article className="group rounded-[24px] border border-slate-200/80 bg-white/85 p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
      <div className="flex items-start justify-between gap-3">
        <div className="rounded-2xl bg-yellow-50 p-3 text-yellow-600">
          <FileText className="h-5 w-5" />
        </div>
        <button type="button" className="rounded-full border border-slate-200 bg-white p-2 text-slate-500 transition hover:text-yellow-600">
          <Star className={`h-4 w-4 ${result.favorites ? 'fill-yellow-400 text-yellow-400' : ''}`} />
        </button>
      </div>

      <div className="mt-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
          <Sparkles className="h-3.5 w-3.5 text-yellow-500" />
          {result.documentType}
        </div>
        <h3 className="mt-2 text-base font-semibold text-slate-900">{result.name}</h3>
        <p className="mt-2 text-sm text-slate-600">{result.previewText}</p>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {result.keywords.slice(0, 3).map((keyword) => (
          <span key={keyword} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">{keyword}</span>
        ))}
      </div>

      <dl className="mt-4 grid gap-2 text-sm text-slate-600">
        <div className="flex items-center justify-between">
          <dt className="text-slate-500">Department</dt>
          <dd className="font-medium text-slate-800">{result.department}</dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="text-slate-500">Owner</dt>
          <dd className="font-medium text-slate-800">{result.owner}</dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="text-slate-500">OCR</dt>
          <dd className="font-medium text-slate-800">{result.ocrStatus}</dd>
        </div>
      </dl>

      <div className="mt-4 flex items-center justify-between rounded-2xl bg-slate-50 px-3 py-2 text-sm text-slate-600">
        <span>Score {result.score}%</span>
        <span>{result.size}</span>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={onPreview} className="flex items-center gap-2 rounded-2xl bg-slate-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-slate-800">
          <Eye className="h-4 w-4" />
          Preview
        </button>
        <button type="button" className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 transition hover:border-yellow-300 hover:bg-yellow-50">
          <Download className="h-4 w-4" />
          Download
        </button>
        <button type="button" className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 transition hover:border-yellow-300 hover:bg-yellow-50">
          <Share2 className="h-4 w-4" />
          Share
        </button>
      </div>
    </article>
  )
}
