import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { UsersRound, Plus, Key, ShieldCheck, ShieldAlert, X } from 'lucide-react'
import Sidebar from '../../components/super-admin/Sidebar'
import Topbar from '../../components/super-admin/Topbar'
import { useSuperAdmin, type User } from '../../context/SuperAdminContext'

export default function UserManagementPage() {
  const navigate = useNavigate()
  const { users, addUser, updateUser, deleteUser, resetCredentials } = useSuperAdmin()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('theme-mode')
    return saved ? JSON.parse(saved) : false
  })
  const [searchTerm, setSearchTerm] = useState('')
  const [roleFilter, setRoleFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const departments = [
    'ALUMNI Office',
    'College of Arts',
    'College of Education',
    'CEA (College of Engineering)',
    'CCS(College of Computer Studies)',
    'CBE(College of Business Education)',
    'COA(College of Accountancy)',
    'Executive Office',
    'Graduate School',
    'Guidance and Counseling Center',
    'ITSO',
    'LIBRARY',
    'CLINIC(MEDICAL/DENTAL)',
    'Math and Physics'
  ]

  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    role: 'Staff' as 'Department Admin' | 'Staff',
    department: '',
    status: 'Active' as 'Active' | 'Inactive' | 'Deactivated',
    employeeId: '',
    phone: '',
    position: '',
    password: ''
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

  const filteredUsers = users.filter((user) => {
    const matchesSearch = !searchTerm || 
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.department.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesRole = roleFilter === 'All' || user.role === roleFilter
    const matchesStatus = statusFilter === 'All' || user.status === statusFilter
    return matchesSearch && matchesRole && matchesStatus
  })

  const formatLastLogin = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins} min ago`
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`
  }

  const handleResetCredentials = async (userId: string) => {
    if (confirm('Are you sure you want to reset credentials for this user?')) {
      try {
        await resetCredentials(userId)
        alert('Password reset link has been sent to the user.')
      } catch (error) {
        console.error('Error resetting credentials:', error)
        alert('Failed to reset credentials. Please try again.')
      }
    }
  }

  const handleToggleStatus = async (userId: string) => {
    const user = users.find(u => u.id === userId)
    if (user) {
      let newStatus: 'Active' | 'Inactive' | 'Deactivated' = 'Active'
      if (user.status === 'Active') {
        newStatus = 'Deactivated'
      } else if (user.status === 'Deactivated') {
        newStatus = 'Active'
      } else {
        newStatus = 'Active'
      }
      
      const action = newStatus === 'Active' ? 'activate' : 'deactivate'
      if (confirm(`Are you sure you want to ${action} this user? ${newStatus === 'Deactivated' ? 'This will immediately log them out if they are currently logged in.' : ''}`)) {
        try {
          await updateUser(userId, { status: newStatus })
        } catch (error) {
          console.error('Error updating user status:', error)
          alert('Failed to update user status. Please try again.')
        }
      }
    }
  }

  const handleEditUser = (user: User) => {
    setSelectedUser(user)
    setShowEditModal(true)
  }

  const handleCreateUser = () => {
    setShowCreateModal(true)
  }

  const handleSaveUser = async () => {
    if (newUser.name && newUser.email && newUser.department && newUser.password) {
      // Check if Employee ID is unique
      if (newUser.employeeId && users.some(u => u.employeeId === newUser.employeeId)) {
        alert('This Employee ID is already in use. Please use a different Employee ID.')
        return
      }
      
      try {
        await addUser(newUser, newUser.password)
        setShowCreateModal(false)
        setNewUser({
          name: '',
          email: '',
          role: 'Staff',
          department: '',
          status: 'Active',
          employeeId: '',
          phone: '',
          position: '',
          password: ''
        })
        alert('User created successfully!')
      } catch (error: any) {
        console.error('Error creating user:', error)
        if (error.code === 'auth/email-already-in-use') {
          alert('This email is already in use. Please use a different email address.')
        } else {
          alert('Failed to create user. Please try again.')
        }
      }
    } else {
      alert('Please fill in all required fields including password.')
    }
  }

  const handleUpdateUser = async () => {
    if (selectedUser) {
      // Check if Employee ID is unique (excluding current user)
      if (selectedUser.employeeId && users.some(u => u.employeeId === selectedUser.employeeId && u.id !== selectedUser.id)) {
        alert('This Employee ID is already in use by another user. Please use a different Employee ID.')
        return
      }
      
      try {
        await updateUser(selectedUser.id, selectedUser)
        setShowEditModal(false)
        setSelectedUser(null)
        alert('User updated successfully!')
      } catch (error) {
        console.error('Error updating user:', error)
        alert('Failed to update user. Please try again.')
      }
    }
  }

  const handleDeleteUser = async (userId: string) => {
    if (confirm('Are you sure you want to delete this user?')) {
      try {
        await deleteUser(userId)
        alert('User deleted successfully!')
      } catch (error) {
        console.error('Error deleting user:', error)
        alert('Failed to delete user. Please try again.')
      }
    }
  }

  return (
    <div className={`${isDark ? 'dark' : ''}`}>
      <div className={`${isDark ? 'bg-[radial-gradient(circle_at_top_left,_rgba(250,204,21,0.12),_transparent_28%),linear-gradient(135deg,_#030712_0%,_#111827_100%)] text-slate-100' : 'bg-[radial-gradient(circle_at_top_left,_rgba(250,204,21,0.14),_transparent_28%),linear-gradient(135deg,_#ffffff_0%,_#f8fafc_100%)] text-slate-900'} min-h-screen`}>
        <div className="mx-auto flex min-h-screen w-full max-w-none flex-col lg:flex-row">
          <div className="hidden lg:block">
            <Sidebar collapsed={collapsed} onToggleCollapse={() => setCollapsed((value) => !value)} isDark={isDark} activePath="/super-admin/users" onNavigate={(path) => navigate(path)} />
          </div>

          {sidebarOpen && (
            <div className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden" onClick={() => setSidebarOpen(false)}>
              <div className="h-full w-[82%] max-w-[320px]" onClick={(event) => event.stopPropagation()}>
                <Sidebar collapsed={false} onToggleCollapse={() => setSidebarOpen(false)} mobile isDark={isDark} activePath="/super-admin/users" onNavigate={(path) => navigate(path)} />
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
                        <UsersRound size={16} /> Department Admin & Staff Management
                      </div>
                      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">Account Management</h1>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Create, edit, deactivate, and reset credentials for Department Admin and Staff accounts.</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCreateUser}
                      className="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900"
                    >
                      <span className="flex items-center gap-2"><Plus size={16} /> Create Account</span>
                    </button>
                  </div>

                  <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/70">
                      <div className="text-sm text-slate-500 dark:text-slate-400">Total Department Admins</div>
                      <div className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">{users.filter(u => u.role === 'Department Admin').length}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/70">
                      <div className="text-sm text-slate-500 dark:text-slate-400">Total Staff</div>
                      <div className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">{users.filter(u => u.role === 'Staff').length}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/70">
                      <div className="text-sm text-slate-500 dark:text-slate-400">Active Accounts</div>
                      <div className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">{users.filter(u => u.status === 'Active').length}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/70">
                      <div className="text-sm text-slate-500 dark:text-slate-400">Inactive Accounts</div>
                      <div className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">{users.filter(u => u.status === 'Inactive').length}</div>
                    </div>
                  </div>
                </section>

                <section className="rounded-[32px] border border-slate-200/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                    <div className="flex flex-1 items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800/70">
                      <input
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Search by name, email, or department..."
                        className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400 dark:text-white"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <select
                        value={roleFilter}
                        onChange={(e) => setRoleFilter(e.target.value)}
                        className="rounded-2xl border border-slate-200 bg-white/80 px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
                      >
                        <option value="All">All Roles</option>
                        <option value="Department Admin">Department Admin</option>
                        <option value="Staff">Staff</option>
                      </select>
                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="rounded-2xl border border-slate-200 bg-white/80 px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
                      >
                        <option value="All">All Status</option>
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                        <option value="Deactivated">Deactivated</option>
                      </select>
                    </div>
                  </div>
                </section>

                <section className="rounded-[32px] border border-slate-200/80 bg-white/70 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-700">
                          <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">Name</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">Email</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">Role</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">Department</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">Employee ID</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">Position</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">Status</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">Last Login</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredUsers.map((user) => (
                          <tr key={user.id} className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                            <td className="px-4 py-3 text-sm font-medium text-slate-900 dark:text-slate-100">{user.name}</td>
                            <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">{user.email}</td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                                user.role === 'Department Admin' 
                                  ? 'bg-blue-100 text-blue-700 dark:bg-blue-400/15 dark:text-blue-300'
                                  : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300'
                              }`}>
                                {user.role}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">{user.department}</td>
                            <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">{user.employeeId || '-'}</td>
                            <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">{user.position || '-'}</td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                                user.status === 'Active' 
                                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300'
                                  : user.status === 'Inactive'
                                  ? 'bg-slate-100 text-slate-700 dark:bg-slate-400/15 dark:text-slate-300'
                                  : 'bg-red-100 text-red-700 dark:bg-red-400/15 dark:text-red-300'
                              }`}>
                                {user.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">{formatLastLogin(user.lastLogin)}</td>
                            <td className="px-4 py-3">
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleEditUser(user)}
                                  className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                                  title="Edit User"
                                >
                                  <ShieldCheck size={16} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleResetCredentials(user.id)}
                                  className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                                  title="Reset Credentials"
                                >
                                  <Key size={16} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleStatus(user.id)}
                                  className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                                  title={user.status === 'Active' ? 'Deactivate' : 'Activate'}
                                >
                                  <ShieldAlert size={16} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteUser(user.id)}
                                  className="rounded-lg border border-red-200 bg-red-50 p-2 text-red-600 transition hover:bg-red-100 dark:border-red-800 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50"
                                  title="Delete User"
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
                  {filteredUsers.length === 0 && (
                    <div className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      No users found matching your search criteria.
                    </div>
                  )}
                </section>
              </motion.div>
            </main>
          </div>
        </div>

        {/* Create User Modal */}
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" onClick={() => setShowCreateModal(false)}>
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-4">Create New Account</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Name</label>
                  <input
                    type="text"
                    value={newUser.name}
                    onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Email</label>
                  <input
                    type="email"
                    value={newUser.email}
                    onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Role</label>
                  <select
                    value={newUser.role}
                    onChange={(e) => setNewUser({ ...newUser, role: e.target.value as 'Department Admin' | 'Staff' })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="Staff">Staff</option>
                    <option value="Department Admin">Department Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Department</label>
                  <select
                    value={newUser.department}
                    onChange={(e) => setNewUser({ ...newUser, department: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="">Select Department</option>
                    {departments.map((dept) => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Employee ID</label>
                  <input
                    type="text"
                    value={newUser.employeeId}
                    onChange={(e) => setNewUser({ ...newUser, employeeId: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    placeholder="D-2026-XXX"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Phone</label>
                  <input
                    type="text"
                    value={newUser.phone}
                    onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    placeholder="+63 9XX XXX XXXX"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Position</label>
                  <input
                    type="text"
                    value={newUser.position}
                    onChange={(e) => setNewUser({ ...newUser, position: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    placeholder="e.g., Dean, Staff, etc."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Password</label>
                  <input
                    type="password"
                    value={newUser.password}
                    onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    placeholder="Enter password"
                    required
                  />
                </div>
                <div className="flex gap-2 pt-4">
                  <button
                    type="button"
                    onClick={handleSaveUser}
                    className="flex-1 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white dark:bg-slate-100 dark:text-slate-900"
                  >
                    Create Account
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="flex-1 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Edit User Modal */}
        {showEditModal && selectedUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" onClick={() => setShowEditModal(false)}>
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-4">Edit Account</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Name</label>
                  <input
                    type="text"
                    value={selectedUser.name}
                    onChange={(e) => setSelectedUser({ ...selectedUser, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Email</label>
                  <input
                    type="email"
                    value={selectedUser.email}
                    onChange={(e) => setSelectedUser({ ...selectedUser, email: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Role</label>
                  <select
                    value={selectedUser.role}
                    onChange={(e) => setSelectedUser({ ...selectedUser, role: e.target.value as 'Department Admin' | 'Staff' })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="Staff">Staff</option>
                    <option value="Department Admin">Department Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Department</label>
                  <select
                    value={selectedUser.department}
                    onChange={(e) => setSelectedUser({ ...selectedUser, department: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="">Select Department</option>
                    {departments.map((dept) => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Employee ID</label>
                  <input
                    type="text"
                    value={selectedUser.employeeId || ''}
                    onChange={(e) => setSelectedUser({ ...selectedUser, employeeId: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    placeholder="D-2026-XXX"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Phone</label>
                  <input
                    type="text"
                    value={selectedUser.phone || ''}
                    onChange={(e) => setSelectedUser({ ...selectedUser, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    placeholder="+63 9XX XXX XXXX"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Position</label>
                  <input
                    type="text"
                    value={selectedUser.position || ''}
                    onChange={(e) => setSelectedUser({ ...selectedUser, position: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    placeholder="e.g., Dean, Staff, etc."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Status</label>
                  <select
                    value={selectedUser.status}
                    onChange={(e) => setSelectedUser({ ...selectedUser, status: e.target.value as 'Active' | 'Inactive' | 'Deactivated' })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Deactivated">Deactivated</option>
                  </select>
                </div>
                <div className="flex gap-2 pt-4">
                  <button
                    type="button"
                    onClick={handleUpdateUser}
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
