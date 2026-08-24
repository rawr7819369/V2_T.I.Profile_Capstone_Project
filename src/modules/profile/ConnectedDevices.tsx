import { Smartphone } from 'lucide-react'
import ProfileCard from '../../components/profile/ProfileCard'
import DeviceCard from '../../components/profile/DeviceCard'

const devices = [
  { name: 'MacBook Pro 16', browser: 'Chrome', os: 'macOS 15', lastActive: '2 min ago', trusted: true },
  { name: 'iPhone 15 Pro', browser: 'Safari', os: 'iOS 18', lastActive: '1 hour ago', trusted: true },
  { name: 'Surface Pro 9', browser: 'Edge', os: 'Windows 11', lastActive: '4 hours ago' },
]

export default function ConnectedDevices() {
  return (
    <ProfileCard title="Connected devices" subtitle="Review approved access points for executive operations">
      <div className="grid gap-4 lg:grid-cols-3">
        {devices.map((device) => (
          <DeviceCard key={device.name} {...device} />
        ))}
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:-translate-y-0.5 dark:text-slate-950">
          <Smartphone size={16} /> Manage devices
        </button>
        <button type="button" className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:-translate-y-0.5 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100">View details</button>
      </div>
    </ProfileCard>
  )
}
