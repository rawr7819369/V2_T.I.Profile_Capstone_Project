import { motion } from 'framer-motion'
import { Lock, Share2, Users2 } from 'lucide-react'
import SettingCard from '../../components/settings/SettingCard'
import ToggleCard from '../../components/settings/ToggleCard'

export default function SharingPermissions() {
  return (
    <div className="space-y-6">
      <SettingCard title="Sharing Controls" subtitle="Configure how department content is shared" badge="Secure">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-3">
            <ToggleCard title="Department sharing" description="Allow department users to share files internally" enabled />
            <ToggleCard title="Cross-department sharing" description="Permit selected exchanges across units" enabled />
            <ToggleCard title="Public links" description="Create public-facing links for approved content" enabled={false} />
            <ToggleCard title="Password protected links" description="Add a password requirement for external links" enabled={false} />
          </div>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-[24px] border border-slate-200 bg-white/80 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Share2 className="h-4 w-4 text-amber-600" /> Permission summary
            </div>
            <div className="mt-4 space-y-3">
              {[
                ['QR sharing', 'Enabled for quick mobile access'],
                ['Expiration dates', 'Optional for temporary links'],
                ['Download permissions', 'Available for shared files'],
                ['Comment permissions', 'Enabled for department members'],
              ].map(([label, detail]) => (
                <div key={label} className="rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm text-slate-600">
                  <p className="font-semibold text-slate-900">{label}</p>
                  <p className="mt-1">{detail}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </SettingCard>

      <SettingCard title="Access Rights" subtitle="Choose the sharing model for future integrations" badge="Ready">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            ['Preview only', 'Ideal for public-facing reference files'],
            ['Edit permissions', 'For collaborative department workspaces'],
            ['Comment permissions', 'Enable feedback loops for reviewers'],
          ].map(([label, detail]) => (
            <div key={label} className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                {label === 'Preview only' ? <Lock className="h-4 w-4 text-amber-600" /> : <Users2 className="h-4 w-4 text-amber-600" />}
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
