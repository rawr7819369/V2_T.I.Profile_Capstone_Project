import { motion } from 'framer-motion'
import { ChevronRight, Compass, Sparkles } from 'lucide-react'

type SettingsHeaderProps = {
  title: string
  description: string
}

export default function SettingsHeader({ title, description }: SettingsHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-[30px] border border-slate-200/80 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 p-6 text-white shadow-[0_20px_70px_-24px_rgba(15,23,42,0.55)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-amber-300">
            <Compass className="h-4 w-4" />
            Department Admin Workspace
            <ChevronRight className="h-4 w-4" />
            <span>{title}</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">{description}</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/10 p-3 backdrop-blur">
          <Sparkles className="h-6 w-6 text-amber-300" />
        </div>
      </div>
    </motion.div>
  )
}
