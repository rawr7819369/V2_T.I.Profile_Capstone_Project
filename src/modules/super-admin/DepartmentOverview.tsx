import { useMemo, useState } from 'react'
import DepartmentCard from '../../components/super-admin/DepartmentCard'

const departments = [
  { name: 'Computer Studies', users: 1320, admin: 'Dr. Elaine Cruz', storage: '612 GB', documents: 18420, status: 'Stable' },
  { name: 'Engineering', users: 1180, admin: 'Prof. Marco Reyes', storage: '504 GB', documents: 15680, status: 'Optimized' },
  { name: 'Administration', users: 860, admin: 'Ms. Andrea Lim', storage: '298 GB', documents: 9320, status: 'Healthy' },
  { name: 'Business Studies', users: 945, admin: 'Dr. Roberto Santos', storage: '412 GB', documents: 12580, status: 'Stable' },
  { name: 'Liberal Arts', users: 1050, admin: 'Prof. Maria Garcia', storage: '356 GB', documents: 10240, status: 'Optimized' },
  { name: 'Science & Technology', users: 1220, admin: 'Dr. James Park', storage: '580 GB', documents: 17890, status: 'Healthy' },
]

const pageSize = 4

export default function DepartmentOverview() {
  const [page, setPage] = useState(1)

  const totalPages = useMemo(() => Math.max(1, Math.ceil(departments.length / pageSize)), [])
  const visibleDepartments = useMemo(() => departments.slice((page - 1) * pageSize, page * pageSize), [page])
  const showPagination = departments.length > pageSize

  return (
    <section className="rounded-[28px] border border-slate-200/80 bg-white/70 p-4 shadow-[0_20px_50px_-24px_rgba(15,23,42,0.2)] backdrop-blur-xl sm:p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Departments</h2>
          <p className="text-sm text-slate-500">Department health, occupancy, and storage overview</p>
        </div>
      </div>

      <div className="space-y-3">
        {visibleDepartments.map((department) => (
          <DepartmentCard key={department.name} {...department} />
        ))}
      </div>

      {showPagination && (
        <div className="mt-5 flex items-center justify-between rounded-2xl border border-slate-200/80 bg-slate-50/80 px-3 py-3 sm:px-4">
          <button
            type="button"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={page === 1}
            className="rounded-full bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            ← Previous
          </button>
          <p className="text-sm font-medium text-slate-600">
            Page {page} of {totalPages}
          </p>
          <button
            type="button"
            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            disabled={page === totalPages}
            className="rounded-full bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next →
          </button>
        </div>
      )}
    </section>
  )
}
