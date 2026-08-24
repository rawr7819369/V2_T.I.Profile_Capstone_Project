import { KeyRound, Lock, ShieldCheck, Smartphone } from 'lucide-react'
import ProfileCard from '../../components/profile/ProfileCard'
import SecurityCard from '../../components/profile/SecurityCard'

export default function SecurityOverview() {
  return (
    <ProfileCard title="Security center" subtitle="Executive security posture and recovery controls" accent="slate">
      <div className="grid gap-4 lg:grid-cols-2">
        <SecurityCard title="Password status" value="Strong" detail="Last changed 14 days ago" icon={<Lock size={18} />} />
        <SecurityCard title="2FA" value="Enabled" detail="Verified on all admin devices" icon={<ShieldCheck size={18} />} />
        <SecurityCard title="Recovery email" value="maria@backup.tip.edu.ph" detail="Primary recovery contact" icon={<KeyRound size={18} />} />
        <SecurityCard title="Recovery phone" value="+63 917 555 0198" detail="SMS and voice fallback" icon={<Smartphone size={18} />} />
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" className="rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:-translate-y-0.5 dark:text-slate-950">Change password</button>
        <button type="button" className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:-translate-y-0.5 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100">Enable 2FA</button>
        <button type="button" className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:-translate-y-0.5 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100">View security logs</button>
      </div>
    </ProfileCard>
  )
}
