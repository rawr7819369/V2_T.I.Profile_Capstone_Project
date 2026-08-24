import { motion } from 'framer-motion'
import { LayoutGrid } from 'lucide-react'
import SettingCard from '../../components/settings/SettingCard'
import ToggleCard from '../../components/settings/ToggleCard'

export default function WorkspaceSettings() {
  return (
    <div className="space-y-6">
      <SettingCard title="Workspace Preferences" subtitle="Customize how the department workspace behaves" badge="Workspace">
        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="space-y-4">
            {[
              ['Workspace Name', 'Registrar Workspace'],
              ['Workspace Description', 'Department collaboration, approvals, and document governance'],
              ['Default Landing Module', 'Dashboard'],
              ['Recent Activity Display', 'Enabled'],
              ['Shared Folder Visibility', 'Department-wide'],
              ['Team Collaboration', 'Enabled'],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3">
                <p className="text-sm font-semibold text-slate-900">{label}</p>
                <p className="text-sm text-slate-600">{value}</p>
              </div>
            ))}
          </div>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-[24px] border border-slate-200 bg-white/80 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <LayoutGrid className="h-4 w-4 text-amber-600" /> Workspace theme
            </div>
            <div className="mt-4 rounded-[22px] border border-slate-200 bg-slate-50/80 p-4 text-sm text-slate-600">
              The workspace uses a polished, compact, high-clarity experience designed for department admins and reviewers.
            </div>
          </motion.div>
        </div>
      </SettingCard>

      <SettingCard title="Collaboration Controls" subtitle="Fine-tune the experience for your department" badge="Ready">
        <div className="space-y-3">
          <ToggleCard title="Announcements" description="Show departmental announcements in the workspace" enabled />
          <ToggleCard title="Team collaboration" description="Enable shared review and discussion threads" enabled />
          <ToggleCard title="Workspace theme" description="Use the premium department admin visual language" enabled />
        </div>
      </SettingCard>
    </div>
  )
}
