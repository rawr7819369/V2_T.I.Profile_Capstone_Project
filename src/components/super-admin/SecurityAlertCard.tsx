import { AlertTriangle, ShieldCheck } from 'lucide-react'

interface SecurityAlertCardProps {
  title: string
  detail: string
  severity: 'High' | 'Medium' | 'Low'
}

export default function SecurityAlertCard({ title, detail, severity }: SecurityAlertCardProps) {
  const tone = severity === 'High' ? 'border-rose-200 bg-rose-50 text-rose-700' : severity === 'Medium' ? 'border-amber-200 bg-amber-50 text-amber-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'
  return (
    <div className={`rounded-[22px] border p-4 ${tone}`}>
      <div className="flex items-start gap-3">
        <div className="rounded-2xl bg-white/80 p-2">
          {severity === 'High' ? <AlertTriangle size={16} /> : <ShieldCheck size={16} />}
        </div>
        <div>
          <h3 className="text-sm font-semibold">{title}</h3>
          <p className="mt-1 text-sm opacity-80">{detail}</p>
        </div>
      </div>
    </div>
  )
}
