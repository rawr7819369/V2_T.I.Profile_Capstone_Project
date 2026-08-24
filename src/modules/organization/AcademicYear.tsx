import { motion } from 'framer-motion'
import { CalendarRange, CheckCircle2, PlusCircle, Archive, BadgeCheck } from 'lucide-react'
import SettingsCard from '../../components/organization/SettingsCard'
import SectionCard from '../../components/organization/SectionCard'
import type { AcademicYearData } from '../../pages/super-admin/Organization'

interface AcademicYearProps {
  data: AcademicYearData
  onChange: (changes: Partial<AcademicYearData>) => void
  isDark?: boolean
}

export default function AcademicYear({ data, onChange, isDark = false }: AcademicYearProps) {
  return (
    <SettingsCard title="Academic year" subtitle="Define the active academic cycle and semester context for institutional operations." icon={CalendarRange} isDark={isDark}>
      <div className="space-y-6">
        <SectionCard title="Current academic year" subtitle="Choose the active academic window and semester state." isDark={isDark}>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Academic year</label>
              <input value={data.currentYear} onChange={(event) => onChange({ currentYear: event.target.value })} className={`mt-2 w-full rounded-2xl border px-3 py-3 text-sm outline-none transition focus:border-amber-400 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`} />
            </div>
            <div>
              <label className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Semester</label>
              <select value={data.semester} onChange={(event) => onChange({ semester: event.target.value as AcademicYearData['semester'] })} className={`mt-2 w-full rounded-2xl border px-3 py-3 text-sm outline-none transition focus:border-amber-400 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`}>
                <option>First Semester</option>
                <option>Second Semester</option>
                <option>Summer</option>
              </select>
            </div>
            <div>
              <label className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Status</label>
              <select value={data.status} onChange={(event) => onChange({ status: event.target.value as AcademicYearData['status'] })} className={`mt-2 w-full rounded-2xl border px-3 py-3 text-sm outline-none transition focus:border-amber-400 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`}>
                <option>Active</option>
                <option>Upcoming</option>
                <option>Closed</option>
              </select>
            </div>
          </div>
        </SectionCard>

        <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <SectionCard title="Academic cycles" subtitle="Manage upcoming and archived academic years." isDark={isDark}>
            <div className="space-y-3">
              {data.history.map((entry) => (
                <motion.div layout key={entry.year} className={`flex flex-wrap items-center justify-between rounded-[20px] border px-4 py-3 ${isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-white/80'}`}>
                  <div>
                    <p className={`font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{entry.year}</p>
                    <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{entry.semester} · {entry.status}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {entry.status === 'Active' ? <CheckCircle2 size={16} className="text-emerald-500" /> : <BadgeCheck size={16} className="text-slate-400" />}
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${entry.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{entry.status}</span>
                  </div>
                </motion.div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Quick actions" subtitle="Prepare the next academic cycle in one place." isDark={isDark}>
            <div className="space-y-3">
              <button type="button" className="flex w-full items-center justify-between rounded-[20px] border border-amber-200 bg-amber-50 px-4 py-3 text-left text-sm font-semibold text-amber-700">
                <span className="flex items-center gap-2"><PlusCircle size={16} /> Set Active</span>
                <span className="text-xs uppercase tracking-[0.2em]">Action</span>
              </button>
              <button type="button" className="flex w-full items-center justify-between rounded-[20px] border border-slate-200 bg-white px-4 py-3 text-left text-sm font-semibold text-slate-700">
                <span className="flex items-center gap-2"><PlusCircle size={16} /> Add Academic Year</span>
                <span className="text-xs uppercase tracking-[0.2em]">Mock</span>
              </button>
              <button type="button" className="flex w-full items-center justify-between rounded-[20px] border border-slate-200 bg-white px-4 py-3 text-left text-sm font-semibold text-slate-700">
                <span className="flex items-center gap-2"><Archive size={16} /> Archive Academic Year</span>
                <span className="text-xs uppercase tracking-[0.2em]">Mock</span>
              </button>
            </div>
          </SectionCard>
        </div>
      </div>
    </SettingsCard>
  )
}
