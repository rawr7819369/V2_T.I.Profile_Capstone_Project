import { useEffect, useMemo, useState, type ReactElement } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { FolderPlus, Keyboard, Layers3, PlusCircle, RotateCcw, Save, Search, Sparkles } from 'lucide-react'
import AdminLayout from '../../layouts/AdminLayout.tsx'
import SettingsSidebar from '../../components/settings/SettingsSidebar.tsx'
import SettingsHeader from '../../components/settings/SettingsHeader.tsx'

import DepartmentOverview from '../../modules/settings/DepartmentOverview.tsx'
import DepartmentProfile from '../../modules/settings/DepartmentProfile.tsx'
import Branding from '../../modules/settings/Branding.tsx'
import StorageManagement from '../../modules/settings/StorageManagement.tsx'
import FolderStructure from '../../modules/settings/FolderStructure.tsx'
import RetentionPolicies from '../../modules/settings/RetentionPolicies.tsx'
import SharingPermissions from '../../modules/settings/SharingPermissions.tsx'
import ArchiveSettings from '../../modules/settings/ArchiveSettings.tsx'
import ActivityLogs from '../../modules/settings/ActivityLogs.tsx'
import DepartmentSecurity from '../../modules/settings/DepartmentSecurity.tsx'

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

const sectionMeta: Record<SectionKey, { title: string; description: string }> = {
  overview: { title: 'Department Overview', description: 'A high-level snapshot of the department’s current settings posture and readiness.' },
  profile: { title: 'Department Profile', description: 'Keep your department profile accurate, polished, and ready for future integrations.' },
  branding: { title: 'Branding', description: 'Configure department identity assets and visual cues for the workspace.' },
  storage: { title: 'Storage Management', description: 'Monitor storage health, growth, and department capacity.' },
  folders: { title: 'Folder Structure', description: 'Arrange department folders for clarity, governance, and collaboration.' },
  retention: { title: 'Archive and Review', description: 'Archived documents remain available; archiving and review are manual.' },
  sharing: { title: 'Sharing Permissions', description: 'Control how files are shared inside and beyond the department.' },
  archive: { title: 'Archive Settings', description: 'Shape the archive experience for long-term storage and review.' },
  activity: { title: 'Activity Logs', description: 'Review department activity history and recent changes.' },
  security: { title: 'Department Security', description: 'Inspect department security posture and readiness.' },
}

const contentMap: Record<SectionKey, ReactElement> = {
  overview: <DepartmentOverview />,
  profile: <DepartmentProfile />,
  branding: <Branding />,
  storage: <StorageManagement />,
  folders: <FolderStructure />,
  retention: <RetentionPolicies />,
  sharing: <SharingPermissions />,
  archive: <ArchiveSettings />,
  activity: <ActivityLogs />,
  security: <DepartmentSecurity />,
}

const shortcutItems = [
  { key: 'overview', label: 'Open Overview' },
  { key: 'profile', label: 'Open Profile' },
  { key: 'storage', label: 'Open Storage' },
  { key: 'workflow', label: 'Open Workflow' },
]

