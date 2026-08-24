import { Archive, Eye, PencilLine, Trash2, UsersRound } from 'lucide-react'
import type { Department } from '../../types/department'

interface DepartmentTableProps {
  departments: Department[]
  onSelectDepartment: (department: Department) => void
  onToggleRowSelection: (id: string) => void
  selectedRows: string[]
}

export default function DepartmentTable({ departments, onSelectDepartment }: DepartmentTableProps) {
  return (
    <div className="overflow-hidden rounded-[28px] border border-slate-200/80 bg-white/70 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50/80 text-slate-600 dark:bg-slate-800/80 dark:text-slate-300">
            <tr>
              <th className="px-4 py-3">Department</th>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Administrator</th>
              <th className="px-4 py-3">Staff Count</th>
              <th className="px-4 py-3">Files</th>
              <th className="px-4 py-3">Storage</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Created</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {departments.map((department) => (
              <tr key={department.id} className="border-t border-slate-200/70 text-slate-700 transition hover:bg-slate-50/70 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800/70">
                <td className="px-4 py-3">
                  <button type="button" onClick={() => onSelectDepartment(department)} className="flex items-center gap-3 text-left">
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl text-sm font-semibold" style={{ backgroundColor: `${department.color}20`, color: department.color }}>
                      {department.name.slice(0, 2).toUpperCase()}
                    </span>
                    <span>
                      <span className="block font-semibold">{department.name}</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">{department.office}</span>
                    </span>
                  </button>
                </td>
                <td className="px-4 py-3 font-medium text-slate-500 dark:text-slate-400">{department.code}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <img src={department.administratorAvatar} alt={department.administrator} className="h-8 w-8 rounded-full object-cover" />
                    <div>
                      <div className="font-medium">{department.administrator}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{department.administratorEmail}</div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">{department.staffCount}</td>
                <td className="px-4 py-3">{department.files}</td>
                <td className="px-4 py-3">{department.storageUsed}</td>
                <td className="px-4 py-3">
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${department.status === 'Active' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300' : department.status === 'Archived' ? 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300' : department.status === 'Maintenance' ? 'bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300' : 'bg-sky-100 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300'}`}>
                    {department.status}
                  </span>
                </td>
                <td className="px-4 py-3">{department.createdAt}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => onSelectDepartment(department)} className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-600 transition hover:bg-slate-200 dark:border-slate-600 dark:bg-slate-800/90 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-white" aria-label={`View ${department.name}`}><Eye size={15} /></button>
                    <button type="button" className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-600 transition hover:bg-slate-200 dark:border-slate-600 dark:bg-slate-800/90 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-white" aria-label={`Edit ${department.name}`}><PencilLine size={15} /></button>
                    <button type="button" className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-600 transition hover:bg-slate-200 dark:border-slate-600 dark:bg-slate-800/90 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-white" aria-label={`Assign admin to ${department.name}`}><UsersRound size={15} /></button>
                    <button type="button" className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-600 transition hover:bg-slate-200 dark:border-slate-600 dark:bg-slate-800/90 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-white" aria-label={`Archive ${department.name}`}><Archive size={15} /></button>
                    <button type="button" className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-rose-600 transition hover:bg-rose-100 dark:border-slate-600 dark:bg-slate-800/90 dark:text-rose-400 dark:hover:bg-rose-500/15 dark:hover:text-rose-300" aria-label={`Delete ${department.name}`}><Trash2 size={15} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
