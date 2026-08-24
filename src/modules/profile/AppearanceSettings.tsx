import { useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import ProfileCard from '../../components/profile/ProfileCard'

export default function AppearanceSettings() {
  const [mode, setMode] = useState<'light' | 'dark'>('light')

  return (
    <ProfileCard title="Appearance preferences" subtitle="Choose the executive workspace theme">
      <div className="grid gap-3 md:grid-cols-2">
        <button type="button" onClick={() => setMode('light')} className={`rounded-[24px] border p-4 text-left transition ${mode === 'light' ? 'border-amber-400 bg-amber-100/90 shadow-sm dark:border-amber-400/50 dark:bg-amber-500/15' : 'border-slate-200 bg-white/70 dark:border-slate-700 dark:bg-slate-800/70'}`}>
          <div className="flex items-center gap-2"><Sun size={18} className={mode === 'light' ? 'text-amber-700 dark:text-amber-300' : 'text-amber-600'} /> <span className={`font-semibold ${mode === 'light' ? 'text-slate-900 dark:text-slate-50' : 'text-slate-900 dark:text-slate-100'}`}>Light mode</span></div>
          <p className={`mt-2 text-sm ${mode === 'light' ? 'text-slate-700 dark:text-slate-200' : 'text-slate-500 dark:text-slate-300'}`}>Bright workspace for daytime operations</p>
        </button>
        <button type="button" onClick={() => setMode('dark')} className={`rounded-[24px] border p-4 text-left transition ${mode === 'dark' ? 'border-amber-400 bg-amber-100/90 shadow-sm dark:border-amber-400/50 dark:bg-amber-500/15' : 'border-slate-200 bg-white/70 dark:border-slate-700 dark:bg-slate-800/70'}`}>
          <div className="flex items-center gap-2"><Moon size={18} className={mode === 'dark' ? 'text-amber-700 dark:text-amber-300' : 'text-amber-600'} /> <span className={`font-semibold ${mode === 'dark' ? 'text-slate-900 dark:text-slate-50' : 'text-slate-900 dark:text-slate-100'}`}>Dark mode</span></div>
          <p className={`mt-2 text-sm ${mode === 'dark' ? 'text-slate-700 dark:text-slate-200' : 'text-slate-500 dark:text-slate-300'}`}>Focused night mode for secure monitoring</p>
        </button>
      </div>
    </ProfileCard>
  )
}
