import { motion } from 'framer-motion'
import { Palette, Sparkles, UploadCloud } from 'lucide-react'
import SettingCard from '../../components/settings/SettingCard'

const swatches = ['#FACC15', '#111827', '#6B7280', '#F59E0B']

export default function Branding() {
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <SettingCard title="Branding Configuration" subtitle="Set the identity layer for your department" badge="Visual">
          <div className="space-y-4">
            {[
              ['Department Logo', 'Upload a primary logo for department files and cards'],
              ['Banner', 'Set a department banner for the profile experience'],
              ['Accent Color', 'Choose a branded highlight for cards and badges'],
              ['Department Icon', 'Use a compact icon for navigation and labels'],
              ['Watermark', 'Apply subtle watermarking to documents exported from the workspace'],
              ['Default Cover Image', 'Select a cover image for departmental folders'],
            ].map(([label, detail]) => (
              <div key={label} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{label}</p>
                  <p className="mt-1 text-sm text-slate-500">{detail}</p>
                </div>
                <button type="button" className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700">Configure</button>
              </div>
            ))}
          </div>
        </SettingCard>

        <SettingCard title="Live Preview" subtitle="Preview the department environment" badge="Preview">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-[28px] border border-slate-200 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-5 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-300">Department brand</p>
                <p className="text-xl font-semibold">Registrar Office</p>
              </div>
              <div className="rounded-2xl bg-white/15 p-3">
                <Palette className="h-6 w-6 text-amber-300" />
              </div>
            </div>
            <div className="mt-5 rounded-[24px] border border-white/10 bg-white/10 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-300 text-slate-900">
                  <Sparkles className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Official cover</p>
                  <p className="text-sm text-slate-300">Institutional document stream</p>
                </div>
              </div>
              <div className="mt-4 flex gap-2">
                {swatches.map((swatch) => (
                  <span key={swatch} className="h-7 w-7 rounded-full border border-white/30" style={{ backgroundColor: swatch }} />
                ))}
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-sm text-slate-300">
              <span>Watermark status</span>
              <span className="font-semibold text-amber-300">Enabled</span>
            </div>
          </motion.div>
        </SettingCard>
      </div>

      <SettingCard title="Asset Upload Center" subtitle="Manage branding assets in one place" badge="Upload Ready">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            ['Logo', 'PNG / SVG', 'Ready'],
            ['Banner', 'JPG / PNG', 'Ready'],
            ['Watermark', 'PNG', 'Pending review'],
          ].map(([label, format, status]) => (
            <div key={label} className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-900">{label}</p>
                <div className="rounded-full bg-white p-2 text-amber-600 shadow-sm"><UploadCloud className="h-4 w-4" /></div>
              </div>
              <p className="mt-3 text-sm text-slate-500">Format: {format}</p>
              <p className="mt-2 text-sm font-semibold text-slate-700">Status: {status}</p>
            </div>
          ))}
        </div>
      </SettingCard>
    </div>
  )
}
