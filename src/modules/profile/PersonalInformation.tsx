import { useState } from 'react'
import { Save, XCircle } from 'lucide-react'
import ProfileCard from '../../components/profile/ProfileCard'
import EditableField from '../../components/profile/EditableField'

const initialValues = {
  firstName: 'Maria',
  middleName: 'L.',
  lastName: 'Santos',
  email: 'maria.santos@tip.edu.ph',
  contactNumber: '+63 917 123 4567',
  position: 'Super Administrator'
}

export default function PersonalInformation() {
  const [values, setValues] = useState(initialValues)

  return (
    <ProfileCard title="Personal information" subtitle="Keep the leadership profile current and accurate" accent="amber">
      <div className="grid gap-4 md:grid-cols-2">
        <EditableField label="First name" value={values.firstName} onChange={(value) => setValues((current) => ({ ...current, firstName: value }))} />
        <EditableField label="Middle name" value={values.middleName} onChange={(value) => setValues((current) => ({ ...current, middleName: value }))} />
        <EditableField label="Last name" value={values.lastName} onChange={(value) => setValues((current) => ({ ...current, lastName: value }))} />
        <EditableField label="Position" value={values.position} onChange={(value) => setValues((current) => ({ ...current, position: value }))} />
        <EditableField label="Email" value={values.email} onChange={(value) => setValues((current) => ({ ...current, email: value }))} type="email" />
        <EditableField label="Contact number" value={values.contactNumber} onChange={(value) => setValues((current) => ({ ...current, contactNumber: value }))} type="tel" />
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:-translate-y-0.5 dark:text-slate-950">
          <Save size={16} /> Save changes
        </button>
        <button type="button" className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white/80 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:-translate-y-0.5 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100">
          <XCircle size={16} /> Cancel
        </button>
      </div>
    </ProfileCard>
  )
}
