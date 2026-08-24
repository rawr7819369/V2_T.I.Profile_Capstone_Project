import SecurityAlertCard from '../../components/super-admin/SecurityAlertCard'

export default function SecurityOverview() {
  return (
    <div className="rounded-[28px] border border-slate-200/80 bg-white/80 p-4 shadow-[0_20px_60px_-20px_rgba(15,23,42,0.18)] backdrop-blur-xl">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Security Center</h3>
          <p className="text-sm text-slate-500">Steady monitoring for the institutional platform</p>
        </div>
        <div className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-600">Protected</div>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <SecurityAlertCard title="Suspicious Access Blocked" detail="Unrecognized sign-in attempt prevented across 3 sessions." severity="High" />
        <SecurityAlertCard title="MFA Enforcement" detail="All departmental admins remain compliant with enforced MFA." severity="Medium" />
      </div>
    </div>
  )
}
