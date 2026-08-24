import type { ReactNode } from 'react'

interface SectionCardProps {
  title: string
  subtitle?: string
  children: ReactNode
  action?: ReactNode
  isDark?: boolean
}

export default function SectionCard({ title, subtitle, children, action, isDark = false }: SectionCardProps) {
  return (
    <div className={`rounded-[24px] border p-4 sm:p-5 ${isDark ? 'border-slate-800/80 bg-slate-900/70' : 'border-slate-200/80 bg-slate-50/80'}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{title}</h4>
          {subtitle ? <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{subtitle}</p> : null}
        </div>
        {action ? <div>{action}</div> : null}
      </div>
      {children}
    </div>
  )
}
