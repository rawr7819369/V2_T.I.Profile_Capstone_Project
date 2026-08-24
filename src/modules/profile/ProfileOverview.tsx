import { useState } from 'react'
import { motion } from 'framer-motion'
import { Camera, Download, Loader2, Mail, PencilLine, Save, ShieldCheck, X } from 'lucide-react'
import ProfileAvatar from '../../components/profile/ProfileAvatar'
import { useAuth } from '../../hooks/useAuth'
import { updateUser } from '../../firebase/firestore'

export default function ProfileOverview() {
  const { userProfile, refreshProfile, currentUser } = useAuth()
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [draftProfile, setDraftProfile] = useState({
    fullName: userProfile?.fullName ?? '',
    email: userProfile?.email ?? '',
    phone: userProfile?.phone ?? '',
    institution: userProfile?.institution ?? 'Technological Institute of the Philippines – Quezon City',
    position: userProfile?.position ?? '',
    status: userProfile?.status ?? 'active',
  })

  const openEditModal = () => {
    setDraftProfile({
      fullName: userProfile?.fullName ?? '',
      email: userProfile?.email ?? '',
      phone: userProfile?.phone ?? '',
      institution: userProfile?.institution ?? 'Technological Institute of the Philippines – Quezon City',
      position: userProfile?.position ?? '',
      status: userProfile?.status ?? 'active',
    })
    setIsEditOpen(true)
  }

  const closeEditModal = () => setIsEditOpen(false)

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!currentUser) return
    setSaving(true)
    try {
      await updateUser(currentUser.uid, {
        fullName: draftProfile.fullName,
        phone: draftProfile.phone,
        institution: draftProfile.institution,
        position: draftProfile.position,
      })
      await refreshProfile()
      setIsEditOpen(false)
    } catch {
      // handle error silently for now
    } finally {
      setSaving(false)
    }
  }

  const roleLabel = userProfile?.role === 'super-admin'
    ? 'Super Admin'
    : userProfile?.role === 'admin'
    ? 'Admin'
    : 'Staff'

  const roleBadgeColor = userProfile?.role === 'super-admin'
    ? 'bg-amber-100 text-amber-700'
    : userProfile?.role === 'admin'
    ? 'bg-sky-100 text-sky-700'
    : 'bg-violet-100 text-violet-700'

  return (
    <>
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden rounded-[32px] border border-slate-200/80 bg-white/70 p-5 shadow-[0_30px_90px_-30px_rgba(15,23,42,0.24)] backdrop-blur-xl dark:border-slate-700/70 dark:bg-slate-900/70">
        <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <ProfileAvatar name={userProfile?.fullName ?? 'User'} role={roleLabel} image={userProfile?.avatar} />
            <div className="space-y-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100 sm:text-3xl">
                    {userProfile?.fullName ?? 'Loading...'}
                  </h1>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.24em] ${roleBadgeColor}`}>
                    {roleLabel}
                  </span>
                </div>
                <p className="mt-2 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-200">
                  <Mail size={15} /> {userProfile?.email ?? '—'}
                </p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">{userProfile?.phone || '—'}</p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">
                  {userProfile?.institution ?? 'Technological Institute of the Philippines – Quezon City'}
                </p>
                {userProfile?.department && (
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">
                    Dept: {userProfile.department} {userProfile.position ? `· ${userProfile.position}` : ''}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2 text-sm">
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-semibold text-emerald-700 capitalize">
                  {userProfile?.status ?? 'active'}
                </span>
                <span className="rounded-full border border-slate-200 bg-white/80 px-3 py-1 text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100">
                  ID: {userProfile?.employeeId || '—'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={openEditModal} className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white/80 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100">
              <PencilLine size={16} className="text-amber-500" /> Edit Profile
            </button>
            <button type="button" className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:-translate-y-0.5 hover:shadow-lg dark:text-slate-950">
              <Download size={16} /> Export Profile
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2 rounded-[24px] border border-amber-200/70 bg-gradient-to-r from-amber-50 to-yellow-50 px-4 py-3 text-sm text-slate-700 dark:border-amber-400/20 dark:from-amber-400/10 dark:to-slate-900/40 dark:text-slate-100">
          <ShieldCheck size={16} className="text-amber-600" /> Institutional oversight is fully aligned with the latest security and governance policies.
        </div>
      </motion.section>

      {/* Edit Modal */}
      {isEditOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm" onClick={closeEditModal}>
          <motion.div initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.2 }} className="w-full max-w-2xl overflow-hidden rounded-[32px] border border-slate-200/80 bg-white shadow-[0_30px_90px_-20px_rgba(15,23,42,0.35)] dark:border-slate-700/70 dark:bg-slate-900" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-start justify-between gap-4 border-b border-slate-200/70 p-6 dark:border-slate-700/70">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.24em] text-amber-600">Profile editor</p>
                <h2 className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-100">Edit profile details</h2>
              </div>
              <button type="button" onClick={closeEditModal} className="rounded-full border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={saveProfile} className="p-6">
              <div className="grid gap-4 md:grid-cols-2">
                <label className="space-y-2 text-sm font-medium text-slate-700 dark:text-slate-200 md:col-span-2">
                  <span>Full name</span>
                  <input value={draftProfile.fullName} onChange={(e) => setDraftProfile((c) => ({ ...c, fullName: e.target.value }))} className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-slate-900 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
                </label>
                <label className="space-y-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                  <span>Email (read-only)</span>
                  <input value={draftProfile.email} readOnly className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-500 outline-none cursor-not-allowed dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400" />
                </label>
                <label className="space-y-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                  <span>Phone number</span>
                  <input value={draftProfile.phone} onChange={(e) => setDraftProfile((c) => ({ ...c, phone: e.target.value }))} className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-slate-900 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" placeholder="+63 9XX XXX XXXX" />
                </label>
                <label className="space-y-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                  <span>Position / Title</span>
                  <input value={draftProfile.position} onChange={(e) => setDraftProfile((c) => ({ ...c, position: e.target.value }))} className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-slate-900 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
                </label>
                <label className="space-y-2 text-sm font-medium text-slate-700 dark:text-slate-200 md:col-span-2">
                  <span>Institution</span>
                  <input value={draftProfile.institution} onChange={(e) => setDraftProfile((c) => ({ ...c, institution: e.target.value }))} className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-slate-900 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
                </label>
              </div>

              <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-slate-200/70 pt-4 dark:border-slate-700/70">
                <button type="button" onClick={closeEditModal} className="rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">Cancel</button>
                <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-70">
                  {saving ? <><Loader2 size={16} className="animate-spin" /> Saving...</> : <><Save size={16} /> Save changes</>}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </>
  )
}
