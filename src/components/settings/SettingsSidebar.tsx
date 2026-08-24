import { motion } from 'framer-motion'
import { Sparkles, Search, ChevronRight, FolderKanban, ShieldCheck, LayoutGrid, Users, Archive, Share2, Settings2, Clock3 } from 'lucide-react'

type SectionKey =
  | 'overview'
  | 'profile'
  | 'branding'
  | 'storage'
  | 'folders'
  | 'retention'
  | 'sharing'
  | 'archive'
  | 'activity'
  | 'security'

type SettingsSidebarProps = {
  activeSection: SectionKey
  onSelect: (section: SectionKey) => void
}

const items = [
  { key: 'overview', label: 'Department Overview', icon: LayoutGrid },
  { key: 'profile', label: 'Department Profile', icon: Users },
  { key: 'branding', label: 'Branding', icon: Sparkles },
  { key: 'storage', label: 'Storage', icon: FolderKanban },
  { key: 'folders', label: 'Folder Structure', icon: FolderKanban },
  { key: 'retention', label: 'Retention Policies', icon: Archive },
  { key: 'sharing', label: 'Sharing Permissions', icon: Share2 },
  { key: 'archive', label: 'Archive Settings', icon: Archive },
  { key: 'activity', label: 'Activity Logs', icon: Clock3 },
  { key: 'security', label: 'Security', icon: ShieldCheck },
] as const

export default function SettingsSidebar({ activeSection, onSelect }: SettingsSidebarProps) {
  return (
    <aside className="sticky top-24 h-fit rounded-[32px] border border-slate-200/80 bg-white/80 p-4 shadow-[0_18px_60px_-24px_rgba(15,23,42,0.2)] backdrop-blur-xl lg:p-5">
      <div className="mb-5 flex items-center justify-between rounded-2xl border border-amber-200/80 bg-amber-50/80 px-3 py-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-700">Department Admin</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">T.I.Pro-File Settings</p>
        </div>
        <div className="rounded-2xl bg-slate-900 p-2 text-amber-300">
          <Settings2 className="h-4 w-4" />
        </div>
      </div>

      <label className="mb-4 flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500">
        <Search className="h-4 w-4" />
        <input
          aria-label="Search settings"
          className="w-full bg-transparent outline-none"
          placeholder="Search settings"
        />
      </label>

      <nav className="space-y-1" aria-label="Settings sections">
        {items.map(({ key, label, icon: Icon }) => {
          const isActive = key === activeSection
          return (
            <motion.button
              whileHover={{ x: 4, scale: 1.01 }}
              key={key}
              type="button"
              onClick={() => onSelect(key)}
              className={`flex w-full items-center justify-between rounded-2xl px-3 py-2.5 text-left text-sm transition ${
                isActive
                  ? 'bg-slate-900 text-white shadow-lg shadow-slate-900/10'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4" />
                {label}
              </span>
              <ChevronRight className="h-4 w-4 opacity-70" />
            </motion.button>
          )
        })}
      </nav>
    </aside>
  )
}
