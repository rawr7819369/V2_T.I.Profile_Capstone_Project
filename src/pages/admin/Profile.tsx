import { motion } from 'framer-motion'
import { useState, useEffect } from 'react'
import AdminLayout from '../../layouts/AdminLayout.tsx'
import CollapsibleSection from '../../components/admin/CollapsibleSection.tsx'
import ChangePasswordCard from '../../components/admin/ChangePasswordCard.tsx'
import NotificationPreferences from '../../components/admin/NotificationPreferences.tsx'
import LoginHistory from '../../components/admin/LoginHistory.tsx'
import { useAuth } from '../../hooks/useAuth'
import { updateUser } from '../../firebase/firestore'
import { collection, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore'
import { db } from '../../firebase/config'
import { Camera, Loader2, Save, User } from 'lucide-react'

const GENDERS = ['Male', 'Female', 'Prefer not to say', 'Other']

export default function AdminProfile() {
  const { userProfile, currentUser, refreshProfile } = useAuth()
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [loginHistory, setLoginHistory] = useState<Array<{ date: string; time: string; device: string; browser: string; ip: string; status: 'Success' | 'Failed' }>>([])

  const [form, setForm] = useState({
    firstName: userProfile?.fullName?.split(' ')[0] ?? '',
    lastName: userProfile?.fullName?.split(' ').slice(1).join(' ') ?? '',
    phone: userProfile?.phone ?? '',
    gender: userProfile?.gender ?? '',
    birthdate: userProfile?.birthdate ?? '',
    position: userProfile?.position ?? '',
    officeLocation: userProfile?.officeLocation ?? '',
  })

  useEffect(() => {
    if (!currentUser) return

    const q = query(
      collection(db, 'login_history'),
      where('userId', '==', currentUser.uid),
      orderBy('timestamp', 'desc'),
      limit(10)
    )

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const history = snapshot.docs.map(doc => {
        const data = doc.data()
        const timestamp = data.timestamp?.toDate() || new Date()
        return {
          date: timestamp.toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' }),
          time: timestamp.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
          device: data.device || 'Browser',
          browser: data.browser || 'Chrome',
          ip: data.ip || '—',
          status: data.status || 'Success' as const,
        }
      })
      setLoginHistory(history)
    }, (error) => {
      console.error('Error loading login history:', error)
      // Set empty array on error to prevent UI issues
      setLoginHistory([])
    })

    return () => unsubscribe()
  }, [currentUser])

  const handleChange = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setSaved(false)
  }

  const handleSave = async () => {
    if (!currentUser) return
    setSaving(true)
    try {
      await updateUser(currentUser.uid, {
        fullName: `${form.firstName} ${form.lastName}`.trim(),
        phone: form.phone,
        gender: form.gender,
        birthdate: form.birthdate,
        position: form.position,
        officeLocation: form.officeLocation,
      })
      await refreshProfile()
      setSaved(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">

        {/* Profile Header Card */}
        <section className="overflow-hidden rounded-[32px] border border-slate-200/80 bg-white/70 p-5 shadow-[0_30px_90px_-30px_rgba(15,23,42,0.2)] backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            {/* Avatar */}
            <div className="group relative h-24 w-24 shrink-0">
              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-[22px] bg-gradient-to-br from-amber-400 to-yellow-500 text-3xl font-bold text-slate-900 shadow-lg">
                {userProfile?.avatar
                  ? <img src={userProfile.avatar} alt="avatar" className="h-full w-full object-cover" />
                  : <User className="h-10 w-10" />
                }
              </div>
              <button type="button" className="absolute inset-0 flex items-center justify-center rounded-[22px] bg-slate-900/50 opacity-0 transition group-hover:opacity-100">
                <Camera className="h-6 w-6 text-white" />
              </button>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">{userProfile?.fullName ?? 'Admin User'}</h1>
                <span className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-sky-700">Admin</span>
              </div>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{userProfile?.email}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">{userProfile?.department} {userProfile?.position ? `· ${userProfile.position}` : ''}</p>
              <span className="mt-2 inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold capitalize text-emerald-700">{userProfile?.status ?? 'active'}</span>
            </div>
          </div>
        </section>

        {/* Edit Form */}
        <div className="grid gap-6 xl:grid-cols-2">
          {/* Personal Information */}
          <section className="rounded-[28px] border border-slate-200/80 bg-white/70 p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900/70">
            <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-100">Personal Information</h2>
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">First Name</label>
                  <input value={form.firstName} onChange={(e) => handleChange('firstName', e.target.value)} className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Last Name</label>
                  <input value={form.lastName} onChange={(e) => handleChange('lastName', e.target.value)} className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Email (read-only)</label>
                <input value={userProfile?.email ?? ''} readOnly className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-500 cursor-not-allowed dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Gender</label>
                <select value={form.gender} onChange={(e) => handleChange('gender', e.target.value)} className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
                  <option value="">Select gender</option>
                  {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Birthdate</label>
                <input type="date" value={form.birthdate} onChange={(e) => handleChange('birthdate', e.target.value)} className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
              </div>
            </div>
          </section>

          {/* Contact & Work Information */}
          <section className="rounded-[28px] border border-slate-200/80 bg-white/70 p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900/70">
            <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-100">Contact & Work Information</h2>
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Phone Number</label>
                <input value={form.phone} onChange={(e) => handleChange('phone', e.target.value)} placeholder="+63 9XX XXX XXXX" className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Position / Title</label>
                <input value={form.position} onChange={(e) => handleChange('position', e.target.value)} className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Office Location</label>
                <input value={form.officeLocation} onChange={(e) => handleChange('officeLocation', e.target.value)} className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" placeholder="e.g. Bldg A – Room 204" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Department</label>
                <input value={userProfile?.department ?? ''} readOnly className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-500 cursor-not-allowed dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Employee ID</label>
                <input value={userProfile?.employeeId ?? ''} readOnly className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-500 cursor-not-allowed dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400" />
              </div>
            </div>
          </section>
        </div>

        {/* Collapsible sections */}
        <div className="grid gap-6 xl:grid-cols-[1.4fr_0.6fr]">
          <div className="space-y-6">
            <CollapsibleSection title="Login History" subtitle="Recent sign-in activity" defaultOpen={false}>
              <LoginHistory entries={loginHistory} />
            </CollapsibleSection>
          </div>
          <div className="space-y-6">
            <CollapsibleSection title="Notification Preferences" subtitle="Manage your alerts" defaultOpen={false}>
              <NotificationPreferences />
            </CollapsibleSection>
            <CollapsibleSection title="Change Password" subtitle="Update your credentials" defaultOpen={false}>
              <ChangePasswordCard />
            </CollapsibleSection>
          </div>
        </div>

        {/* Save bar */}
        <div className="sticky bottom-4 z-30 flex items-center justify-between gap-4 rounded-[24px] border border-slate-200/80 bg-white/90 px-5 py-4 shadow-[0_20px_60px_-10px_rgba(15,23,42,0.2)] backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/90">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {saved ? '✅ Profile saved successfully!' : 'You have unsaved changes.'}
          </p>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 px-5 py-2.5 text-sm font-semibold text-slate-900 transition hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-70"
          >
            {saving ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving...</> : <><Save className="h-4 w-4" /> Save Changes</>}
          </button>
        </div>
      </motion.div>
    </AdminLayout>
  )
}
