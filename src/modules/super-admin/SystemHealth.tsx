import SystemStatusCard from '../../components/super-admin/SystemStatusCard'

export default function SystemHealth() {
  return (
    <div className="rounded-[28px] border border-slate-200/80 bg-white/80 p-4 shadow-[0_20px_60px_-20px_rgba(15,23,42,0.18)] backdrop-blur-xl">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">System Health</h3>
          <p className="text-sm text-slate-500">Core services and operational reliability</p>
        </div>
        <div className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-amber-600">Monitoring</div>
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <SystemStatusCard title="Application Status" value="All services online" badge="Online" progress={98} accent="emerald" />
        <SystemStatusCard title="Database Status" value="Read/write operations stable" badge="Ready" progress={92} accent="amber" />
        <SystemStatusCard title="Backup Status" value="Last run 43 min ago" badge="Healthy" progress={95} accent="emerald" />
        <SystemStatusCard title="Integration Status" value="14 connectors synchronized" badge="Synced" progress={88} accent="slate" />
      </div>
    </div>
  )
}
