import { motion } from 'framer-motion'
import { BriefcaseBusiness, Building2, FileText, Layers3, Users, Workflow } from 'lucide-react'
import { useEffect, useState } from 'react'

const cards = [
  { label: 'Total Departments', value: 24, icon: Building2, accent: 'from-amber-400/25 to-amber-200/0' },
  { label: 'Active Departments', value: 19, icon: Workflow, accent: 'from-emerald-400/25 to-emerald-200/0' },
  { label: 'Department Administrators', value: 18, icon: Users, accent: 'from-sky-400/25 to-sky-200/0' },
  { label: 'Total Staff', value: 312, icon: BriefcaseBusiness, accent: 'from-violet-400/25 to-violet-200/0' },
  { label: 'Total Files', value: 8421, icon: FileText, accent: 'from-rose-400/25 to-rose-200/0' },
  { label: 'Total Storage Used', value: '14.3 TB', icon: Layers3, accent: 'from-cyan-400/25 to-cyan-200/0' },
]

function AnimatedValue({ value }: { value: string | number }) {
  const [display, setDisplay] = useState(0)
  const target = typeof value === 'number' ? value : 0

  useEffect(() => {
    const end = target
    const duration = 900
    const startTime = performance.now()
    const step = (currentTime: number) => {
      const progress = Math.min((currentTime - startTime) / duration, 1)
      setDisplay(Math.round(end * progress))
      if (progress < 1) {
        requestAnimationFrame(step)
      }
    }
    requestAnimationFrame(step)
  }, [target])

  if (typeof value === 'string') {
    return <span>{value}</span>
  }

  return <span>{display}</span>
}

export default function DepartmentOverview() {
  return (
    <section className="grid gap-4 lg:grid-cols-3 xl:grid-cols-6">
      {cards.map((card, index) => {
        const Icon = card.icon
        return (
          <motion.div key={card.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04, duration: 0.24 }} className={`rounded-[24px] border border-slate-200/70 bg-gradient-to-br ${card.accent} p-4 shadow-[0_18px_55px_-30px_rgba(15,23,42,0.38)] backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/80`}>
            <div className="flex items-center justify-between">
              <div className="rounded-2xl bg-white/70 p-2 text-slate-700 shadow-sm dark:bg-slate-800/80 dark:text-slate-200">
                <Icon size={16} />
              </div>
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">Live</span>
            </div>
            <p className="mt-5 text-sm text-slate-500 dark:text-slate-400">{card.label}</p>
            <div className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
              <AnimatedValue value={card.value} />
            </div>
            <p className="mt-2 text-xs font-medium text-emerald-600 dark:text-emerald-400">↑ 12% vs last quarter</p>
          </motion.div>
        )
      })}
    </section>
  )
}
