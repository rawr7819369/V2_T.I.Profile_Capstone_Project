import { Sparkles } from 'lucide-react'

interface EmptyStateProps {
  title: string
  description: string
  isDark?: boolean
}

export default function EmptyState({ title, description, isDark = false }: EmptyStateProps) {
  return (
    <div className={`rounded-[24px] border border-dashed px-5 py-8 text-center ${isDark ? 'border-slate-700 bg-slate-950/50' : 'border-slate-300 bg-slate-50/60'}`}>
      <div className={`mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl ${isDark ? 'bg-slate-800 text-slate-100' : 'bg-white text-slate-700'}`}>
        <Sparkles size={18} />
      </div>
      <h4 className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{title}</h4>
      <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{description}</p>
    </div>
  )
}
