interface SessionRow {
  device: string
  browser: string
  os: string
  ip: string
  loginTime: string
  lastActivity: string
  status: string
}

interface SessionTableProps {
  data: SessionRow[]
}

export default function SessionTable({ data }: SessionTableProps) {
  return (
    <div className="overflow-hidden rounded-[24px] border border-slate-200 bg-white/70 shadow-sm dark:border-slate-700 dark:bg-slate-800/90">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-700">
          <thead className="bg-slate-50/80 text-left dark:bg-slate-900/50">
            <tr>
              <th className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-200">Device</th>
              <th className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-200">Browser</th>
              <th className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-200">OS</th>
              <th className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-200">IP</th>
              <th className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-200">Login</th>
              <th className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-200">Activity</th>
              <th className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-200">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
            {data.map((row) => (
              <tr key={`${row.device}-${row.ip}`} className="transition hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100">{row.device}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{row.browser}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{row.os}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{row.ip}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{row.loginTime}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{row.lastActivity}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${row.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                    {row.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
