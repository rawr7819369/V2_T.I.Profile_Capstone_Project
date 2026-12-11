import { useMemo, useState } from 'react'
import { X } from 'lucide-react'
import type { Department } from '../../types/department'

interface CreateDepartmentDialogProps {
  open: boolean
  onClose: () => void
  onSubmit: (department: Omit<Department, 'id' | 'files' | 'storageUsed' | 'workspace' | 'folderCount' | 'teamMembers' | 'ocrJobs' | 'archiveFiles' | 'sharedWorkspace'>) => void
}

const defaultValues = {
  name: '',
  code: '',
  office: '',
  administrator: '',
  administratorEmail: '',
  administratorPhone: '',
  administratorAvatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=120&q=80',
  staffCount: 1,
  status: 'Active' as Department['status'],
  departmentType: 'Academic' as Department['departmentType'],
  createdAt: '2024-01-01',
  description: '',
  storageQuota: '2 TB',
  retentionPolicy: 'Keep indefinitely',
  maxUploadSize: '1 GB',
  color: '#FACC15',
}

export default function CreateDepartmentDialog({ open, onClose, onSubmit }: CreateDepartmentDialogProps) {
  const [form, setForm] = useState(defaultValues)

  const canSubmit = useMemo(() => form.name.trim() && form.code.trim() && form.administrator.trim() && form.office.trim(), [form])

  if (!open) return null

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!canSubmit) return

    onSubmit({
      ...form,
      name: form.name.trim(),
      code: form.code.trim().toUpperCase(),
      office: form.office.trim(),
      administrator: form.administrator.trim(),
      administratorEmail: form.administratorEmail.trim(),
      administratorPhone: form.administratorPhone.trim(),
      description: form.description.trim(),
    })
    setForm(defaultValues)
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4" onClick={onClose}>
      <div className="w-full max-w-2xl rounded-[28px] border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">Create Department</p>
            <h3 className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-100">Add a new department and dean assignment</h3>
          </div>
          <button type="button" onClick={onClose} className="rounded-full border border-slate-200 p-2 text-slate-600 dark:border-slate-700 dark:text-slate-300" aria-label="Close dialog">
            <X size={16} />
          </button>
        </div>

        <form className="mt-5 grid gap-4 md:grid-cols-2" onSubmit={handleSubmit}>
          <label className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
            <span className="font-semibold">Department Name</span>
            <input required value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800" />
          </label>

          <label className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
            <span className="font-semibold">Department Code</span>
            <input required value={form.code} onChange={(event) => setForm((current) => ({ ...current, code: event.target.value }))} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800" />
          </label>

          <label className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
            <span className="font-semibold">Office / Location</span>
            <input required value={form.office} onChange={(event) => setForm((current) => ({ ...current, office: event.target.value }))} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800" />
          </label>

          <label className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
            <span className="font-semibold">Status</span>
            <select value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value as Department['status'] }))} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800">
              <option value="Active">Active</option>
              <option value="Pending">Pending</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Archived">Archived</option>
            </select>
          </label>

          <label className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
            <span className="font-semibold">Administrator / Dean</span>
            <input required value={form.administrator} onChange={(event) => setForm((current) => ({ ...current, administrator: event.target.value }))} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800" />
          </label>

          <label className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
            <span className="font-semibold">Administrator Email</span>
            <input type="email" value={form.administratorEmail} onChange={(event) => setForm((current) => ({ ...current, administratorEmail: event.target.value }))} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800" />
          </label>

          <label className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
            <span className="font-semibold">Administrator Phone</span>
            <input value={form.administratorPhone} onChange={(event) => setForm((current) => ({ ...current, administratorPhone: event.target.value }))} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800" />
          </label>

          <label className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
            <span className="font-semibold">Department Type</span>
            <select value={form.departmentType} onChange={(event) => setForm((current) => ({ ...current, departmentType: event.target.value as Department['departmentType'] }))} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800">
              <option value="Academic">Academic</option>
              <option value="Administrative">Administrative</option>
              <option value="Research">Research</option>
              <option value="Student Services">Student Services</option>
            </select>
          </label>

          <label className="space-y-2 text-sm text-slate-600 dark:text-slate-300 md:col-span-2">
            <span className="font-semibold">Description</span>
            <textarea value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} rows={3} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 outline-none dark:border-slate-700 dark:bg-slate-800" />
          </label>

          <div className="md:col-span-2 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={onClose} className="rounded-2xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Cancel</button>
            <button type="submit" disabled={!canSubmit} className="rounded-2xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900">Create Department</button>
          </div>
        </form>
      </div>
    </div>
  )
}
