import { useState } from 'react'
import { Building2, Mail, Phone, Globe, Sparkles, Eye, BadgeCheck } from 'lucide-react'
import SettingsCard from '../../components/organization/SettingsCard'
import FormSection from '../../components/organization/FormSection'
import ImageUploader from '../../components/organization/ImageUploader'
import LogoUploader from '../../components/organization/LogoUploader'
import type { InstitutionProfileData } from '../../pages/super-admin/Organization'

interface InstitutionProfileProps {
  data: InstitutionProfileData
  onChange: (changes: Partial<InstitutionProfileData>) => void
  isDark?: boolean
}

export default function InstitutionProfile({ data, onChange, isDark = false }: InstitutionProfileProps) {
  const [logoPreview, setLogoPreview] = useState<string | undefined>(data.logoUrl)
  const [bannerPreview, setBannerPreview] = useState<string | undefined>(data.bannerUrl)
  const [faviconPreview, setFaviconPreview] = useState<string | undefined>(data.faviconUrl)

  const handleImageSelection = (file: File, field: 'logoUrl' | 'bannerUrl' | 'faviconUrl') => {
    const previewUrl = URL.createObjectURL(file)
    if (field === 'logoUrl') setLogoPreview(previewUrl)
    if (field === 'bannerUrl') setBannerPreview(previewUrl)
    if (field === 'faviconUrl') setFaviconPreview(previewUrl)
    onChange({ [field]: previewUrl })
  }

  return (
    <SettingsCard title="Institution profile" subtitle="Shape the public identity and governance details of your organization." icon={Building2} isDark={isDark}>
      <div className="space-y-6">
        <FormSection title="Core institution details" subtitle="Manage the official identity of the institution." isDark={isDark}>
          <div className="md:col-span-2">
            <label className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Institution name</label>
            <input value={data.name} onChange={(event) => onChange({ name: event.target.value })} className={`mt-2 w-full rounded-2xl border px-3 py-3 text-sm outline-none transition focus:border-amber-400 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`} />
          </div>
          <div>
            <label className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Institution acronym</label>
            <input value={data.acronym} onChange={(event) => onChange({ acronym: event.target.value })} className={`mt-2 w-full rounded-2xl border px-3 py-3 text-sm outline-none transition focus:border-amber-400 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`} />
          </div>
          <div>
            <label className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Campus</label>
            <input value={data.campus} onChange={(event) => onChange({ campus: event.target.value })} className={`mt-2 w-full rounded-2xl border px-3 py-3 text-sm outline-none transition focus:border-amber-400 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`} />
          </div>
          <div className="md:col-span-2">
            <label className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Address</label>
            <textarea value={data.address} onChange={(event) => onChange({ address: event.target.value })} rows={3} className={`mt-2 w-full rounded-2xl border px-3 py-3 text-sm outline-none transition focus:border-amber-400 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`} />
          </div>
          <div>
            <label className={`flex items-center gap-2 text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}><Mail size={15} /> Email</label>
            <input value={data.email} onChange={(event) => onChange({ email: event.target.value })} className={`mt-2 w-full rounded-2xl border px-3 py-3 text-sm outline-none transition focus:border-amber-400 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`} />
          </div>
          <div>
            <label className={`flex items-center gap-2 text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}><Phone size={15} /> Contact number</label>
            <input value={data.contactNumber} onChange={(event) => onChange({ contactNumber: event.target.value })} className={`mt-2 w-full rounded-2xl border px-3 py-3 text-sm outline-none transition focus:border-amber-400 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`} />
          </div>
          <div>
            <label className={`flex items-center gap-2 text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}><Globe size={15} /> Website</label>
            <input value={data.website} onChange={(event) => onChange({ website: event.target.value })} className={`mt-2 w-full rounded-2xl border px-3 py-3 text-sm outline-none transition focus:border-amber-400 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`} />
          </div>
        </FormSection>

        <FormSection title="Mission and vision" subtitle="Define the institution’s narrative and purpose." isDark={isDark}>
          <div className="md:col-span-2">
            <label className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Vision</label>
            <textarea value={data.vision} onChange={(event) => onChange({ vision: event.target.value })} rows={3} className={`mt-2 w-full rounded-2xl border px-3 py-3 text-sm outline-none transition focus:border-amber-400 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`} />
          </div>
          <div className="md:col-span-2">
            <label className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Mission</label>
            <textarea value={data.mission} onChange={(event) => onChange({ mission: event.target.value })} rows={3} className={`mt-2 w-full rounded-2xl border px-3 py-3 text-sm outline-none transition focus:border-amber-400 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`} />
          </div>
          <div className="md:col-span-2">
            <label className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Description</label>
            <textarea value={data.description} onChange={(event) => onChange({ description: event.target.value })} rows={4} className={`mt-2 w-full rounded-2xl border px-3 py-3 text-sm outline-none transition focus:border-amber-400 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`} />
          </div>
        </FormSection>

        <FormSection title="Visual identity assets" subtitle="Upload institutional assets that will appear across the platform." isDark={isDark}>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-600"><BadgeCheck size={15} /> Institution logo</div>
              <LogoUploader label="Upload institution logo" previewUrl={logoPreview} isDark={isDark} onUpload={(file) => handleImageSelection(file, 'logoUrl')} />
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-600"><Sparkles size={15} /> Banner image</div>
              <ImageUploader label="Upload banner image" description="Hero image for the institution overview" previewUrl={bannerPreview} isDark={isDark} onUpload={(file) => handleImageSelection(file, 'bannerUrl')} />
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-600"><Eye size={15} /> Favicon</div>
              <LogoUploader label="Upload favicon" previewUrl={faviconPreview} isDark={isDark} onUpload={(file) => handleImageSelection(file, 'faviconUrl')} />
            </div>
          </div>
        </FormSection>
      </div>
    </SettingsCard>
  )
}
