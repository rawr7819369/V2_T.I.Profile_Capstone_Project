import { motion } from 'framer-motion'
import { BookOpen, FileText, FolderKanban, Layers3, ShieldCheck } from 'lucide-react'
import SettingCard from '../../components/settings/SettingCard'

const categories = [
  { name: 'Memorandum', description: 'Internal directives and formal notices', retention: '5 years', color: 'bg-amber-100 text-amber-800', route: 'Department Review', ocr: true, icon: FileText },
  { name: 'Circular', description: 'Institutional operational updates', retention: '7 years', color: 'bg-slate-100 text-slate-700', route: 'Admin Approval', ocr: true, icon: BookOpen },
  { name: 'Forms', description: 'Submission and request forms', retention: '3 years', color: 'bg-emerald-100 text-emerald-700', route: 'OCR Review', ocr: true, icon: FolderKanban },
  { name: 'Policies', description: 'Governance and compliance documents', retention: 'Permanent', color: 'bg-violet-100 text-violet-700', route: 'Final Approval', ocr: false, icon: ShieldCheck },
]

export default function DocumentCategories() {
  return (
    <div className="space-y-6">
      <SettingCard title="Managed Categories" subtitle="Configure department-specific document categories" badge="Catalog">
        <div className="grid gap-4 lg:grid-cols-2">
          {categories.map(({ name, description, retention, color, route, ocr, icon: Icon }) => (
            <motion.div key={name} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-[24px] border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/70">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-2xl bg-white p-2 text-amber-600 shadow-sm dark:bg-slate-700/80 dark:text-amber-400"><Icon className="h-5 w-5" /></div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{name}</p>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>
                  </div>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${color} dark:bg-slate-700/80 dark:text-slate-100`}>{ocr ? 'OCR On' : 'OCR Off'}</span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 text-sm">
                <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-slate-700 dark:border-slate-600 dark:bg-slate-700/80 dark:text-slate-200">Retention: {retention}</span>
                <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-slate-700 dark:border-slate-600 dark:bg-slate-700/80 dark:text-slate-200">Route: {route}</span>
              </div>
            </motion.div>
          ))}
        </div>
      </SettingCard>

      <SettingCard title="Category Controls" subtitle="Organize intake rules for future automation" badge="Ready">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            ['Default approval route', 'Department Review'],
            ['OCR enabled by default', 'Enabled for most active categories'],
            ['Retention period template', '3–7 years depending on classification'],
          ].map(([label, detail]) => (
            <div key={label} className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/70">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <Layers3 className="h-4 w-4 text-amber-600 dark:text-amber-400" /> {label}
              </div>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{detail}</p>
            </div>
          ))}
        </div>
      </SettingCard>
    </div>
  )
}
