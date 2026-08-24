interface UserFiltersProps {
  role: string
  department: string
  status: string
  accountType: string
  dateFrom: string
  dateTo: string
  onRoleChange: (value: string) => void
  onDepartmentChange: (value: string) => void
  onStatusChange: (value: string) => void
  onAccountTypeChange: (value: string) => void
  onDateFromChange: (value: string) => void
  onDateToChange: (value: string) => void
}

export default function UserFilters({ role, department, status, accountType, dateFrom, dateTo, onRoleChange, onDepartmentChange, onStatusChange, onAccountTypeChange, onDateFromChange, onDateToChange }: UserFiltersProps) {
  return (
    <div className="grid gap-3 rounded-[24px] border border-slate-200/80 bg-slate-50/70 p-3 md:grid-cols-2 xl:grid-cols-4 dark:border-slate-700 dark:bg-slate-800/70">
      <label className="text-sm font-medium text-slate-600 dark:text-slate-300">
        <span className="mb-1 block">Role</span>
        <select value={role} onChange={(event) => onRoleChange(event.target.value)} className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
          <option value="all">All roles</option>
          <option value="Super Admin">Super Admin</option>
          <option value="Department Admin">Department Admin</option>
          <option value="Faculty">Faculty</option>
          <option value="Staff">Staff</option>
        </select>
      </label>

      <label className="text-sm font-medium text-slate-600 dark:text-slate-300">
        <span className="mb-1 block">Department</span>
        <select value={department} onChange={(event) => onDepartmentChange(event.target.value)} className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
          <option value="all">All departments</option>
          <option value="IT">IT</option>
          <option value="HR">HR</option>
          <option value="Finance">Finance</option>
          <option value="Admissions">Admissions</option>
          <option value="Library">Library</option>
        </select>
      </label>

      <label className="text-sm font-medium text-slate-600 dark:text-slate-300">
        <span className="mb-1 block">Status</span>
        <select value={status} onChange={(event) => onStatusChange(event.target.value)} className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
          <option value="all">All statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
          <option value="Suspended">Suspended</option>
          <option value="Locked">Locked</option>
          <option value="Pending">Pending</option>
        </select>
      </label>

      <label className="text-sm font-medium text-slate-600 dark:text-slate-300">
        <span className="mb-1 block">Account Type</span>
        <select value={accountType} onChange={(event) => onAccountTypeChange(event.target.value)} className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
          <option value="all">All accounts</option>
          <option value="Student">Student</option>
          <option value="Faculty">Faculty</option>
          <option value="Staff">Staff</option>
          <option value="Admin">Admin</option>
        </select>
      </label>

      <label className="text-sm font-medium text-slate-600 dark:text-slate-300">
        <span className="mb-1 block">Date From</span>
        <input 
          type="date" 
          value={dateFrom} 
          onChange={(event) => onDateFromChange(event.target.value)} 
          className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />
      </label>

      <label className="text-sm font-medium text-slate-600 dark:text-slate-300">
        <span className="mb-1 block">Date To</span>
        <input 
          type="date" 
          value={dateTo} 
          onChange={(event) => onDateToChange(event.target.value)} 
          className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />
      </label>
    </div>
  )
}
