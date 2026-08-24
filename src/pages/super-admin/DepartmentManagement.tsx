import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Building2, ArrowRight, UserPlus, Edit, X } from 'lucide-react'
import Sidebar from '../../components/super-admin/Sidebar'
import Topbar from '../../components/super-admin/Topbar'
import { useSuperAdmin, type DepartmentAssignment } from '../../context/SuperAdminContext'

export default function DepartmentManagementPage() {
  const navigate = useNavigate()
  const { departmentAssignments, addDepartmentAssignment, updateDepartmentAssignment, deleteDepartmentAssignment, users } = useSuperAdmin()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('theme-mode')
    return saved ? JSON.parse(saved) : false
  })
  const [searchTerm, setSearchTerm] = useState('')
  const [showAssignModal, setShowAssignModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedAssignment, setSelectedAssignment] = useState<DepartmentAssignment | null>(null)
  const [newAssignment, setNewAssignment] = useState({
    departmentName: '',
    departmentCode: '',
    assignedAdmin: '',
    adminEmail: '',
    officeLocation: '',
    status: 'Active' as 'Active' | 'Inactive'
  })

  useEffect(() => {
    localStorage.setItem('theme-mode', JSON.stringify(isDark))
    document.documentElement.classList.toggle('dark', isDark)
  }, [isDark])

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1024) {
        setSidebarOpen(false)
      }
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const filteredAssignments = departmentAssignments.filter((assignment) => {
    const query = searchTerm.toLowerCase()
    return !query || 
      assignment.departmentName.toLowerCase().includes(query) ||
      assignment.departmentCode.toLowerCase().includes(query) ||
      assignment.assignedAdmin.toLowerCase().includes(query) ||
      assignment.adminEmail.toLowerCase().includes(query)
  })

  const handleAssignAdmin = () => {
    setShowAssignModal(true)
  }

  const handleReassign = (assignmentId: string) => {
    const assignment = departmentAssignments.find(a => a.id === assignmentId)
    if (assignment) {
      setSelectedAssignment(assignment)
      setShowEditModal(true)
    }
  }

  const handleEditAssignment = (assignment: DepartmentAssignment) => {
    setSelectedAssignment(assignment)
    setShowEditModal(true)
  }

  const handleSaveAssignment = async () => {
    if (newAssignment.departmentName && newAssignment.departmentCode && newAssignment.assignedAdmin && newAssignment.adminEmail) {
      try {
        await addDepartmentAssignment(newAssignment)
        setShowAssignModal(false)
        setNewAssignment({
          departmentName: '',
          departmentCode: '',
          assignedAdmin: '',
          adminEmail: '',
          officeLocation: '',
          status: 'Active'
        })
        alert('Department assignment created successfully!')
      } catch (error) {
        console.error('Error creating department assignment:', error)
        alert('Failed to create department assignment. Please try again.')
      }
    } else {
      alert('Please fill in all required fields.')
    }
  }

  const handleUpdateAssignment = async () => {
    if (selectedAssignment) {
      try {
        await updateDepartmentAssignment(selectedAssignment.id, selectedAssignment)
        setShowEditModal(false)
        setSelectedAssignment(null)
        alert('Department assignment updated successfully!')
      } catch (error) {
        console.error('Error updating department assignment:', error)
        alert('Failed to update department assignment. Please try again.')
      }
    }
  }

  const handleDeleteAssignment = async (assignmentId: string) => {
    if (confirm('Are you sure you want to delete this department assignment?')) {
      try {
        await deleteDepartmentAssignment(assignmentId)
        alert('Department assignment deleted successfully!')
      } catch (error) {
        console.error('Error deleting department assignment:', error)
        alert('Failed to delete department assignment. Please try again.')
      }
    }
  }

  const availableAdmins = users.filter(u => u.role === 'Department Admin' && u.status === 'Active')

  return (
    <div className={`${isDark ? 'dark' : ''}`}>
      <div className={`${isDark ? 'bg-[radial-gradient(circle_at_top_left,_rgba(250,204,21,0.12),_transparent_28%),linear-gradient(135deg,_#030712_0%,_#111827_100%)] text-slate-100' : 'bg-[radial-gradient(circle_at_top_left,_rgba(250,204,21,0.14),_transparent_28%),linear-gradient(135deg,_#ffffff_0%,_#f8fafc_100%)] text-slate-900'} min-h-screen`}>
        <div className="mx-auto flex min-h-screen w-full max-w-none flex-col lg:flex-row">
          <div className="hidden lg:block">
            <Sidebar collapsed={collapsed} onToggleCollapse={() => setCollapsed((value) => !value)} isDark={isDark} activePath="/super-admin/departments" onNavigate={(path) => navigate(path)} />
          </div>

          {sidebarOpen && (
            <div className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden" onClick={() => setSidebarOpen(false)}>
              <div className="h-full w-[82%] max-w-[320px]" onClick={(event) => event.stopPropagation()}>
                <Sidebar collapsed={false} onToggleCollapse={() => setSidebarOpen(false)} mobile isDark={isDark} activePath="/super-admin/departments" onNavigate={(path) => navigate(path)} />
              </div>
            </div>
          )}

          <div className="flex min-w-0 flex-1 flex-col">
            <Topbar onMenuClick={() => setSidebarOpen(true)} isDark={isDark} onToggleTheme={() => setIsDark((value: boolean) => !value)} />

            <main className="flex-1 overflow-y-auto p-3 sm:p-4 lg:p-6">
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="space-y-6">
                <section className="rounded-[32px] border border-slate-200/80 bg-white/70 p-5 shadow-[0_30px_90px_-30px_rgba(15,23,42,0.24)] backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-semibold text-amber-600 dark:text-amber-400">
                        <Building2 size={16} /> Department Assignment
                      </div>
                      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">Assign Admin to Departments</h1>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Assign Department Admins to specific departments or offices.</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAssignAdmin}
                      className="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900"
                    >
                      <span className="flex items-center gap-2"><UserPlus size={16} /> Assign Admin</span>
                    </button>
                  </div>

                  <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/70">
                      <div className="text-sm text-slate-500 dark:text-slate-400">Total Departments</div>
                      <div className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">{departmentAssignments.length}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/70">
                      <div className="text-sm text-slate-500 dark:text-slate-400">Active Assignments</div>
                      <div className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">{departmentAssignments.filter(a => a.status === 'Active').length}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/70">
                      <div className="text-sm text-slate-500 dark:text-slate-400">Inactive Assignments</div>
                      <div className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">{departmentAssignments.filter(a => a.status === 'Inactive').length}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/70">
                      <div className="text-sm text-slate-500 dark:text-slate-400">Available Admins</div>
                      <div className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">{availableAdmins.length}</div>
                    </div>
                  </div>
                </section>

                <section className="rounded-[32px] border border-slate-200/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
                  <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800/70">
                    <input
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search by department name, code, or admin name..."
                      className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400 dark:text-white"
                    />
                  </div>
                </section>

                <section className="rounded-[32px] border border-slate-200/80 bg-white/70 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-700">
                          <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">Department</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">Code</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">Assigned Admin</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">Admin Email</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">Office Location</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">Status</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredAssignments.map((assignment) => (
                          <tr key={assignment.id} className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                            <td className="px-4 py-3 text-sm font-medium text-slate-900 dark:text-slate-100">{assignment.departmentName}</td>
                            <td className="px-4 py-3">
                              <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                {assignment.departmentCode}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">{assignment.assignedAdmin}</td>
                            <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">{assignment.adminEmail}</td>
                            <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">{assignment.officeLocation}</td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                                assignment.status === 'Active' 
                                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300'
                                  : 'bg-red-100 text-red-700 dark:bg-red-400/15 dark:text-red-300'
                              }`}>
                                {assignment.status}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleEditAssignment(assignment)}
                                  className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                                  title="Edit Assignment"
                                >
                                  <Edit size={16} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleReassign(assignment.id)}
                                  className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                                  title="Reassign Admin"
                                >
                                  <ArrowRight size={16} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteAssignment(assignment.id)}
                                  className="rounded-lg border border-red-200 bg-red-50 p-2 text-red-600 transition hover:bg-red-100 dark:border-red-800 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50"
                                  title="Delete Assignment"
                                >
                                  <X size={16} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {filteredAssignments.length === 0 && (
                    <div className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      No department assignments found matching your search criteria.
                    </div>
                  )}
                </section>
              </motion.div>
            </main>
          </div>
        </div>

        {/* Assign Admin Modal */}
        {showAssignModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" onClick={() => setShowAssignModal(false)}>
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-4">Assign Admin to Department</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Department Name</label>
                  <input
                    type="text"
                    value={newAssignment.departmentName}
                    onChange={(e) => setNewAssignment({ ...newAssignment, departmentName: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Department Code</label>
                  <input
                    type="text"
                    value={newAssignment.departmentCode}
                    onChange={(e) => setNewAssignment({ ...newAssignment, departmentCode: e.target.value.toUpperCase() })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Assign Admin</label>
                  <select
                    value={newAssignment.assignedAdmin}
                    onChange={(e) => {
                      const selectedAdmin = availableAdmins.find(a => a.name === e.target.value)
                      setNewAssignment({ 
                        ...newAssignment, 
                        assignedAdmin: e.target.value,
                        adminEmail: selectedAdmin?.email || ''
                      })
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="">Select an admin...</option>
                    {availableAdmins.map(admin => (
                      <option key={admin.id} value={admin.name}>{admin.name} ({admin.department})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Office Location</label>
                  <input
                    type="text"
                    value={newAssignment.officeLocation}
                    onChange={(e) => setNewAssignment({ ...newAssignment, officeLocation: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div className="flex gap-2 pt-4">
                  <button
                    type="button"
                    onClick={handleSaveAssignment}
                    className="flex-1 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white dark:bg-slate-100 dark:text-slate-900"
                  >
                    Create Assignment
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAssignModal(false)}
                    className="flex-1 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Edit Assignment Modal */}
        {showEditModal && selectedAssignment && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" onClick={() => setShowEditModal(false)}>
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-4">Edit Department Assignment</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Department Name</label>
                  <input
                    type="text"
                    value={selectedAssignment.departmentName}
                    onChange={(e) => setSelectedAssignment({ ...selectedAssignment, departmentName: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Department Code</label>
                  <input
                    type="text"
                    value={selectedAssignment.departmentCode}
                    onChange={(e) => setSelectedAssignment({ ...selectedAssignment, departmentCode: e.target.value.toUpperCase() })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Assign Admin</label>
                  <select
                    value={selectedAssignment.assignedAdmin}
                    onChange={(e) => {
                      const selectedAdmin = availableAdmins.find(a => a.name === e.target.value)
                      setSelectedAssignment({ 
                        ...selectedAssignment, 
                        assignedAdmin: e.target.value,
                        adminEmail: selectedAdmin?.email || selectedAssignment.adminEmail
                      })
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {availableAdmins.map(admin => (
                      <option key={admin.id} value={admin.name}>{admin.name} ({admin.department})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Office Location</label>
                  <input
                    type="text"
                    value={selectedAssignment.officeLocation}
                    onChange={(e) => setSelectedAssignment({ ...selectedAssignment, officeLocation: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Status</label>
                  <select
                    value={selectedAssignment.status}
                    onChange={(e) => setSelectedAssignment({ ...selectedAssignment, status: e.target.value as 'Active' | 'Inactive' })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
                <div className="flex gap-2 pt-4">
                  <button
                    type="button"
                    onClick={handleUpdateAssignment}
                    className="flex-1 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white dark:bg-slate-100 dark:text-slate-900"
                  >
                    Save Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowEditModal(false)}
                    className="flex-1 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
