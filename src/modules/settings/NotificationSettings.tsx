import { BellRing } from 'lucide-react'
import SettingCard from '../../components/settings/SettingCard'
import ToggleCard from '../../components/settings/ToggleCard'

const notifications = [
  ['Uploads', 'Notify administrators when new files arrive'],
  ['OCR Completed', 'Alert once recognition finishes successfully'],
  ['OCR Failed', 'Surface OCR issues immediately'],
  ['Approval Requests', 'Prompt reviewers for pending approvals'],
  ['Shared Files', 'Notify collaborators once files are shared'],
  ['Comments', 'Keep thread conversations visible'],
  ['Mentions', 'Surface direct mentions in review threads'],
  ['Storage Warning', 'Warn before capacity thresholds are exceeded'],
  ['Security Alert', 'Flag unusual access or permission changes'],
  ['Archive Reminder', 'Prompt review for archived records'],
]

export default function NotificationSettings() {
  return (
    <div className="space-y-6">
      <SettingCard title="Notification Preferences" subtitle="Choose how department updates should reach your team" badge="Alerts">
        <div className="grid gap-4 md:grid-cols-2">
          {notifications.map(([label, detail]) => (
            <div key={label} className="rounded-[22px] border border-slate-200 bg-slate-50/80 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-slate-900">{label}</p>
                <div className="rounded-full bg-white p-2 text-amber-600 shadow-sm"><BellRing className="h-4 w-4" /></div>
              </div>
              <p className="mt-2 text-sm text-slate-500">{detail}</p>
              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-center text-xs font-semibold text-slate-600">Email</div>
                <div className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-center text-xs font-semibold text-slate-600">In-App</div>
                <div className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-center text-xs font-semibold text-slate-600">Push</div>
              </div>
            </div>
          ))}
        </div>
      </SettingCard>

      <SettingCard title="Delivery Channels" subtitle="Set the notification delivery model" badge="Channels">
        <div className="space-y-3">
          <ToggleCard title="Email notifications" description="Send department summary updates by email" enabled />
          <ToggleCard title="In-app notifications" description="Surface alerts within the admin workspace" enabled />
          <ToggleCard title="Push notifications" description="Placeholder channel for future mobile delivery" enabled={false} />
        </div>
      </SettingCard>
    </div>
  )
}
