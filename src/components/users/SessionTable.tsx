interface SessionRow {
  user: string
  browser: string
  device: string
  os: string
  ip: string
  loginTime: string
  lastActivity: string
}

interface SessionTableProps {
  sessions: SessionRow[]
}

export default function SessionTable({ sessions }: SessionTableProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Active Login Sessions</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">Recent sign-ins and latest activity for active users.</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-[24px] border border-slate-200/80 bg-white/80 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50/90 text-slate-600 dark:bg-slate-800/90 dark:text-slate-300">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Browser</th>
              <th className="px-4 py-3">Device</th>
              <th className="px-4 py-3">OS</th>
              <th className="px-4 py-3">IP</th>
              <th className="px-4 py-3">Login Time</th>
              <th className="px-4 py-3">Last Activity</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((session, index) => (
              <tr key={`${session.user}-${index}`} className="border-t border-slate-100 bg-white/70 dark:border-slate-700 dark:bg-slate-900/60">
                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">{session.user}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{session.browser}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{session.device}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{session.os}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{session.ip}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{session.loginTime}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{session.lastActivity}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
