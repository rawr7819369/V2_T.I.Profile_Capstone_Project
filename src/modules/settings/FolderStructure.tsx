import { motion } from 'framer-motion'
import { Archive, CopyPlus, FolderPlus, Grip, PencilLine, Star, Trash2, type LucideIcon } from 'lucide-react'
import SettingCard from '../../components/settings/SettingCard'

const folders = [
  { name: 'Admissions', color: 'from-amber-300 to-yellow-400', count: 128, favorite: true, default: true },
  { name: 'Registrar Records', color: 'from-slate-700 to-slate-900', count: 94, favorite: false, default: false },
  { name: 'Approvals', color: 'from-emerald-400 to-emerald-600', count: 61, favorite: true, default: false },
  { name: 'Archives', color: 'from-slate-400 to-slate-600', count: 37, favorite: false, default: false },
]

const actions: Array<{ label: string; icon: LucideIcon }> = [
  { label: 'Rename Folder', icon: PencilLine },
  { label: 'Move Folder', icon: CopyPlus },
  { label: 'Archive Folder', icon: Archive },
  { label: 'Delete Folder', icon: Trash2 },
]

export default function FolderStructure() {
  return (
    <div className="space-y-6">
      <SettingCard title="Folder Architecture" subtitle="Organize department folders for active and archival streams" badge="Interactive">
        <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-[24px] border border-slate-200 bg-slate-50/80 p-4">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-900">Folder tree</p>
              <button className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700">
                <FolderPlus className="h-4 w-4" /> Create Folder
              </button>
            </div>
            <div className="space-y-3">
              {folders.map(({ name, color, count, favorite, default: isDefault }) => (
                <motion.div key={name} whileHover={{ y: -2 }} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className={`h-10 w-10 rounded-2xl bg-gradient-to-br ${color}`} />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{name}</p>
                      <p className="text-sm text-slate-500">{count} documents</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {favorite ? <Star className="h-4 w-4 text-amber-500" /> : null}
                    {isDefault ? <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-amber-700">Default</span> : null}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-[24px] border border-dashed border-slate-300 bg-white/70 p-4 text-sm text-slate-600">
              <div className="mb-3 flex items-center gap-2 font-semibold text-slate-900">
                <Grip className="h-4 w-4" /> Drag-and-drop placeholder
              </div>
              <p>Use this space to reorder folders, move a folder to a new parent, or prepare a new structure for future onboarding.</p>
            </div>

            <div className="rounded-[24px] border border-slate-200 bg-slate-50/80 p-4">
              <p className="text-sm font-semibold text-slate-900">Folder actions</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {actions.map(({ label, icon: Icon }) => (
                  <button key={label} type="button" className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700">
                    <Icon className="h-4 w-4 text-amber-600" /> {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </SettingCard>
    </div>
  )
}
