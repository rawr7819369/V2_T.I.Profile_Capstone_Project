import { motion } from 'framer-motion'
import { Archive } from 'lucide-react'
import SettingCard from '../../components/settings/SettingCard'
import ToggleCard from '../../components/settings/ToggleCard'

export default function ArchiveSettings() {
  return (
    <div className="space-y-6">
      <SettingCard title="Archive Configuration" subtitle="Prepare long-term storage and review workflows" badge="Archive">
        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="space-y-4">
            {[
              ['Archive Folder', 'Archives / Registrar'],
              ['Archive Naming', 'YYYY-MM-Document-Title'],
              ['Archive Review', 'Monthly review'],
              ['Archive Notifications', 'Enabled'],
              ['Auto Archive', 'Enabled after 5 years'],
              ['Retention Reminder', 'Quarterly'],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3">
                <p className="text-sm font-semibold text-slate-900">{label}</p>
                <p className="text-sm text-slate-600">{value}</p>
              </div>
            ))}
          </div>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-[24px] border border-slate-200 bg-white/80 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Archive className="h-4 w-4 text-amber-600" /> Archive preview
            </div>
            <div className="mt-4 rounded-[22px] border border-slate-200 bg-slate-50/80 p-4 text-sm text-slate-600">
              Archived records will appear in a dedicated archive workspace with review prompts and lifecycle history.
            </div>
          </motion.div>
        </div>
      </SettingCard>

      <SettingCard title="Archive Operations" subtitle="Set reminders and triggers" badge="Smart">
        <div className="space-y-3">
          <ToggleCard title="Auto archive" description="Move old docs into the archive bucket automatically" enabled />
          <ToggleCard title="Retention reminders" description="Notify admins ahead of archival review deadlines" enabled />
          <ToggleCard title="Archive notifications" description="Send updates when documents are archived" enabled />
        </div>
      </SettingCard>
    </div>
  )
}
