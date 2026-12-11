import { motion } from 'framer-motion'
import { Clock3, Landmark, ShieldAlert } from 'lucide-react'
import SettingCard from '../../components/settings/SettingCard'

const lifecycle = [
  { step: 'Active', detail: 'Document remains available for daily workflows', tone: 'bg-amber-100 text-amber-800' },
  { step: 'Archive', detail: 'Archived manually by an authorized administrator', tone: 'bg-slate-100 text-slate-700' },
  { step: 'Preserve', detail: 'Archived documents remain available indefinitely', tone: 'bg-emerald-100 text-emerald-700' },
  { step: 'Review', detail: 'Review is manual and does not remove documents', tone: 'bg-blue-100 text-blue-700' },
]

export default function RetentionPolicies() {
  return (
    <div className="space-y-6">
      <SettingCard title="Archive and Review" subtitle="Documents are archived manually and remain available indefinitely" badge="Lifecycle">
        <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          <div className="space-y-4">
            {[
              ['Archiving', 'Manual only'],
              ['Archived documents', 'Kept indefinitely'],
              ['Review Schedule', 'Quarterly'],
              ['Legal Hold Placeholder', 'Reserved for future policy sync'],
              ['Automatic movement or deletion', 'Disabled'],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3">
                <p className="text-sm font-semibold text-slate-900">{label}</p>
                <p className="text-sm text-slate-600">{value}</p>
              </div>
            ))}
          </div>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-[24px] border border-slate-200 bg-white/80 p-4">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Clock3 className="h-4 w-4 text-amber-600" /> Retention timeline
            </div>
            <div className="space-y-3">
              {lifecycle.map(({ step, detail, tone }) => (
                <div key={step} className="rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-900">{step}</p>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${tone}`}>{step}</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-500">{detail}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </SettingCard>

      <SettingCard title="Governance Notes" subtitle="Compliance placeholders for future backend integration" badge="Policy">
        <div className="grid gap-4 md:grid-cols-2">
          {[
            ['Legal hold', 'Reserved for case-specific hold review'],
            ['Archive review', 'Manual review dashboard prepared for later automation'],
            ['Archive review', 'Manual review with no automated reminders'],
          ].map(([label, detail]) => (
            <div key={label} className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                {label === 'Legal hold' ? <ShieldAlert className="h-4 w-4 text-amber-600" /> : <Landmark className="h-4 w-4 text-amber-600" />}
                {label}
              </div>
              <p className="mt-2 text-sm text-slate-500">{detail}</p>
            </div>
          ))}
        </div>
      </SettingCard>
    </div>
  )
}
