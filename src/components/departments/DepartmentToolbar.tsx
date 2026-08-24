import { Search } from 'lucide-react'

interface DepartmentToolbarProps {
  onSearchChange: (value: string) => void
  onStatusChange: (value: string) => void
  onTypeChange: (value: string) => void
  onOfficeChange: (value: string) => void
  onDeanChange: (value: string) => void
  onCreatedChange: (value: string) => void
}

export default function DepartmentToolbar({ onSearchChange, onStatusChange, onTypeChange, onOfficeChange, onDeanChange, onCreatedChange }: DepartmentToolbarProps) {
  return (
    <div className="rounded-[24px] border border-slate-200/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex min-w-[220px] flex-1 items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
          <Search size={16} className="text-slate-400" />
          <input onChange={(event) => onSearchChange(event.target.value)} placeholder="Search departments" className="w-full bg-transparent outline-none placeholder:text-slate-400" aria-label="Search departments" />
        </label>

        <select onChange={(event) => onStatusChange(event.target.value)} className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-800" aria-label="Filter by status">
          <option value="all">All Status</option>
          <option value="Active">Active</option>
          <option value="Archived">Archived</option>
          <option value="Pending">Pending</option>
          <option value="Maintenance">Maintenance</option>
        </select>

        <select onChange={(event) => onTypeChange(event.target.value)} className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-800" aria-label="Filter by department type">
          <option value="all">All Types</option>
          <option value="Academic">Academic</option>
          <option value="Administrative">Administrative</option>
          <option value="Research">Research</option>
          <option value="Student Services">Student Services</option>
        </select>

        <select onChange={(event) => onOfficeChange(event.target.value)} className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-800" aria-label="Filter by office location">
          <option value="all">All Offices</option>
          <option value="Bldg">Building</option>
          <option value="Admin">Admin</option>
          <option value="Student">Student</option>
          <option value="Innovation">Innovation</option>
        </select>

        <select onChange={(event) => onDeanChange(event.target.value)} className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-800" aria-label="Filter by dean">
          <option value="all">All Deans</option>
          <option value="Maria">Maria Santos</option>
          <option value="Rafael">Rafael Cruz</option>
          <option value="Liza">Liza Mercado</option>
          <option value="Nicole">Nicole Dela Cruz</option>
        </select>

        <select onChange={(event) => onCreatedChange(event.target.value)} className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-800" aria-label="Filter by created date">
          <option value="all">All Dates</option>
          <option value="recent">Recent (2023+)</option>
          <option value="older">Older</option>
        </select>
      </div>
    </div>
  )
}
