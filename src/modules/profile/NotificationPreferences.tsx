import { useState } from 'react'
import ProfileCard from '../../components/profile/ProfileCard'

const initialPreferences = [
  { label: 'Email notifications', enabled: true },
  { label: 'Security alerts', enabled: true },
  { label: 'Announcement notifications', enabled: true },
  { label: 'Maintenance alerts', enabled: false },
  { label: 'Backup reports', enabled: true },
  { label: 'Audit log reports', enabled: false },
]

export default function NotificationPreferences() {
  const [preferences, setPreferences] = useState(initialPreferences)

  return (
    <ProfileCard title="Notification preferences" subtitle="Adjust how leadership communications are delivered">
      <div className="space-y-3">
        {preferences.map((preference, index) => (
          <label key={preference.label} className="flex items-center justify-between rounded-[20px] border border-slate-200 bg-white/70 px-4 py-3 shadow-sm dark:border-slate-700 dark:bg-slate-800/70">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{preference.label}</span>
            <button
              type="button"
              onClick={() => setPreferences((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, enabled: !item.enabled } : item))}
              className={`relative h-6 w-11 rounded-full transition ${preference.enabled ? 'bg-amber-500' : 'bg-slate-300 dark:bg-slate-600'}`}
              aria-pressed={preference.enabled}
            >
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition ${preference.enabled ? 'left-5' : 'left-0.5'}`} />
            </button>
          </label>
        ))}
      </div>
    </ProfileCard>
  )
}
