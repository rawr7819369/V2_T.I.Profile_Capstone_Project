import { Search, Sparkles } from 'lucide-react'

export default function CommandPalette() {
  return (
    <div className="rounded-[24px] border border-slate-200/80 bg-white/90 p-4 shadow-2xl backdrop-blur-xl">
      <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3">
        <Search size={16} className="text-slate-400" />
        <input className="w-full bg-transparent text-sm outline-none" placeholder="Search modules, users, reports..." />
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {['Create User', 'Create Department', 'Publish Announcement', 'Generate Report'].map((item) => (
          <div key={item} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700">
            <span>{item}</span>
            <Sparkles size={14} className="text-amber-500" />
          </div>
        ))}
      </div>
    </div>
  )
}
