import { DatabaseZap, Clock3, ShieldCheck, Layers3 } from 'lucide-react'
import SettingsCard from '../../components/organization/SettingsCard'
import SectionCard from '../../components/organization/SectionCard'
import type { RetentionPolicyData } from '../../types/organization'

interface FileRetentionPoliciesProps {
  data: RetentionPolicyData
  onChange: (changes: Partial<RetentionPolicyData>) => void
  isDark?: boolean
}

export default function FileRetentionPolicies({ data, onChange, isDark = false }: FileRetentionPoliciesProps) {
  return (
    <SettingsCard title="Archive and review policies" subtitle="Archived documents remain available indefinitely; archiving and review are manual." icon={DatabaseZap} isDark={isDark}>
      <div className="space-y-6">
        <SectionCard title="Archive settings" subtitle="No automatic document movement or deletion is configured." isDark={isDark}>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Manual review interval</label>
              <input value={data.reviewInterval} onChange={(event) => onChange({ reviewInterval: event.target.value })} className={`mt-2 w-full rounded-2xl border px-3 py-3 text-sm outline-none transition focus:border-amber-400 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`} />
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
          <SectionCard title="Archive preservation" subtitle="Documents are kept; this schedule does not trigger automatic movement or deletion." isDark={isDark}>
            <div className="space-y-3">
              {[
                ['Memoranda', 'Keep indefinitely'],
                ['Approval logs', 'Keep indefinitely'],
                ['Student records', 'Keep indefinitely'],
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
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900"><ShieldCheck size={15} /> Manual archive control</div>
                <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Only authorized users can archive documents.</p>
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
