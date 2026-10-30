import { motion } from 'framer-motion'
import { useMemo, useState } from 'react'
import {
  UserPlus,
  Search,
  Pencil,
  Trash2,
  X,
  Eye,
  EyeOff,
} from 'lucide-react'

import { useSuperAdmin } from '../../context/SuperAdminContext'

type UserRole = 'Department Admin' | 'Staff'
type UserStatus = 'Active' | 'Inactive' | 'Deactivated'

interface NewUserForm {
  name: string
  email: string
  role: UserRole
  department: string
  status: UserStatus
  employeeId: string
  phone: string
  position: string
  password: string
}

const EMPTY_FORM: NewUserForm = {
  name: '',
  email: '',
  role: 'Staff',
  department: '',
  status: 'Active',
  employeeId: '',
  phone: '',
  position: '',
  password: '',
}

const DEPARTMENTS = [
  'ALUMNI Office',
  'College of Arts/Education',
  'CEA (College of Engineering)',
  'CCS(College of Computer Studies)',
  'CBE',
  'COA',
  'Executive Office',
  'Graduate School',
  'ITSO',
  'LIBRARY',
  'CLINIC(MEDICAL/DENTAL)',
  'Math and Physics',
]

export default function UserManagement() {
  const {
    users,
    addUser,
    updateUser,
    deleteUser,
  } = useSuperAdmin()

  const [search, setSearch] = useState('')

  const [roleFilter, setRoleFilter] = useState<
    'All' | UserRole
  >('All')

  const [statusFilter, setStatusFilter] = useState<
    'All' | UserStatus
  >('All')

  const [showModal, setShowModal] = useState(false)

  const [editingId, setEditingId] =
    useState<string | null>(null)

  const [showPassword, setShowPassword] =
    useState(false)

  const [newUser, setNewUser] =
    useState<NewUserForm>(EMPTY_FORM)

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase()

    return users.filter((user) => {
      const employeeId = user.employeeId ?? ''
      const phone = user.phone ?? ''
      const position = user.position ?? ''

      const matchesSearch =
        !query ||
        user.name.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        user.department.toLowerCase().includes(query) ||
        employeeId.toLowerCase().includes(query) ||
        phone.toLowerCase().includes(query) ||
        position.toLowerCase().includes(query)

      const matchesRole =
        roleFilter === 'All' ||
        user.role === roleFilter

      const matchesStatus =
        statusFilter === 'All' ||
        user.status === statusFilter

      return (
        matchesSearch &&
        matchesRole &&
        matchesStatus
      )
    })
  }, [
    users,
    search,
    roleFilter,
    statusFilter,
  ])

  const openCreateModal = () => {
    setEditingId(null)
    setNewUser(EMPTY_FORM)
    setShowPassword(false)
    setShowModal(true)
  }

  const openEditModal = (
    user: (typeof users)[number]
  ) => {
    setEditingId(user.id)
    setShowPassword(false)

    setNewUser({
      name: user.name,
      email: user.email,

      role:
        user.role === 'Department Admin'
          ? 'Department Admin'
          : 'Staff',

      department: user.department,

      status:
        user.status === 'Deactivated'
          ? 'Deactivated'
          : user.status === 'Inactive'
            ? 'Inactive'
            : 'Active',

      employeeId: user.employeeId ?? '',
      phone: user.phone ?? '',
      position: user.position ?? '',
      password: '',
    })

    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingId(null)
    setNewUser(EMPTY_FORM)
    setShowPassword(false)
  }

  const handleChange = (
    field: keyof NewUserForm,
    value: string
  ) => {
    setNewUser((current) => ({
      ...current,
      [field]: value,
    }))
  }

  const handleSubmit = async () => {
    if (!newUser.name.trim()) {
      alert('Please enter the full name.')
      return
    }

    if (!newUser.email.trim()) {
      alert('Please enter the email address.')
      return
    }

    if (!newUser.department.trim()) {
      alert('Please select a department.')
      return
    }

    if (!newUser.employeeId.trim()) {
      alert('Please enter the employee ID.')
      return
    }

    if (
      !editingId &&
      !newUser.password.trim()
    ) {
      alert('Please enter a password.')
      return
    }

    try {
      if (editingId) {
        await updateUser(editingId, {
          name: newUser.name,
          email: newUser.email,
          role: newUser.role,
          department: newUser.department,
          status: newUser.status,
          employeeId: newUser.employeeId,
          phone: newUser.phone,
          position: newUser.position,
        })

        closeModal()
        return
      }

      const databaseRole =
        newUser.role === 'Department Admin'
          ? 'admin'
          : 'staff'

      await addUser({
        fullName: newUser.name,
        email: newUser.email,
        password: newUser.password,
        role: databaseRole,
        department: newUser.department,
        employeeId: newUser.employeeId,
        phone: newUser.phone,
        position: newUser.position,
      })

      closeModal()
    } catch (error) {
      console.error(
        'User save failed:',
        error
      )

      const message =
        error instanceof Error
          ? error.message
          : 'Unable to save the user.'

      alert(message)
    }
  }

  const handleDelete = async (
    id: string,
    name: string
  ) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${name}?`
    )

    if (!confirmed) {
      return
    }

    try {
      await deleteUser(id)
    } catch (error) {
      console.error(
        'User deletion failed:',
        error
      )

      const message =
        error instanceof Error
          ? error.message
          : 'Unable to delete the user.'

      alert(message)
    }
  }

  return (
    <>
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial={{
            opacity: 0,
            y: 12,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            duration: 0.5,
          }}
          className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
        >
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              User Management
            </h1>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Manage Department Admin and Staff
              accounts.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition-all duration-300 hover:bg-blue-700"
          >
            <UserPlus size={18} />
            Add User
          </button>
        </motion.div>

        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors duration-300 dark:border-slate-800 dark:bg-slate-900">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_180px_180px]">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500"
              />

              <input
                type="text"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search users..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm text-slate-900 outline-none transition-colors duration-300 placeholder:text-slate-400 focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(event) =>
                setRoleFilter(
                  event.target.value as
                    | 'All'
                    | UserRole
                )
              }
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-900 outline-none transition-colors duration-300 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              <option value="All">
                All Roles
              </option>

              <option value="Department Admin">
                Department Admin
              </option>

              <option value="Staff">
                Staff
              </option>
            </select>

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(
                  event.target.value as
                    | 'All'
                    | UserStatus
                )
              }
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-900 outline-none transition-colors duration-300 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              <option value="All">
                All Status
              </option>

              <option value="Active">
                Active
              </option>

              <option value="Inactive">
                Inactive
              </option>

              <option value="Deactivated">
                Deactivated
              </option>
            </select>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-colors duration-300 dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/70">
                <tr>
                  <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider">
                    User
                  </th>

                  <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider">
                    Role
                  </th>

                  <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider">
                    Department
                  </th>

                  <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider">
                    Employee ID
                  </th>

                  <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider">
                    Status
                  </th>

                  <th className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredUsers.map((user) => (
                  <tr
                    key={user.id}
                    className="transition-colors duration-300 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <td className="px-5 py-4">
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {user.name}
                        </div>

                        <div className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                          {user.email}
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                          user.role ===
                          'Department Admin'
                            ? 'bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300'
                            : 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                        }`}
                      >
                        {user.role}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-700 dark:text-slate-300">
                      {user.department}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-700 dark:text-slate-300">
                      {user.employeeId ?? '—'}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                          user.status ===
                          'Active'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                            : user.status ===
                                'Deactivated'
                              ? 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300'
                              : 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
                        }`}
                      >
                        {user.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            openEditModal(user)
                          }
                          className="rounded-lg p-2 text-slate-500 transition-colors duration-300 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                          title="Edit user"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleDelete(
                              user.id,
                              user.name
                            )
                          }
                          className="rounded-lg p-2 text-red-500 transition-colors duration-300 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
                          title="Delete user"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredUsers.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-12 text-center text-sm text-slate-500 dark:text-slate-400"
                    >
                      No users found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <motion.div
            initial={{
              opacity: 0,
              scale: 0.97,
              y: 10,
            }}
            animate={{
              opacity: 1,
              scale: 1,
              y: 0,
            }}
            transition={{
              duration: 0.3,
            }}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-5 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  {editingId
                    ? 'Edit User'
                    : 'Create User'}
                </h2>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {editingId
                    ? 'Update the user account information.'
                    : 'Create a new Department Admin or Staff account.'}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="rounded-lg p-2 transition-colors duration-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-5 p-6 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-semibold">
                  Full Name
                </label>

                <input
                  type="text"
                  value={newUser.name}
                  onChange={(event) =>
                    handleChange(
                      'name',
                      event.target.value
                    )
                  }
                  placeholder="Enter full name"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition-colors duration-300 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Email
                </label>

                <input
                  type="email"
                  value={newUser.email}
                  onChange={(event) =>
                    handleChange(
                      'email',
                      event.target.value
                    )
                  }
                  placeholder="user@tip.edu.ph"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition-colors duration-300 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Employee ID
                </label>

                <input
                  type="text"
                  value={newUser.employeeId}
                  onChange={(event) =>
                    handleChange(
                      'employeeId',
                      event.target.value
                    )
                  }
                  placeholder="TIP-EMP-001"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition-colors duration-300 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Role
                </label>

                <select
                  value={newUser.role}
                  onChange={(event) =>
                    handleChange(
                      'role',
                      event.target.value
                    )
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition-colors duration-300 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="Staff">
                    Staff
                  </option>

                  <option value="Department Admin">
                    Department Admin
                  </option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Status
                </label>

                <select
                  value={newUser.status}
                  onChange={(event) =>
                    handleChange(
                      'status',
                      event.target.value
                    )
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition-colors duration-300 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="Active">
                    Active
                  </option>

                  <option value="Inactive">
                    Inactive
                  </option>

                  <option value="Deactivated">
                    Deactivated
                  </option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-semibold">
                  Department
                </label>

                <select
                  value={newUser.department}
                  onChange={(event) =>
                    handleChange(
                      'department',
                      event.target.value
                    )
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition-colors duration-300 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="">
                    Select department
                  </option>

                  {DEPARTMENTS.map(
                    (department) => (
                      <option
                        key={department}
                        value={department}
                      >
                        {department}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Position
                </label>

                <input
                  type="text"
                  value={newUser.position}
                  onChange={(event) =>
                    handleChange(
                      'position',
                      event.target.value
                    )
                  }
                  placeholder="Position"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition-colors duration-300 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Phone
                </label>

                <input
                  type="text"
                  value={newUser.phone}
                  onChange={(event) =>
                    handleChange(
                      'phone',
                      event.target.value
                    )
                  }
                  placeholder="09XXXXXXXXX"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition-colors duration-300 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
                />
              </div>

              {!editingId && (
                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-semibold">
                    Password
                  </label>

                  <div className="relative">
                    <input
                      type={
                        showPassword
                          ? 'text'
                          : 'password'
                      }
                      value={newUser.password}
                      onChange={(event) =>
                        handleChange(
                          'password',
                          event.target.value
                        )
                      }
                      placeholder="Enter temporary password"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 pr-12 text-sm text-slate-900 outline-none transition-colors duration-300 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowPassword(
                          (current) =>
                            !current
                        )
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-500 transition-colors duration-300 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                      {showPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-200 px-6 py-5 dark:border-slate-800">
              <button
                type="button"
                onClick={closeModal}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition-colors duration-300 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleSubmit}
                className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition-colors duration-300 hover:bg-blue-700"
              >
                {editingId
                  ? 'Save Changes'
                  : 'Create User'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </>
  )
}