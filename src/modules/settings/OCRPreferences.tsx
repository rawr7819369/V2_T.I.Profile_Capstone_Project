import { motion } from 'framer-motion'
import { ScanSearch, TextSearch, Wand2 } from 'lucide-react'
import SettingCard from '../../components/settings/SettingCard'
import ToggleCard from '../../components/settings/ToggleCard'

export default function OCRPreferences() {
  return (
    <div className="space-y-6">
      <SettingCard title="OCR Configuration" subtitle="Tune recognition behavior for uploaded documents" badge="OCR">
        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="space-y-4">
            {[
              ['OCR Language', 'English + Filipino'],
              ['Recognition Mode', 'High Accuracy'],
              ['Confidence Threshold', '92%'],
              ['Default Output', 'Searchable PDF'],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3">
                <p className="text-sm font-semibold text-slate-900">{label}</p>
                <p className="text-sm text-slate-600">{value}</p>
              </div>
            ))}
          </div>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-[24px] border border-slate-200 bg-white/80 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <ScanSearch className="h-4 w-4 text-amber-600" /> OCR quality indicator
            </div>
            <div className="mt-4 rounded-[22px] border border-amber-200 bg-amber-50/80 p-4 text-sm text-amber-900">
              Confidence is currently calibrated at 92% for this department. The module will support future OCR engine hooks without altering the UI.
            </div>
          </motion.div>
        </div>
      </SettingCard>

      <SettingCard title="Processing Controls" subtitle="Fine-tune OCR handling for incoming files" badge="Smart">
        <div className="space-y-3">
          <ToggleCard title="Auto OCR after upload" description="Process documents immediately after they land in the workspace" enabled />
          <ToggleCard title="Image enhancement" description="Boost contrast and sharpen low-quality scans" enabled />
          <ToggleCard title="Deskew" description="Correct scanning skew automatically" enabled />
          <ToggleCard title="Noise reduction" description="Remove visual artifacts from scans" enabled />
          <ToggleCard title="Auto rotate" description="Align rotated pages to the correct orientation" enabled />
        </div>
      </SettingCard>

      <SettingCard title="Supported Outputs" subtitle="Choose output formats for OCR extraction" badge="Formats">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            ['Searchable PDF', 'Preferred for archives'],
            ['DOCX', 'For editable document review'],
            ['TXT / JSON', 'For downstream automation'],
          ].map(([label, detail]) => (
            <div key={label} className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                {label.includes('PDF') ? <TextSearch className="h-4 w-4 text-amber-600" /> : <Wand2 className="h-4 w-4 text-amber-600" />}
                {label}
              </div>
              <p className="mt-2 text-sm text-slate-500">{detail}</p>
            </div>
          ))}
        </div>
      </SettingCard>
    </div>
  )
}
