import { useState } from 'react'
import { Monitor, MoreHorizontal } from 'lucide-react'
import ProfileCard from '../../components/profile/ProfileCard'
import SessionTable from '../../components/profile/SessionTable'

const sessions = [
  { device: 'MacBook Pro 16', browser: 'Chrome', os: 'macOS 15', ip: '192.168.20.42', loginTime: '08:42 AM', lastActivity: 'Just now', status: 'Active' },
  { device: 'Surface Pro 9', browser: 'Edge', os: 'Windows 11', ip: '10.14.2.88', loginTime: 'Yesterday', lastActivity: '1h ago', status: 'Active' },
  { device: 'iPad Air', browser: 'Safari', os: 'iPadOS 18', ip: '172.16.1.18', loginTime: '2 days ago', lastActivity: '4h ago', status: 'Idle' },
]

export default function ActiveSessions() {
  const [range, setRange] = useState('7d')

  return (
    <ProfileCard title="Active sessions" subtitle="Monitor access from executive and support devices">
      <div className="mb-4 flex flex-wrap gap-2">
        {['Today', '7d', '30d'].map((item) => (
          <button key={item} type="button" onClick={() => setRange(item)} className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${range === item ? 'bg-amber-500 text-slate-900' : 'bg-white/80 text-slate-600 dark:bg-slate-800/70 dark:text-slate-300'}`}>
            {item === '7d' ? 'Last 7 days' : item === '30d' ? 'Last 30 days' : 'Today'}
          </button>
        ))}
      </div>
      <SessionTable data={sessions} />
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/70 px-4 py-3 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100">
        <div className="flex items-center gap-2"><Monitor size={16} className="text-amber-500" /> 3 active sessions • 1 pending review</div>
        <button type="button" className="rounded-full border border-slate-200 p-2 dark:border-slate-700">
          <MoreHorizontal size={16} />
        </button>
      </div>
    </ProfileCard>
  )
}