export default function DepartmentSettings() {
  const [activeSection, setActiveSection] = useState<SectionKey>('overview')
  const [commandOpen, setCommandOpen] = useState(false)
  const [commandQuery, setCommandQuery] = useState('')
  const [showActionMenu, setShowActionMenu] = useState(false)

  const currentMeta = useMemo(() => sectionMeta[activeSection], [activeSection])
  const filteredShortcuts = useMemo(() => {
    const query = commandQuery.trim().toLowerCase()
    if (!query) return shortcutItems
    return shortcutItems.filter((item) => `${item.label} ${item.key}`.toLowerCase().includes(query))
  }, [commandQuery])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setCommandOpen(true)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <AdminLayout>
      <div className="space-y-6">
        <SettingsHeader title={currentMeta.title} description={currentMeta.description} />

        <div className="grid gap-6 xl:grid-cols-[280px_minmax(0,1fr)]">
          <SettingsSidebar activeSection={activeSection} onSelect={setActiveSection} />

          <div className="space-y-6">
            <AnimatePresence mode="wait">
              <motion.div key={activeSection} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.24 }}>
                {contentMap[activeSection]}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3">
          <button type="button" onClick={() => setCommandOpen(true)} className="flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-4 py-3 text-sm font-semibold text-slate-700 shadow-[0_16px_50px_-18px_rgba(15,23,42,0.4)] backdrop-blur">
            <Keyboard className="h-4 w-4 text-amber-600" /> Ctrl + K
          </button>

          <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-3 py-2 shadow-[0_16px_50px_-18px_rgba(15,23,42,0.4)] backdrop-blur">
            <button type="button" onClick={() => setShowActionMenu((value) => !value)} className="flex items-center gap-2 rounded-full bg-slate-900 px-3 py-2 text-sm font-semibold text-white">
              <Save className="h-4 w-4" /> {showActionMenu ? 'Hide Actions' : 'Quick Actions'}
            </button>
            <button
              type="button"
              aria-pressed={showActionMenu}
              onClick={() => setShowActionMenu((value) => !value)}
              className={`relative flex h-6 w-11 items-center rounded-full transition ${showActionMenu ? 'bg-amber-500' : 'bg-slate-300'}`}
            >
              <span className={`h-5 w-5 rounded-full bg-white shadow transition ${showActionMenu ? 'translate-x-5' : 'translate-x-0.5'}`} />
            </button>
          </div>

          <AnimatePresence>
            {showActionMenu ? (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className="rounded-[24px] border border-slate-200 bg-white/90 p-2 shadow-[0_18px_55px_-20px_rgba(15,23,42,0.35)] backdrop-blur">
                <button type="button" className="mb-2 flex w-full items-center gap-2 rounded-2xl bg-slate-900 px-3 py-2.5 text-sm font-semibold text-white">
                  <Save className="h-4 w-4" /> Save Changes
                </button>
                <button type="button" className="mb-2 flex w-full items-center gap-2 rounded-2xl px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100">
                  <RotateCcw className="h-4 w-4" /> Reset Settings
                </button>
                <button type="button" className="mb-2 flex w-full items-center gap-2 rounded-2xl px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100">
                  <PlusCircle className="h-4 w-4" /> Add Category
                </button>
                <button type="button" className="flex w-full items-center gap-2 rounded-2xl px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100">
                  <FolderPlus className="h-4 w-4" /> Create Folder
                </button>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        {commandOpen ? (
          <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/40 p-4 pt-16" role="dialog" aria-modal="true">
            <div className="w-full max-w-xl rounded-[24px] border border-slate-200 bg-white/95 p-2 shadow-[0_18px_60px_-24px_rgba(15,23,42,0.3)] backdrop-blur">
              <div className="rounded-[20px] border border-slate-200 bg-white">
                <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-3">
                  <Search className="h-4 w-4 text-slate-400" />
                  <input
                    autoFocus
                    value={commandQuery}
                    onChange={(event) => setCommandQuery(event.target.value)}
                    placeholder="Search settings, categories, OCR, workflow, storage..."
                    className="w-full border-none bg-transparent outline-none"
                  />
                </div>
                <div className="max-h-72 overflow-auto p-2">
                  <p className="px-2 py-2 text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Quick navigation</p>
                  {filteredShortcuts.length === 0 ? (
                    <div className="px-2 py-3 text-sm text-slate-500">No matching settings found.</div>
                  ) : (
                    filteredShortcuts.map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => {
                          setActiveSection(item.key as SectionKey)
                          setCommandOpen(false)
                          setCommandQuery('')
                        }}
                        className="flex w-full items-center gap-2 rounded-2xl px-3 py-2.5 text-left text-sm text-slate-700 transition hover:bg-slate-100"
                      >
                        {item.key === 'overview' ? <Sparkles className="h-4 w-4" /> : <Layers3 className="h-4 w-4" />}
                        {item.label}
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </AdminLayout>
  )
}
