import { motion } from 'framer-motion'

type ToggleCardProps = {
  title: string
  description: string
  enabled: boolean
  onToggle?: () => void
}

export default function ToggleCard({ title, description, enabled, onToggle }: ToggleCardProps) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3">
      <div>
        <p className="text-sm font-semibold text-slate-900">{title}</p>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
      <button
        type="button"
        aria-pressed={enabled}
        onClick={onToggle}
        className={`relative h-7 w-12 rounded-full transition ${enabled ? 'bg-slate-900' : 'bg-slate-300'}`}
      >
        <motion.span
          layout
          className="absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow"
          animate={{ x: enabled ? 20 : 0 }}
        />
      </button>
    </div>
  )
}
