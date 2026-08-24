import { motion, AnimatePresence } from 'framer-motion'
import { X, ShieldCheck } from 'lucide-react'
import type { RoleRecord } from '../../pages/super-admin/RolesPermissions'

interface RoleDetailsProps {
  role: RoleRecord
  isOpen: boolean
  onClose: () => void
}

const roleContent: Record<string, { can: string[]; cannot: string[] }> = {
  'super-admin': {
    can: ['Manage all users', 'Manage departments', 'Manage system settings', 'Configure integrations', 'Backup and restore'],
    cannot: ['Create custom roles', 'Delete predefined roles', 'Rename predefined roles'],
  },
  'department-admin': {
    can: ['Department files', 'OCR Center', 'Staff members', 'Department calendar', 'Department workspace', 'Storage', 'Reports', 'Archive', 'Smart Search'],
    cannot: ['Create departments', 'Delete departments', 'Manage other departments', 'Create admins', 'Assign roles', 'Backup system', 'Maintenance mode', 'License management', 'Security center', 'Global storage'],
  },
  staff: {
    can: ['Upload documents', 'Edit own documents', 'OCR upload', 'Search documents', 'Team workspace', 'Calendar', 'Shared files', 'View notifications'],
    cannot: ['Approve department settings', 'Assign users', 'Delete department', 'Manage storage', 'Access reports', 'Change department settings', 'Archive department', 'Manage roles'],
  },
}

export default function RoleDetails({ role, isOpen, onClose }: RoleDetailsProps) {
  const content = roleContent[role.id] ?? roleContent['staff']

  return (
    <AnimatePresence>
      {isOpen ? (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-40 bg-slate-950/50" onClick={onClose} />
          <motion.aside initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', stiffness: 220, damping: 24 }} className="fixed right-0 top-0 z-50 flex h-full w-full max-w-xl flex-col border-l border-slate-200/80 bg-white/95 p-5 shadow-2xl backdrop-blur-xl dark:border-slate-700 dark:bg-slate-950/95">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">Role Details</p>
                <h2 className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-100">{role.name}</h2>
              </div>
              <button type="button" onClick={onClose} className="rounded-2xl border border-slate-200 bg-white/80 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300" aria-label="Close role details">
                <X size={18} />
              </button>
            </div>

            <div className="mt-6 rounded-[24px] border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/70">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-100">
                <ShieldCheck size={16} className="text-amber-500" /> Role Information
              </div>
              <div className="mt-4 space-y-3 text-sm text-slate-600 dark:text-slate-400">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">Role Name</p>
                  <p className="mt-1">{role.name}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">Description</p>
                  <p className="mt-1">{role.description}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">Status</p>
                  <p className="mt-1">System Role</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">Created By</p>
                  <p className="mt-1">System</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">Cannot be deleted.</p>
                </div>
              </div>
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div className="rounded-[24px] border border-emerald-200 bg-emerald-50/80 p-4 dark:border-emerald-900/60 dark:bg-emerald-400/10">
                <h3 className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">Can</h3>
                <ul className="mt-3 space-y-2 text-sm text-emerald-700 dark:text-emerald-300">
                  {content.can.map((item) => <li key={item} className="flex items-start gap-2"><span>✔</span><span>{item}</span></li>)}
                </ul>
              </div>
              <div className="rounded-[24px] border border-rose-200 bg-rose-50/80 p-4 dark:border-rose-900/60 dark:bg-rose-400/10">
                <h3 className="text-sm font-semibold text-rose-700 dark:text-rose-300">Cannot</h3>
                <ul className="mt-3 space-y-2 text-sm text-rose-700 dark:text-rose-300">
                  {content.cannot.map((item) => <li key={item} className="flex items-start gap-2"><span>✖</span><span>{item}</span></li>)}
                </ul>
              </div>
            </div>
          </motion.aside>
        </>
      ) : null}
    </AnimatePresence>
  )
}
