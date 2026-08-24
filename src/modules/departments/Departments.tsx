import { motion } from 'framer-motion'
import { SlidersHorizontal, Sparkles } from 'lucide-react'
import DepartmentToolbar from '../../components/departments/DepartmentToolbar'
import DepartmentTable from '../../components/departments/DepartmentTable'
import DepartmentDrawer from '../../components/departments/DepartmentDrawer'
import type { Department } from '../../types/department'

interface DepartmentsProps {
  departments: Department[]
  selectedDepartment: Department | null
  onSelectDepartment: (department: Department) => void
  onToggleRowSelection: (id: string) => void
  selectedRows: string[]
  setSearchTerm: (value: string) => void
  setStatusFilter: (value: string) => void
  setTypeFilter: (value: string) => void
  setOfficeFilter: (value: string) => void
  setDeanFilter: (value: string) => void
  setCreatedFilter: (value: string) => void
  onClose: () => void
}

export default function Departments({ departments, selectedDepartment, onSelectDepartment, onToggleRowSelection, selectedRows, setSearchTerm, setStatusFilter, setTypeFilter, setOfficeFilter, setDeanFilter, setCreatedFilter, onClose }: DepartmentsProps) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[24px] border border-slate-200/80 bg-white/70 px-4 py-3 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
          <Sparkles size={16} className="text-amber-500" /> Department Directory
        </div>
        <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
          <SlidersHorizontal size={15} /> Bulk actions ready
        </div>
      </div>

      <DepartmentToolbar onSearchChange={setSearchTerm} onStatusChange={setStatusFilter} onTypeChange={setTypeFilter} onOfficeChange={setOfficeFilter} onDeanChange={setDeanFilter} onCreatedChange={setCreatedFilter} />

      <DepartmentTable departments={departments} onSelectDepartment={onSelectDepartment} onToggleRowSelection={onToggleRowSelection} selectedRows={selectedRows} />

      {selectedDepartment && (
        <DepartmentDrawer department={selectedDepartment} open={Boolean(selectedDepartment)} onClose={onClose} />
      )}
    </motion.div>
  )
}
