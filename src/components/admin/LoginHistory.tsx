import { motion } from 'framer-motion'
import type { LoginEntry } from '../../types/profile'

interface LoginHistoryProps {
  entries: LoginEntry[]
}

export default function LoginHistory({ entries }: LoginHistoryProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-[32px] border border-slate-200/80 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)] backdrop-blur-xl"
    >
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-semibold text-slate-900">Login History</h3>
          <p className="mt-1 text-sm text-slate-500">Recent sign-ins from your connected devices.</p>
        </div>
        <div className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-600">Page 1 of 3</div>
      </div>

      <div className="mt-6 overflow-hidden rounded-[24px] border border-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Time</th>
              <th className="px-4 py-3 font-medium">Device</th>
              <th className="px-4 py-3 font-medium">Browser</th>
              <th className="px-4 py-3 font-medium">IP</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
            {entries.map((entry) => (
              <tr key={`${entry.date}-${entry.time}`}>
                <td className="px-4 py-3">{entry.date}</td>
                <td className="px-4 py-3">{entry.time}</td>
                <td className="px-4 py-3">{entry.device}</td>
                <td className="px-4 py-3">{entry.browser}</td>
                <td className="px-4 py-3">{entry.ip}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-700">{entry.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
        <p>Showing 5 of 15 recent sessions</p>
        <div className="flex gap-2">
          <button className="rounded-full border border-slate-200 px-3 py-1" type="button">Previous</button>
          <button className="rounded-full border border-slate-200 px-3 py-1" type="button">Next</button>
        </div>
      </div>
    </motion.section>
  )
}
