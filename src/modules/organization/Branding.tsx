import { PaintBucket, LayoutTemplate, Type, Sparkles, MonitorSmartphone } from 'lucide-react'
import SettingsCard from '../../components/organization/SettingsCard'
import SectionCard from '../../components/organization/SectionCard'
import ColorPicker from '../../components/organization/ColorPicker'
import ImageUploader from '../../components/organization/ImageUploader'
import LogoUploader from '../../components/organization/LogoUploader'
import type { BrandingData } from '../../pages/super-admin/Organization'

interface BrandingProps {
  data: BrandingData
  onChange: (changes: Partial<BrandingData>) => void
  isDark?: boolean
}

export default function Branding({ data, onChange, isDark = false }: BrandingProps) {
  return (
    <SettingsCard title="Branding" subtitle="Tune the institution’s visual framework and platform experience." icon={PaintBucket} isDark={isDark}>
      <div className="space-y-6">
        <SectionCard title="Theme palette" subtitle="Customize the institution’s interface tones and emphasis." isDark={isDark}>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <ColorPicker label="Primary color" value={data.primaryColor} onChange={(value) => onChange({ primaryColor: value })} isDark={isDark} />
            <ColorPicker label="Secondary color" value={data.secondaryColor} onChange={(value) => onChange({ secondaryColor: value })} isDark={isDark} />
            <ColorPicker label="Accent color" value={data.accentColor} onChange={(value) => onChange({ accentColor: value })} isDark={isDark} />
          </div>
        </SectionCard>

        <SectionCard title="Interface options" subtitle="Set layout preferences and visual density." isDark={isDark}>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div>
              <label className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Sidebar style</label>
              <select value={data.sidebarStyle} onChange={(event) => onChange({ sidebarStyle: event.target.value as BrandingData['sidebarStyle'] })} className={`mt-2 w-full rounded-2xl border px-3 py-3 text-sm outline-none transition focus:border-amber-400 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`}>
                <option>Compact</option>
                <option>Expanded</option>
                <option>Glassy</option>
              </select>
            </div>
            <div>
              <label className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Theme</label>
              <select value={data.theme} onChange={(event) => onChange({ theme: event.target.value as BrandingData['theme'] })} className={`mt-2 w-full rounded-2xl border px-3 py-3 text-sm outline-none transition focus:border-amber-400 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`}>
                <option>Light Theme</option>
                <option>Dark Theme</option>
              </select>
            </div>
            <div>
              <label className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Rounded corners</label>
              <select value={data.roundedCorners} onChange={(event) => onChange({ roundedCorners: event.target.value as BrandingData['roundedCorners'] })} className={`mt-2 w-full rounded-2xl border px-3 py-3 text-sm outline-none transition focus:border-amber-400 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`}>
                <option>Soft</option>
                <option>Rounded</option>
                <option>Sharp</option>
              </select>
            </div>
            <div>
              <label className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Typography</label>
              <select value={data.typography} onChange={(event) => onChange({ typography: event.target.value as BrandingData['typography'] })} className={`mt-2 w-full rounded-2xl border px-3 py-3 text-sm outline-none transition focus:border-amber-400 ${isDark ? 'border-slate-700 bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-900'}`}>
                <option>Inter</option>
                <option>Geist</option>
                <option>Inter + Geist</option>
              </select>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Preview branding" subtitle="See how selected design tokens will shape the experience." isDark={isDark}>
          <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="rounded-[24px] border border-slate-200/80 bg-gradient-to-br p-5" style={{ background: `linear-gradient(135deg, ${data.primaryColor}22 0%, ${data.secondaryColor}15 100%)` }}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-600">Institution preview</p>
                  <p className="mt-1 text-xl font-semibold text-slate-900">T.I.Pro-File</p>
                </div>
                <div className="rounded-full px-3 py-1 text-xs font-semibold text-slate-700" style={{ backgroundColor: `${data.accentColor}22` }}>{data.sidebarStyle}</div>
              </div>
              <div className="mt-4 flex gap-3">
                <div className="h-24 flex-1 rounded-[20px] border border-white/60 bg-white/70 p-3">
                  <div className="flex items-center gap-2">
                    <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: data.primaryColor }} />
                    <div className="h-2.5 w-20 rounded-full bg-slate-200" />
                  </div>
                  <div className="mt-3 h-2.5 w-16 rounded-full bg-slate-200" />
                  <div className="mt-2 h-2.5 w-24 rounded-full bg-slate-200" />
                </div>
                <div className="h-24 w-24 rounded-[20px] border border-white/60" style={{ backgroundColor: data.secondaryColor }} />
              </div>
            </div>
            <div className="space-y-4">
              <div className="rounded-[24px] border border-slate-200/80 bg-white/70 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900"><LayoutTemplate size={15} /> Layout preview</div>
                <p className="mt-2 text-sm text-slate-600">{data.roundedCorners} corners and {data.theme.toLowerCase()} emphasis will be applied across the organization suite.</p>
              </div>
              <div className="rounded-[24px] border border-slate-200/80 bg-white/70 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900"><Type size={15} /> Typography preview</div>
                <p className="mt-2 text-sm text-slate-600">{data.typography} offers a modern enterprise tone ideal for document governance workflows.</p>
              </div>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Visual assets" subtitle="Upload branding images for login, landing, and institutional identity." isDark={isDark}>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-600"><Sparkles size={15} /> Logo</div>
              <LogoUploader label="Upload platform logo" previewUrl={data.logoUrl} isDark={isDark} onUpload={(file) => onChange({ logoUrl: URL.createObjectURL(file) })} />
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-600"><MonitorSmartphone size={15} /> Login background</div>
              <ImageUploader label="Upload login background" description="Imagery for the authentication experience" previewUrl={data.loginBackgroundUrl} isDark={isDark} onUpload={(file) => onChange({ loginBackgroundUrl: URL.createObjectURL(file) })} />
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-600"><Sparkles size={15} /> Landing banner</div>
              <ImageUploader label="Upload landing banner" description="Institution banner for the public landing experience" previewUrl={data.landingBannerUrl} isDark={isDark} onUpload={(file) => onChange({ landingBannerUrl: URL.createObjectURL(file) })} />
            </div>
          </div>
        </SectionCard>
      </div>
    </SettingsCard>
  )
}
