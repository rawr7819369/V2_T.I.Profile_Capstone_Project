import { useState } from 'react'
import { CalendarDays } from 'lucide-react'
import ProfileCard from '../../components/profile/ProfileCard'

const items = [
  { date: '2026-07-16', time: '08:42 AM', ip: '192.168.20.42', browser: 'Chrome', device: 'MacBook Pro 16', status: 'Successful', location: 'Quezon City' },
  { date: '2026-07-15', time: '06:22 PM', ip: '192.168.20.42', browser: 'Chrome', device: 'MacBook Pro 16', status: 'Successful', location: 'Quezon City' },
  { date: '2026-07-14', time: '11:10 AM', ip: '10.14.2.88', browser: 'Edge', device: 'Surface Pro 9', status: 'Successful', location: 'Pasig City' },
  { date: '2026-07-13', time: '09:18 PM', ip: '172.16.1.18', browser: 'Safari', device: 'iPad Air', status: 'Blocked', location: 'Makati City' },
]

export default function LoginHistory() {
  const [range, setRange] = useState('7d')

  return (
    <ProfileCard title="Login history" subtitle="Review recent sign-ins and security posture">
      <div className="mb-4 flex flex-wrap gap-2">
        {['Today', '7d', '30d'].map((item) => (
          <button key={item} type="button" onClick={() => setRange(item)} className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${range === item ? 'bg-amber-500 text-slate-900' : 'bg-white/80 text-slate-600 dark:bg-slate-800/70 dark:text-slate-300'}`}>
            {item === '7d' ? 'Last 7 days' : item === '30d' ? 'Last 30 days' : 'Today'}
          </button>
        ))}
      </div>
      <div className="space-y-3">
        {items.map((item) => (
          <div key={`${item.date}-${item.time}`} className="flex flex-col gap-3 rounded-[24px] border border-slate-200 bg-white/70 p-4 shadow-sm md:flex-row md:items-center md:justify-between dark:border-slate-700 dark:bg-slate-800/70">
            <div className="flex items-start gap-3">
              <div className="rounded-2xl bg-amber-50 p-2 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300"><CalendarDays size={16} /></div>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{item.date} • {item.time}</p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">{item.browser} • {item.device} • {item.location}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <span className="text-slate-500 dark:text-slate-300">{item.ip}</span>
              <span className={`rounded-full px-2.5 py-1 font-semibold ${item.status === 'Successful' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{item.status}</span>
            </div>
          </div>
        ))}
      </div>
    </ProfileCard>
  )
}
