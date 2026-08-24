import { BrainCircuit, Tag, Wand2 } from 'lucide-react'
import SettingCard from '../../components/settings/SettingCard'
import ToggleCard from '../../components/settings/ToggleCard'

const cards = [
  ['AI Summary', 'Generate concise summaries for department documents', 'Future Feature'],
  ['Keyword Extraction', 'Pull important keywords for search and discovery', 'Future Feature'],
  ['Smart Tags', 'Suggest tags based on document context', 'Future Feature'],
  ['AI Classification', 'Route documents into departments automatically', 'Future Feature'],
  ['Duplicate Detection', 'Identify repeated submissions and near-duplicates', 'Future Feature'],
  ['Entity Recognition', 'Extract people, offices, and dates', 'Future Feature'],
  ['AI Suggestions', 'Offer next-step recommendations during review', 'Future Feature'],
  ['Auto Categorization', 'Send new uploads into the right category', 'Future Feature'],
]

export default function AIPreferences() {
  return (
    <div className="space-y-6">
      <SettingCard title="AI Assistive Features" subtitle="UI-only placeholders for future AI integration" badge="Planned">
        <div className="grid gap-4 md:grid-cols-2">
          {cards.map(([title, description]) => (
            <div key={title} className="rounded-[24px] border border-slate-200 bg-slate-50/80 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <BrainCircuit className="h-4 w-4 text-amber-600" /> {title}
                </div>
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-amber-700">Future Feature</span>
              </div>
              <p className="mt-3 text-sm text-slate-500">{description}</p>
              <div className="mt-4">
                <ToggleCard title="Enabled" description="UI placeholder for future integration" enabled={false} />
              </div>
            </div>
          ))}
        </div>
      </SettingCard>

      <SettingCard title="Upcoming AI Capabilities" subtitle="Prepared for future backend services" badge="Preview">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            ['Contextual summaries', 'Preview soon for approval workflows'],
            ['Smart tags', 'Structured metadata generation'],
            ['Duplicate analysis', 'Protect repeated submissions'],
          ].map(([label, detail]) => (
            <div key={label} className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                {label === 'Smart tags' ? <Tag className="h-4 w-4 text-amber-600" /> : <Wand2 className="h-4 w-4 text-amber-600" />}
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
