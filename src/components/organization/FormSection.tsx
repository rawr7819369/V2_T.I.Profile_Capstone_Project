import type { ReactNode } from 'react'

interface FormSectionProps {
  title: string
  subtitle?: string
  children: ReactNode
  isDark?: boolean
}

export default function FormSection({ title, subtitle, children, isDark = false }: FormSectionProps) {
  return (
    <div className={`rounded-[22px] border p-4 sm:p-5 ${isDark ? 'border-slate-800/80 bg-slate-950/40' : 'border-slate-200/80 bg-white/70'}`}>
      <div className="mb-4">
        <h4 className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{title}</h4>
        {subtitle ? <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{subtitle}</p> : null}
      </div>
      <div className="grid gap-4 md:grid-cols-2">{children}</div>
    </div>
  )
}
