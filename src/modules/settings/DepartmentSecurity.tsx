import { KeyRound, ShieldCheck, Smartphone, TimerReset, UserCheck2 } from 'lucide-react'
import SettingCard from '../../components/settings/SettingCard'
import ProgressRing from '../../components/settings/ProgressRing'

export default function DepartmentSecurity() {
  return (
    <div className="space-y-6">
      <SettingCard title="Security Overview" subtitle="Department-level governance and available safeguards" badge="Score">
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="flex justify-center">
            <ProgressRing value={92} label="Security score" tone="emerald" />
          </div>
          <div className="space-y-3">
            {[
              ['Recent Login Activity', '3 successful sign-ins in the last 24h'],
              ['Trusted Devices', '4 verified devices'],
              ['Password Last Changed', '7 days ago'],
              ['2FA Status', 'Placeholder for future policy integration'],
              ['Session Activity', 'No unusual sessions detected'],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3">
                <p className="text-sm font-semibold text-slate-900">{label}</p>
                <p className="mt-1 text-sm text-slate-500">{value}</p>
              </div>
            ))}
          </div>
        </div>
      </SettingCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <SettingCard title="Access Controls" subtitle="Department-grade permissions and account posture" badge="Protected">
          <div className="space-y-3">
            {[
              ['Permission Summary', 'Admins, reviewers, and contributors'],
              ['Audit Log Summary', 'Captured for each department change'],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  {label === 'Permission Summary' ? <UserCheck2 className="h-4 w-4 text-amber-600" /> : <ShieldCheck className="h-4 w-4 text-amber-600" />}
                  {label}
                </div>
                <p className="mt-2 text-sm text-slate-500">{value}</p>
              </div>
            ))}
          </div>
        </SettingCard>

        <SettingCard title="Security Health" subtitle="Future-ready placeholders for policy controls" badge="Ready">
          <div className="space-y-3">
            {[
              ['Password policy', 'Managed outside this module'],
              ['2FA', 'Planned for future enforcement'],
              ['Session management', 'Preview enabled for admin review'],
            ].map(([label, detail]) => (
              <div key={label} className="rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  {label === 'Password policy' ? <KeyRound className="h-4 w-4 text-amber-600" /> : label === '2FA' ? <Smartphone className="h-4 w-4 text-amber-600" /> : <TimerReset className="h-4 w-4 text-amber-600" />}
                  {label}
                </div>
                <p className="mt-2 text-sm text-slate-500">{detail}</p>
              </div>
            ))}
          </div>
        </SettingCard>
      </div>
    </div>
  )
}
