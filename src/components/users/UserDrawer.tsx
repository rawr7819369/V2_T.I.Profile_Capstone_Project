import { AnimatePresence, motion } from 'framer-motion'
import { BadgeCheck, Building2, Mail, Phone, ShieldCheck, UserRound, X } from 'lucide-react'

interface UserDrawerProps {
  user: {
    name: string
    employeeId: string
    email: string
    department: string
    role: string
    status: string
    lastLogin: string
    createdDate: string
    phone: string
    office: string
    position: string
    username?: string
    passwordChanged?: string
    activeSessions?: number
    loginAttempts?: number
    uploadedFiles?: number
    ocrDocuments?: number
    aiDrafts?: number
    storageUsed?: string
  } | null
  open: boolean
  onClose: () => void
}

export default function UserDrawer({ user, open, onClose }: UserDrawerProps) {
  if (!user) return null

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-slate-950/45" onClick={onClose} />
          <motion.aside initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', stiffness: 220, damping: 24 }} className="fixed right-0 top-0 z-[60] flex h-full w-full max-w-[460px] flex-col border-l border-slate-200 bg-white shadow-[0_25px_90px_-30px_rgba(15,23,42,0.35)] dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-700">
              <div>
                <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">User profile</p>
                <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">{user.name}</h2>
              </div>
              <button type="button" onClick={onClose} className="rounded-full border border-slate-200 p-2 text-slate-600 dark:border-slate-700 dark:text-slate-300" aria-label="Close drawer">
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              <section className="rounded-[24px] border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/70">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">{user.name.split(' ').map((part) => part[0]).join('').slice(0, 2)}</div>
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">{user.name}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{user.position}</p>
                  </div>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl bg-white p-3 text-sm text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                    <div className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200"><Mail size={14} /> Email</div>
                    <p className="mt-2">{user.email}</p>
                  </div>
                  <div className="rounded-2xl bg-white p-3 text-sm text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                    <div className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200"><Phone size={14} /> Contact</div>
                    <p className="mt-2">{user.phone}</p>
                  </div>
                </div>
              </section>

              <section className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-[24px] border border-slate-200 p-4 dark:border-slate-700">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200"><UserRound size={15} /> Profile</div>
                  <div className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                    <p><span className="font-medium text-slate-700 dark:text-slate-200">Employee ID:</span> {user.employeeId}</p>
                    <p><span className="font-medium text-slate-700 dark:text-slate-200">Department:</span> {user.department}</p>
                    <p><span className="font-medium text-slate-700 dark:text-slate-200">Office:</span> {user.office}</p>
                    <p><span className="font-medium text-slate-700 dark:text-slate-200">Position:</span> {user.position}</p>
                  </div>
                </div>
                <div className="rounded-[24px] border border-slate-200 p-4 dark:border-slate-700">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200"><BadgeCheck size={15} /> Account</div>
                  <div className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                    <p><span className="font-medium text-slate-700 dark:text-slate-200">Username:</span> {user.username}</p>
                    <p><span className="font-medium text-slate-700 dark:text-slate-200">Role:</span> {user.role}</p>
                    <p><span className="font-medium text-slate-700 dark:text-slate-200">Status:</span> {user.status}</p>
                    <p><span className="font-medium text-slate-700 dark:text-slate-200">Created Date:</span> {user.createdDate}</p>
                  </div>
                </div>
              </section>

              <section className="rounded-[24px] border border-slate-200 p-4 dark:border-slate-700">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200"><ShieldCheck size={15} /> Security</div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl bg-slate-50 p-3 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <p className="font-medium text-slate-700 dark:text-slate-200">Password Last Changed</p>
                    <p className="mt-1">{user.passwordChanged}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-3 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <p className="font-medium text-slate-700 dark:text-slate-200">2FA</p>
                    <p className="mt-1">Enabled • Placeholder</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-3 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <p className="font-medium text-slate-700 dark:text-slate-200">Active Sessions</p>
                    <p className="mt-1">{user.activeSessions}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-3 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <p className="font-medium text-slate-700 dark:text-slate-200">Login Attempts</p>
                    <p className="mt-1">{user.loginAttempts}</p>
                  </div>
                </div>
              </section>

              <section className="rounded-[24px] border border-slate-200 p-4 dark:border-slate-700">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200"><Building2 size={15} /> Statistics</div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl bg-slate-50 p-3 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <p className="font-medium text-slate-700 dark:text-slate-200">Uploaded Files</p>
                    <p className="mt-1">{user.uploadedFiles}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-3 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <p className="font-medium text-slate-700 dark:text-slate-200">OCR Documents</p>
                    <p className="mt-1">{user.ocrDocuments}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-3 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <p className="font-medium text-slate-700 dark:text-slate-200">AI Drafts</p>
                    <p className="mt-1">{user.aiDrafts}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-3 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <p className="font-medium text-slate-700 dark:text-slate-200">Storage Used</p>
                    <p className="mt-1">{user.storageUsed}</p>
                  </div>
                </div>
              </section>
            </div>

            <div className="border-t border-slate-200 p-4 dark:border-slate-700">
              <div className="flex flex-wrap gap-2">
                <button type="button" className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">Edit User</button>
                <button type="button" className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">Reset Password</button>
                <button type="button" className="rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">Suspend User</button>
                <button type="button" className="rounded-2xl bg-amber-500 px-3 py-2 text-sm font-semibold text-slate-900">Activate User</button>
                <button type="button" className="rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">Delete User</button>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
