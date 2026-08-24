import { ShieldCheck } from 'lucide-react'

interface DeviceCardProps {
  name: string
  browser: string
  os: string
  lastActive: string
  trusted?: boolean
}

export default function DeviceCard({ name, browser, os, lastActive, trusted = false }: DeviceCardProps) {
  return (
    <div className="rounded-[24px] border border-slate-200 bg-white/70 p-4 shadow-sm transition hover:-translate-y-0.5 dark:border-slate-700 dark:bg-slate-800/90">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{name}</p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">{browser} • {os}</p>
        </div>
        {trusted ? (
          <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
            <ShieldCheck size={13} /> Trusted
          </span>
        ) : null}
      </div>
      <p className="mt-4 text-sm text-slate-500 dark:text-slate-300">Last active {lastActive}</p>
    </div>
  )
}
