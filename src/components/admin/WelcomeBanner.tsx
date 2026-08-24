import { motion } from 'framer-motion'
import { Sparkles } from 'lucide-react'
import { useTheme } from './ThemeContext'

export default function WelcomeBanner() {
  const { isDark } = useTheme()
  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={`overflow-hidden rounded-[32px] border p-6 shadow-[0_30px_80px_rgba(15,23,42,0.16)] ${isDark ? 'border-slate-700 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 text-slate-100' : 'border-yellow-200/80 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 text-white'}`}
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm ${isDark ? 'border-slate-700 bg-slate-800/70 text-slate-200' : 'border-white/15 bg-white/10 text-slate-200'}`}>
            <Sparkles className="h-4 w-4 text-yellow-300" />
            Department command center
          </div>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">Good Morning, Administrator</h2>
          <p className={`mt-3 text-lg ${isDark ? 'text-slate-300' : 'text-slate-300'}`}>Registrar Office • {today}</p>
          <p className={`mt-3 max-w-xl text-sm leading-7 ${isDark ? 'text-slate-400' : 'text-slate-400'}`}>
            Monitor department files, OCR activity, approvals, and workspace health from one secure, modern control center.
          </p>
        </div>
      </div>
    </motion.section>
  )
}
