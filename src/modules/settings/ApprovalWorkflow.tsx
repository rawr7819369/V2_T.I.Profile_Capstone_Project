import { motion } from 'framer-motion'
import { Clock3, Sparkles } from 'lucide-react'
import SettingCard from '../../components/settings/SettingCard'
import ToggleCard from '../../components/settings/ToggleCard'

const stages = [
  { name: 'Draft', description: 'Initial upload and metadata capture', approver: 'Department Staff', time: '15 min', color: 'bg-amber-100 text-amber-800', priority: 'High' },
  { name: 'Department Review', description: 'Reviewer validates content and routing', approver: 'Department Head', time: '1 day', color: 'bg-slate-100 text-slate-700', priority: 'Critical' },
  { name: 'OCR Review', description: 'OCR confidence checks and corrections', approver: 'OCR Specialist', time: '2 hrs', color: 'bg-emerald-100 text-emerald-700', priority: 'Medium' },
  { name: 'AI Draft Review', description: 'AI-assisted summary and tagging review', approver: 'Assistant Admin', time: '45 min', color: 'bg-sky-100 text-sky-700', priority: 'Medium' },
  { name: 'Admin Approval', description: 'Final administrative sign-off', approver: 'Department Admin', time: '30 min', color: 'bg-violet-100 text-violet-700', priority: 'High' },
  { name: 'Released', description: 'Document becomes active in the workspace', approver: 'System', time: '10 min', color: 'bg-emerald-100 text-emerald-700', priority: 'Low' },
]

export default function ApprovalWorkflow() {
  return (
    <div className="space-y-6">
      <SettingCard title="Workflow Builder" subtitle="Design a department-only approver journey" badge="Builder">
        <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-3">
            {stages.map((stage, index) => (
              <motion.div key={stage.name} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04 }} className="rounded-[22px] border border-slate-200 bg-slate-50/80 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{stage.name}</p>
                    <p className="mt-1 text-sm text-slate-500">{stage.description}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${stage.color}`}>{stage.priority}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-3 text-sm text-slate-600">
                  <span className="rounded-full border border-slate-200 bg-white px-3 py-1">Approver: {stage.approver}</span>
                  <span className="rounded-full border border-slate-200 bg-white px-3 py-1 flex items-center gap-1"><Clock3 className="h-4 w-4" /> {stage.time}</span>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="space-y-4">
            <div className="rounded-[24px] border border-slate-200 bg-white/80 p-4">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Sparkles className="h-4 w-4 text-amber-600" /> Workflow preview
              </div>
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4 text-sm text-slate-600">
                Drag and drop stages to reorder the routing flow. Future backend services can bind these stages to real approval engines.
              </div>
            </div>
            <ToggleCard title="Notifications enabled" description="Alert approvers when a document advances" enabled />
            <ToggleCard title="Escalation reminders" description="Remind pending reviewers after SLA threshold" enabled />
          </div>
        </div>
      </SettingCard>

      <SettingCard title="Stage Controls" subtitle="Fine-tune timing and routing" badge="Ready">
        <div className="grid gap-4 md:grid-cols-2">
          {[
            ['Draft → Review handoff', 'Immediate'],
            ['Review → OCR review', 'Within 2 hours'],
            ['OCR → Admin sign-off', 'Same business day'],
            ['Notifications', 'Email + in-app'],
          ].map(([label, value]) => (
            <div key={label} className="rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3">
              <p className="text-sm font-semibold text-slate-900">{label}</p>
              <p className="mt-1 text-sm text-slate-500">{value}</p>
            </div>
          ))}
        </div>
      </SettingCard>
    </div>
  )
}
