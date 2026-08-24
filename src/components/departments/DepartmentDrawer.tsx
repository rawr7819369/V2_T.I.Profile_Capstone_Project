import { motion, AnimatePresence } from 'framer-motion'
import { Building2, CalendarDays, FileText, Mail, Phone, ShieldCheck, Sparkles, X } from 'lucide-react'
import type { Department } from '../../types/department'

interface DepartmentDrawerProps {
  department: Department | null
  open: boolean
  onClose: () => void
}

export default function DepartmentDrawer({ department, open, onClose }: DepartmentDrawerProps) {
  if (!department) return null

  const staffRoster = [
    { name: 'Maria Santos', position: 'Administrative Staff', status: 'Active' },
    { name: 'John Reyes', position: 'Office Staff', status: 'Active' },
    { name: 'Ana Cruz', position: 'Administrative Assistant', status: 'On Leave' },
  ]

  const activities = [
    { label: 'Maria Santos uploaded', detail: 'Incoming Letter.pdf', time: 'Today' },
    { label: 'Dean Cruz approved', detail: 'Memorandum #2026-041', time: 'Yesterday' },
    { label: 'John Reyes archived', detail: 'Budget Proposal.pdf', time: 'July 12' },
  ]

  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-40 bg-slate-950/60" onClick={onClose}>
          <motion.aside initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', stiffness: 220, damping: 24 }} className="ml-auto flex h-full w-full max-w-[480px] flex-col overflow-y-auto border-l border-slate-200 bg-white/95 p-5 shadow-2xl backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/95" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">Department View</p>
                <h3 className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-100">{department.name}</h3>
              </div>
              <button type="button" onClick={onClose} className="rounded-full border border-slate-200 p-2 text-slate-600 dark:border-slate-700 dark:text-slate-300" aria-label="Close details drawer">
                <X size={16} />
              </button>
            </div>

            <div className="mt-5 rounded-[24px] border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/70">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{department.name}</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Department Code: {department.code}</p>
                </div>
                <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
                  <span className="mr-1">●</span> {department.status}
                </span>
              </div>
              <div className="mt-4 grid gap-3 text-sm text-slate-600 dark:text-slate-300 sm:grid-cols-2">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Created</p>
                  <p className="mt-1 font-medium">{department.createdAt}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Last Updated</p>
                  <p className="mt-1 font-medium">July 12, 2026</p>
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-[24px] border border-slate-200 bg-white/80 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800/70">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Department Administrator</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Most important section</p>
                </div>
                <div className="rounded-2xl p-2" style={{ backgroundColor: `${department.color}20`, color: department.color }}>
                  <Building2 size={16} />
                </div>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <img src={department.administratorAvatar} alt={department.administrator} className="h-12 w-12 rounded-full object-cover" />
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">{department.administrator}</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Role: Department Administrator</p>
                </div>
              </div>
              <div className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                <div className="flex items-center gap-2"><Mail size={15} /> {department.administratorEmail}</div>
                <div className="flex items-center gap-2"><Phone size={15} /> {department.administratorPhone}</div>
                <div className="flex items-center gap-2"><ShieldCheck size={15} /> Status: Active</div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 dark:border-slate-600 dark:bg-slate-700/80 dark:text-slate-100">View Profile</button>
                <button type="button" className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 dark:border-slate-600 dark:bg-slate-700/80 dark:text-slate-100">Replace Administrator</button>
                <button type="button" className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 dark:border-slate-600 dark:bg-slate-700/80 dark:text-slate-100">Remove Assignment</button>
              </div>
            </div>

            <div className="mt-5 rounded-[24px] border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/70">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Staff Members</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Assigned to the dean</p>
                </div>
                <button type="button" className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-200">Assign Staff</button>
              </div>
              <div className="mt-4 space-y-2">
                {staffRoster.map((member) => (
                  <div key={member.name} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white/80 px-3 py-2 dark:border-slate-700 dark:bg-slate-900/70">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-sm font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                        {member.name.split(' ').map((part) => part[0]).join('').slice(0, 2)}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{member.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{member.position}</p>
                      </div>
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${member.status === 'Active' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300'}`}>
                      {member.status}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-200">Transfer Staff</button>
                <button type="button" className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-200">Remove Staff</button>
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-[20px] border border-slate-200 bg-white/80 p-3 shadow-sm dark:border-slate-700 dark:bg-slate-800/70">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Department Name</p>
                <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100">{department.name}</p>
              </div>
              <div className="rounded-[20px] border border-slate-200 bg-white/80 p-3 shadow-sm dark:border-slate-700 dark:bg-slate-800/70">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Department Code</p>
                <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100">{department.code}</p>
              </div>
              <div className="rounded-[20px] border border-slate-200 bg-white/80 p-3 shadow-sm dark:border-slate-700 dark:bg-slate-800/70">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Office</p>
                <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100">{department.office}</p>
              </div>
              <div className="rounded-[20px] border border-slate-200 bg-white/80 p-3 shadow-sm dark:border-slate-700 dark:bg-slate-800/70">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Description</p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{department.description}</p>
              </div>
            </div>

            <div className="mt-5 rounded-[24px] border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/70">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200"><Sparkles size={15} className="text-amber-500" /> Storage</div>
              <div className="mt-3 flex items-center justify-between text-sm text-slate-600 dark:text-slate-300">
                <span>Used</span><span className="font-semibold">{department.storageUsed}</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-sm text-slate-600 dark:text-slate-300">
                <span>Allocated</span><span className="font-semibold">20 GB</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-sm text-slate-600 dark:text-slate-300">
                <span>Remaining</span><span className="font-semibold">11.6 GB</span>
              </div>
              <div className="mt-3 h-2 rounded-full bg-slate-200 dark:bg-slate-700">
                <div className="h-2 w-[72%] rounded-full bg-amber-500" />
              </div>
              <button type="button" className="mt-3 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-200">View Storage</button>
            </div>

            <div className="mt-5 rounded-[24px] border border-slate-200 bg-white/80 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800/70">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200"><FileText size={15} className="text-sky-500" /> Document Summary</div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-900/70">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Total Files</p>
                  <p className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-100">{department.files}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-900/70">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Archived</p>
                  <p className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-100">{department.archiveFiles}</p>
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-[24px] border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/70">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200"><ShieldCheck size={15} className="text-emerald-500" /> Policies</div>
              <div className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                <div className="flex items-center justify-between"><span>Storage Quota</span><span className="font-semibold">{department.storageQuota}</span></div>
                <div className="flex items-center justify-between"><span>Maximum Upload Size</span><span className="font-semibold">{department.maxUploadSize}</span></div>
              </div>
              <button type="button" className="mt-3 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-200">Edit Policies</button>
            </div>

            <div className="mt-5 rounded-[24px] border border-slate-200 bg-white/80 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800/70">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200"><CalendarDays size={15} className="text-amber-500" /> Recent Department Activity</div>
              <div className="mt-3 space-y-3">
                {activities.map((activity) => (
                  <div key={activity.detail} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-900/70">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{activity.label}</p>
                      <span className="text-xs uppercase tracking-[0.2em] text-slate-400">{activity.time}</span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{activity.detail}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" className="rounded-2xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white dark:bg-slate-100 dark:text-slate-900">Edit Department</button>
              <button type="button" className="rounded-2xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Replace Department Administrator</button>
              <button type="button" className="rounded-2xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Assign Staff</button>
              <button type="button" className="rounded-2xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">View Workspace</button>
              <button type="button" className="rounded-2xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">View Storage</button>
              <button type="button" className="rounded-2xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Archive Department</button>
              <button type="button" className="rounded-2xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Delete Department</button>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
