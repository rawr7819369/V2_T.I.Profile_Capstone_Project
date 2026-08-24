import { motion } from 'framer-motion'
import { ArrowRight, BriefcaseBusiness, FileCheck2, FolderKanban, ShieldCheck, Users } from 'lucide-react'
import SettingCard from '../../components/settings/SettingCard'
import ProfileCard from '../../components/settings/ProfileCard'

const overviewStats = [
  { label: 'Members', value: '36', icon: Users },
  { label: 'Active Documents', value: '1,284', icon: FileCheck2 },
  { label: 'Archived', value: '218', icon: FolderKanban },
  { label: 'Pending Approvals', value: '14', icon: ShieldCheck },
]

export default function DepartmentOverview() {
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <ProfileCard
          name="Registrar Office"
          code="TIP-QC-REG"
          head="Dr. Maria Santos"
          location="Main Administration Building, Room 204"
          contact="+63 2 8370 1234"
          email="registrar@tip.edu.ph"
        />

        <SettingCard title="Department Snapshot" subtitle="Current department health and readiness" badge="Live">
          <div className="grid gap-3 sm:grid-cols-2">
            {overviewStats.map(({ label, value, icon: Icon }) => (
              <div key={label} className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-500">{label}</p>
                  <div className="rounded-xl bg-white p-2 text-amber-600 shadow-sm">
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 text-2xl font-semibold text-slate-900">{value}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-2xl border border-amber-200/80 bg-amber-50/80 p-4 text-sm text-amber-900">
            <div className="flex items-center gap-2 font-semibold">
              <BriefcaseBusiness className="h-4 w-4" />
              Last updated 12 mins ago
            </div>
            <p className="mt-2">Department settings remain aligned with your current review workflow and retention policies.</p>
          </div>
        </SettingCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {[
          ['Storage Used', '87%', '3.4 TB of 4.0 TB'],
          ['OCR Documents', '641', 'Processed this month'],
          ['Pending Approvals', '14', 'Across 6 active workflows'],
        ].map(([label, value, detail]) => (
          <motion.div key={label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-[24px] border border-slate-200/80 bg-white/80 p-5 shadow-[0_18px_60px_-24px_rgba(15,23,42,0.16)]">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">{value}</p>
            <p className="mt-2 text-sm text-slate-500">{detail}</p>
          </motion.div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        {['Edit Profile', 'View Analytics', 'Manage Department'].map((label) => (
          <button key={label} type="button" className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-amber-300 hover:text-slate-900">
            {label}
            <ArrowRight className="h-4 w-4" />
          </button>
        ))}
      </div>
    </div>
  )
}
