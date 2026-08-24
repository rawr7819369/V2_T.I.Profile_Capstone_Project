import { motion } from 'framer-motion'
import { Hash, RefreshCw } from 'lucide-react'
import SettingCard from '../../components/settings/SettingCard'

const examples = [
  'TIP-QC-HR-2026-0001',
  'TIP-QC-REG-2026-0010',
  'TIP-QC-ADM-2026-0038',
]

export default function DocumentNumbering() {
  return (
    <div className="space-y-6">
      <SettingCard title="Numbering Configuration" subtitle="Create a consistent document ID pattern" badge="Live">
        <div className="grid gap-6 lg:grid-cols-[1fr_0.95fr]">
          <div className="space-y-4">
            {[
              ['Department Prefix', 'TIP-QC-REG'],
              ['Year', '2026'],
              ['Running Number', '0010'],
              ['Monthly Reset', 'Off'],
              ['Yearly Reset', 'Off'],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3">
                <p className="text-sm font-semibold text-slate-900">{label}</p>
                <p className="text-sm text-slate-600">{value}</p>
              </div>
            ))}
          </div>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-[24px] border border-slate-200 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-5 text-white">
            <div className="flex items-center gap-2 text-sm text-amber-300">
              <Hash className="h-4 w-4" /> Preview
            </div>
            <div className="mt-4 space-y-3">
              {examples.map((example) => (
                <div key={example} className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-sm font-medium tracking-wide">
                  {example}
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </SettingCard>

      <SettingCard title="Generation Rules" subtitle="Preset the numbering behavior" badge="Rules">
        <div className="grid gap-4 md:grid-cols-2">
          {[
            ['Sequential numbering', 'Starts at 0001 and increments for each new document'],
            ['Reset behavior', 'No reset for this department configuration'],
            ['Department code support', 'Supports multiple prefixes per unit'],
            ['Preview mode', 'Live preview updates as settings change'],
          ].map(([label, detail]) => (
            <div key={label} className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <RefreshCw className="h-4 w-4 text-amber-600" /> {label}
              </div>
              <p className="mt-2 text-sm text-slate-500">{detail}</p>
            </div>
          ))}
        </div>
      </SettingCard>
    </div>
  )
}
