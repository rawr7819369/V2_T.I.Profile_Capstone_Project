import { motion } from 'framer-motion'

const options = [
  { label: 'Light Theme', description: 'Bright interface for daytime work', active: true },
  { label: 'Dark Theme', description: 'Low-glare mode for evening sessions', active: false },
  { label: 'Compact Mode', description: 'Display more content with tighter spacing', active: false },
]

export default function AppearanceSettings() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-[32px] border border-slate-200/80 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)] backdrop-blur-xl"
    >
      <div>
        <h3 className="text-xl font-semibold text-slate-900">Appearance Preferences</h3>
        <p className="mt-1 text-sm text-slate-500">Adjust the visual experience to fit your workflow.</p>
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-2">
        {options.map((option) => (
          <button key={option.label} type="button" className={`rounded-[24px] border p-4 text-left transition ${option.active ? 'border-yellow-400 bg-yellow-50/70' : 'border-slate-200 bg-slate-50/70'}`}>
            <p className="font-semibold text-slate-900">{option.label}</p>
            <p className="mt-1 text-sm text-slate-600">{option.description}</p>
          </button>
        ))}
        <div className="rounded-[24px] border border-slate-200 bg-slate-50/70 p-4">
          <p className="font-semibold text-slate-900">Language Selector</p>
          <p className="mt-1 text-sm text-slate-600">English (US) — coming soon</p>
        </div>
      </div>
    </motion.section>
  )
}
