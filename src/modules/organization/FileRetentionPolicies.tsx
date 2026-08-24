import { DatabaseZap, Clock3, ShieldCheck, Layers3 } from 'lucide-react'
import SettingsCard from '../../components/organization/SettingsCard'
import SectionCard from '../../components/organization/SectionCard'
import type { RetentionPolicyData } from '../../pages/super-admin/Organization'

interface FileRetentionPoliciesProps {
  data: RetentionPolicyData
  onChange: (changes: Partial<RetentionPolicyData>) => void
  isDark?: boolean
}

export default function FileRetentionPolicies({ data, onChange, isDark = false }: FileRetentionPoliciesProps) {
  return (
    <SettingsCard title="File retention policies" subtitle="Govern record life-cycle, archival behavior, and retention windows for institutional documents." icon={DatabaseZap} isDark={isDark}>
      <div className="space-y-6">
        <SectionCard title="Retention settings" subtitle="Set framework defaults that will inform archival and disposal workflows." isDark={isDark}>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Default retention period</label>
              <input value={data.defaultRetentionPeriod} onChange={(event) => onChange({ defaultRetentionPeriod: event.target.value })} className={`mt-2 w-full rounded-2xl border px-3 py-3 text-sm outline-none transition focus:border-amber-400 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`} />
            </div>
            <div>
              <label className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Archive after</label>
              <input value={data.archiveAfter} onChange={(event) => onChange({ archiveAfter: event.target.value })} className={`mt-2 w-full rounded-2xl border px-3 py-3 text-sm outline-none transition focus:border-amber-400 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`} />
            </div>
            <div>
              <label className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Deletion rule</label>
              <select value={data.deletionRule} onChange={(event) => onChange({ deletionRule: event.target.value as RetentionPolicyData['deletionRule'] })} className={`mt-2 w-full rounded-2xl border px-3 py-3 text-sm outline-none transition focus:border-amber-400 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`}>
                <option>Auto-delete after retention period</option>
                <option>Archive and review manually</option>
                <option>Keep indefinitely with legal hold</option>
              </select>
            </div>
            <div>
              <label className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Compliance mode</label>
              <select value={data.complianceMode} onChange={(event) => onChange({ complianceMode: event.target.value as RetentionPolicyData['complianceMode'] })} className={`mt-2 w-full rounded-2xl border px-3 py-3 text-sm outline-none transition focus:border-amber-400 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`}>
                <option>Standard</option>
                <option>Restricted</option>
                <option>Audit-first</option>
              </select>
            </div>
          </div>
        </SectionCard>

        <div className="grid gap-4 lg:grid-cols-2">
          <SectionCard title="Retention schedule" subtitle="Preview policy behavior by document class." isDark={isDark}>
            <div className="space-y-3">
              {[
                ['Memoranda', '5 years'],
                ['Approval logs', '7 years'],
                ['Student records', '10 years'],
              ].map(([name, span]) => (
                <div key={name} className={`flex items-center justify-between rounded-[20px] border px-4 py-3 ${isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-white/80'}`}>
                  <div className="flex items-center gap-2">
                    <Clock3 size={15} className="text-amber-500" />
                    <span className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{name}</span>
                  </div>
                  <span className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{span}</span>
                </div>
              ))}
            </div>
          </SectionCard>
          <SectionCard title="Compliance readiness" subtitle="Support future governance and audit integration." isDark={isDark}>
            <div className="space-y-3">
              <div className={`rounded-[20px] border px-4 py-3 ${isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-white/80'}`}>
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900"><ShieldCheck size={15} /> Controlled retention</div>
                <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Enforces class-based lifecycle rules for institutional records.</p>
              </div>
              <div className={`rounded-[20px] border px-4 py-3 ${isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-white/80'}`}>
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900"><Layers3 size={15} /> Layered storage</div>
                <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Supports future archive tiers and legal hold operations.</p>
              </div>
            </div>
          </SectionCard>
        </div>
      </div>
    </SettingsCard>
  )
}
