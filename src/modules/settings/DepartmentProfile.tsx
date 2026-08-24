import { motion } from 'framer-motion'
import { Camera, Globe2, Mail, MapPin, Phone, Sparkles, UploadCloud } from 'lucide-react'
import SettingCard from '../../components/settings/SettingCard'
import ProfileCard from '../../components/settings/ProfileCard'

const fieldClassName = 'rounded-2xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-amber-400 focus:bg-white'

export default function DepartmentProfile() {
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <ProfileCard
          name="Registrar Office"
          code="TIP-QC-REG"
          head="Dr. Maria Santos"
          location="Main Administration Building, Room 204"
          contact="+63 2 8370 1234"
          email="registrar@tip.edu.ph"
        />

        <SettingCard title="Profile Essentials" subtitle="Update public department information" badge="Editable">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1 text-sm text-slate-600">
              <span>Department Name</span>
              <input className={fieldClassName} defaultValue="Registrar Office" />
            </label>
            <label className="space-y-1 text-sm text-slate-600">
              <span>Department Code</span>
              <input className={fieldClassName} defaultValue="TIP-QC-REG" />
            </label>
            <label className="space-y-1 text-sm text-slate-600 md:col-span-2">
              <span>Description</span>
              <textarea className={`${fieldClassName} min-h-24`} defaultValue="Manages academic records, admissions, and institutional document approvals." />
            </label>
            <label className="space-y-1 text-sm text-slate-600">
              <span>Office Location</span>
              <input className={fieldClassName} defaultValue="Main Administration Building" />
            </label>
            <label className="space-y-1 text-sm text-slate-600">
              <span>Contact Number</span>
              <input className={fieldClassName} defaultValue="+63 2 8370 1234" />
            </label>
            <label className="space-y-1 text-sm text-slate-600">
              <span>Email Address</span>
              <input className={fieldClassName} defaultValue="registrar@tip.edu.ph" />
            </label>
            <label className="space-y-1 text-sm text-slate-600">
              <span>Department Head</span>
              <input className={fieldClassName} defaultValue="Dr. Maria Santos" />
            </label>
            <label className="space-y-1 text-sm text-slate-600">
              <span>Office Hours</span>
              <input className={fieldClassName} defaultValue="8:00 AM – 5:00 PM" />
            </label>
            <label className="space-y-1 text-sm text-slate-600">
              <span>Department Website</span>
              <input className={fieldClassName} defaultValue="https://tip.edu.ph/registrar" />
            </label>
            <label className="space-y-1 text-sm text-slate-600 md:col-span-2">
              <span>Mission Statement</span>
              <textarea className={`${fieldClassName} min-h-24`} defaultValue="Provide secure, timely, and transparent document lifecycle stewardship for the institution." />
            </label>
          </div>
        </SettingCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <SettingCard title="Branding Assets" subtitle="Upload visual assets for department identity" badge="Ready">
          <div className="space-y-3">
            {[
              { label: 'Department Logo', icon: <UploadCloud className="h-4 w-4" />, hint: 'PNG, JPG, SVG Up to 2MB' },
              { label: 'Department Banner', icon: <Camera className="h-4 w-4" />, hint: 'Hero image for department profile' },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-white p-2 text-amber-600 shadow-sm">{item.icon}</div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{item.label}</p>
                    <p className="text-sm text-slate-500">{item.hint}</p>
                  </div>
                </div>
                <button type="button" className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700">Upload</button>
              </div>
            ))}
          </div>
        </SettingCard>

        <SettingCard title="Live Preview" subtitle="Department card preview for internal users" badge="Preview">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-[24px] border border-slate-200 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-5 text-white">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-white/15 p-3"><Sparkles className="h-5 w-5 text-amber-300" /></div>
              <div>
                <p className="text-sm text-slate-300">Department profile</p>
                <p className="text-lg font-semibold">Registrar Office</p>
              </div>
            </div>
            <div className="mt-5 grid gap-3 text-sm text-slate-300 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/10 p-3">
                <div className="flex items-center gap-2"><Mail className="h-4 w-4 text-amber-300" /> registrar@tip.edu.ph</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-3">
                <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-amber-300" /> +63 2 8370 1234</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-3 sm:col-span-2">
                <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-amber-300" /> Main Administration Building</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-3 sm:col-span-2">
                <div className="flex items-center gap-2"><Globe2 className="h-4 w-4 text-amber-300" /> https://tip.edu.ph/registrar</div>
              </div>
            </div>
          </motion.div>
        </SettingCard>
      </div>
    </div>
  )
}
