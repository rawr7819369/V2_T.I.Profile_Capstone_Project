import { FileBadge, Hash, ShieldCheck, Sparkles } from 'lucide-react'
import SettingsCard from '../../components/organization/SettingsCard'
import SectionCard from '../../components/organization/SectionCard'
import type { DocumentNumberingData } from '../../pages/super-admin/Organization'

interface DocumentNumberingProps {
  data: DocumentNumberingData
  onChange: (changes: Partial<DocumentNumberingData>) => void
  isDark?: boolean
}

export default function DocumentNumbering({ data, onChange, isDark = false }: DocumentNumberingProps) {
  return (
    <SettingsCard title="Document numbering" subtitle="Standardize institutional document identifiers and approval numbering conventions." icon={FileBadge} isDark={isDark}>
      <div className="space-y-6">
        <SectionCard title="Numbering configuration" subtitle="Configure prefixing, padding, and document sequence logic." isDark={isDark}>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Prefix format</label>
              <input value={data.prefix} onChange={(event) => onChange({ prefix: event.target.value })} className={`mt-2 w-full rounded-2xl border px-3 py-3 text-sm outline-none transition focus:border-amber-400 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`} />
            </div>
            <div>
              <label className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Padding length</label>
              <input type="number" value={data.padding} onChange={(event) => onChange({ padding: Number(event.target.value) })} className={`mt-2 w-full rounded-2xl border px-3 py-3 text-sm outline-none transition focus:border-amber-400 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`} />
            </div>
            <div>
              <label className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Starting number</label>
              <input type="number" value={data.startingNumber} onChange={(event) => onChange({ startingNumber: Number(event.target.value) })} className={`mt-2 w-full rounded-2xl border px-3 py-3 text-sm outline-none transition focus:border-amber-400 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`} />
            </div>
            <div>
              <label className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Year format</label>
              <select value={data.yearFormat} onChange={(event) => onChange({ yearFormat: event.target.value as DocumentNumberingData['yearFormat'] })} className={`mt-2 w-full rounded-2xl border px-3 py-3 text-sm outline-none transition focus:border-amber-400 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`}>
                <option>YYYY</option>
                <option>YY</option>
              </select>
            </div>
          </div>
        </SectionCard>

        <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <SectionCard title="Sample format" subtitle="Preview how generated IDs will appear in the system." isDark={isDark}>
            <div className={`rounded-[24px] border p-5 ${isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50/80'}`}>
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-600"><Hash size={15} /> Example document ID</div>
              <div className="mt-3 text-2xl font-semibold text-slate-900">{data.prefix}-{String(data.startingNumber).padStart(data.padding, '0')}-{data.yearFormat}</div>
              <p className={`mt-2 text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>This format will be applied to memoranda, approvals, and internal correspondences.</p>
            </div>
          </SectionCard>
          <SectionCard title="Governance guardrails" subtitle="Keep numbering consistent and secure across departments." isDark={isDark}>
            <div className="space-y-3">
              <div className={`rounded-[20px] border px-4 py-3 ${isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-white/80'}`}>
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900"><ShieldCheck size={15} /> Sequential control</div>
                <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Each generated ID remains unique and tamper-resistant.</p>
              </div>
              <div className={`rounded-[20px] border px-4 py-3 ${isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-white/80'}`}>
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900"><Sparkles size={15} /> Approval readiness</div>
                <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Built to support future workflow engine integration.</p>
              </div>
            </div>
          </SectionCard>
        </div>
      </div>
    </SettingsCard>
  )
}
