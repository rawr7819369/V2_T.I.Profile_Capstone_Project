import { Eye, FileText } from 'lucide-react'

interface SearchTableProps {
  results: Array<{
    id: number
    name: string
    department: string
    owner: string
    ocrStatus: string
    score: number
    modifiedAt: string
    documentType: string
  }>
  onPreview: (result: any) => void
}

export default function SearchTable({ results, onPreview }: SearchTableProps) {
  return (
    <div className="overflow-hidden rounded-[24px] border border-slate-200/80 bg-white/85 shadow-sm">
      <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
        <thead className="bg-slate-50/80">
          <tr>
            <th className="px-4 py-3 font-semibold text-slate-700">Document</th>
            <th className="px-4 py-3 font-semibold text-slate-700">Type</th>
            <th className="px-4 py-3 font-semibold text-slate-700">Department</th>
            <th className="px-4 py-3 font-semibold text-slate-700">Owner</th>
            <th className="px-4 py-3 font-semibold text-slate-700">OCR</th>
            <th className="px-4 py-3 font-semibold text-slate-700">Score</th>
            <th className="px-4 py-3 font-semibold text-slate-700">Updated</th>
            <th className="px-4 py-3 font-semibold text-slate-700" />
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {results.map((result) => (
            <tr key={result.id} className="bg-white/70 transition hover:bg-slate-50/80">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-2xl bg-yellow-50 p-2 text-yellow-600">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">{result.name}</p>
                    <p className="text-xs text-slate-500">Highlighted keywords ready</p>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3 text-slate-600">{result.documentType}</td>
              <td className="px-4 py-3 text-slate-600">{result.department}</td>
              <td className="px-4 py-3 text-slate-600">{result.owner}</td>
              <td className="px-4 py-3 text-slate-600">{result.ocrStatus}</td>
              <td className="px-4 py-3 text-slate-600">{result.score}%</td>
              <td className="px-4 py-3 text-slate-600">{result.modifiedAt}</td>
              <td className="px-4 py-3">
                <button type="button" onClick={() => onPreview(result)} className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 transition hover:border-yellow-300 hover:bg-yellow-50">
                  <Eye className="h-4 w-4" />
                  Preview
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
