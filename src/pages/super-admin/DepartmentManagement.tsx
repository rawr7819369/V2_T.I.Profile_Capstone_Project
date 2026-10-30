import { motion } from 'framer-motion'
import {
  Building2,
  Plus,
  Search,
  Edit,
  X,
  CheckCircle2,
  XCircle,
  Eye,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  useSuperAdmin,
  type DepartmentAssignment,
} from '../../context/SuperAdminContext'

const DEPARTMENTS = [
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
  'Math and Physics',
]

type AssignmentStatus = 'Active' | 'Inactive'

interface AssignmentForm {
  requestingDepartment: string
  targetDepartment: string
  permission: 'view'
  status: AssignmentStatus
}

function normalizeStatus(
  value: unknown
): AssignmentStatus {
  const status = String(value ?? '')
    .trim()
    .toLowerCase()

  if (
    status === 'inactive' ||
    status === 'deactivated' ||
    status === 'disabled'
  ) {
    return 'Inactive'
  }

  return 'Active'
}

function normalizeAssignment(
  assignment: DepartmentAssignment
): DepartmentAssignment {
  return {
    ...assignment,
    requestingDepartment:
      assignment.requestingDepartment ?? '',
    targetDepartment:
      assignment.targetDepartment ?? '',
    permission: 'view',
    status: normalizeStatus(
      assignment.status
    ),
    createdBy: assignment.createdBy ?? '',
    createdAt: assignment.createdAt ?? '',
    updatedAt: assignment.updatedAt ?? '',
  }
}

export default function DepartmentManagementPage() {
  const navigate = useNavigate()

  const {
    departmentAssignments,
    addDepartmentAssignment,
    updateDepartmentAssignment,
    loading,
  } = useSuperAdmin()

  const [searchTerm, setSearchTerm] = useState('')

  const [showCreateModal, setShowCreateModal] =
    useState(false)

  const [showEditModal, setShowEditModal] =
    useState(false)

  const [selectedAssignment, setSelectedAssignment] =
    useState<DepartmentAssignment | null>(null)

  const [isSaving, setIsSaving] =
    useState(false)

  const [isRevoking, setIsRevoking] =
    useState<string | null>(null)

  const [newAssignment, setNewAssignment] =
    useState<AssignmentForm>({
      requestingDepartment: '',
      targetDepartment: '',
      permission: 'view',
      status: 'Active',
    })

  /*
   * Normalize the records before rendering.
   *
   * This prevents the page from crashing if an older
   * database record contains lowercase status values
   * such as "active" or "inactive".
   */
  const normalizedAssignments = useMemo(() => {
    if (!Array.isArray(departmentAssignments)) {
      return []
    }

    return departmentAssignments.map(
      normalizeAssignment
    )
  }, [departmentAssignments])

  const filteredAssignments = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()

    if (!query) {
      return normalizedAssignments
    }

    return normalizedAssignments.filter(
      (assignment) => {
        return (
          assignment.requestingDepartment
            .toLowerCase()
            .includes(query) ||
          assignment.targetDepartment
            .toLowerCase()
            .includes(query) ||
          assignment.permission
            .toLowerCase()
            .includes(query) ||
          assignment.status
            .toLowerCase()
            .includes(query)
        )
      }
    )
  }, [
    normalizedAssignments,
    searchTerm,
  ])

  const activeAccessCount =
    normalizedAssignments.filter(
      (assignment) =>
        assignment.status === 'Active'
    ).length

  const inactiveAccessCount =
    normalizedAssignments.filter(
      (assignment) =>
        assignment.status === 'Inactive'
    ).length

  const uniqueDepartments = useMemo(() => {
    const departments = new Set<string>()

    normalizedAssignments.forEach(
      (assignment) => {
        if (
          assignment.requestingDepartment
        ) {
          departments.add(
            assignment.requestingDepartment
          )
        }

        if (assignment.targetDepartment) {
          departments.add(
            assignment.targetDepartment
          )
        }
      }
    )

    return departments.size
  }, [normalizedAssignments])

  const resetCreateForm = () => {
    setNewAssignment({
      requestingDepartment: '',
      targetDepartment: '',
      permission: 'view',
      status: 'Active',
    })
  }

  const closeCreateModal = () => {
    if (isSaving) return

    setShowCreateModal(false)
    resetCreateForm()
  }

  const closeEditModal = () => {
    if (isSaving) return

    setShowEditModal(false)
    setSelectedAssignment(null)
  }

  const handleOpenCreate = () => {
    resetCreateForm()
    setShowCreateModal(true)
  }

  const handleEditAssignment = (
    assignment: DepartmentAssignment
  ) => {
    setSelectedAssignment(
      normalizeAssignment(assignment)
    )
    setShowEditModal(true)
  }

  const validateDepartments = (
    requestingDepartment: string,
    targetDepartment: string
  ) => {
    if (
      !requestingDepartment ||
      !targetDepartment
    ) {
      alert(
        'Please select both departments.'
      )
      return false
    }

    if (
      requestingDepartment ===
      targetDepartment
    ) {
      alert(
        'The requesting department and target department must be different.'
      )
      return false
    }

    return true
  }

  const handleCreate = async () => {
    const requestingDepartment =
      newAssignment.requestingDepartment.trim()

    const targetDepartment =
      newAssignment.targetDepartment.trim()

    if (
      !validateDepartments(
        requestingDepartment,
        targetDepartment
      )
    ) {
      return
    }

    /*
     * Prevent accidentally creating the exact same
     * access rule twice.
     */
    const duplicate =
      normalizedAssignments.some(
        (assignment) =>
          assignment.requestingDepartment ===
            requestingDepartment &&
          assignment.targetDepartment ===
            targetDepartment
      )

    if (duplicate) {
      alert(
        'A department access rule already exists for these departments.'
      )
      return
    }

    try {
      setIsSaving(true)

      await addDepartmentAssignment({
        requestingDepartment,
        targetDepartment,
        permission: 'view',
        status: newAssignment.status,
      })

      resetCreateForm()
      setShowCreateModal(false)

      alert(
        'Department access granted successfully.'
      )
    } catch (error) {
      console.error(
        'Error creating department access:',
        error
      )

      alert(
        error instanceof Error
          ? error.message
          : 'Failed to grant department access.'
      )
    } finally {
      setIsSaving(false)
    }
  }

  const handleUpdate = async () => {
    if (!selectedAssignment) return

    const requestingDepartment =
      selectedAssignment.requestingDepartment.trim()

    const targetDepartment =
      selectedAssignment.targetDepartment.trim()

    if (
      !validateDepartments(
        requestingDepartment,
        targetDepartment
      )
    ) {
      return
    }

    const duplicate =
      normalizedAssignments.some(
        (assignment) =>
          assignment.id !==
            selectedAssignment.id &&
          assignment.requestingDepartment ===
            requestingDepartment &&
          assignment.targetDepartment ===
            targetDepartment
      )

    if (duplicate) {
      alert(
        'Another department access rule already exists for these departments.'
      )
      return
    }

    try {
      setIsSaving(true)

      await updateDepartmentAssignment(
        selectedAssignment.id,
        {
          requestingDepartment,
          targetDepartment,
          permission: 'view',
          status: normalizeStatus(
            selectedAssignment.status
          ),
        }
      )

      setShowEditModal(false)
      setSelectedAssignment(null)

      alert(
        'Department access updated successfully.'
      )
    } catch (error) {
      console.error(
        'Error updating department access:',
        error
      )

      alert(
        error instanceof Error
          ? error.message
          : 'Failed to update department access.'
      )
    } finally {
      setIsSaving(false)
    }
  }

  const handleRevoke = async (
    assignmentId: string
  ) => {
    const assignment =
      normalizedAssignments.find(
        (item) =>
          item.id === assignmentId
      )

    if (!assignment) return

    if (assignment.status === 'Inactive') {
      alert(
        'This department access is already inactive.'
      )
      return
    }

    const confirmed = window.confirm(
      `Revoke department access?\n\n${assignment.requestingDepartment} → ${assignment.targetDepartment}\n\nThe access record will be preserved and marked as Inactive.`
    )

    if (!confirmed) return

    try {
      setIsRevoking(assignmentId)

      /*
       * Do NOT delete the database row.
       *
       * Department access history should remain
       * available. We update the existing record
       * to Inactive instead.
       */
      await updateDepartmentAssignment(
        assignmentId,
        {
          status: 'Inactive',
        }
      )

      alert(
        'Department access revoked successfully.'
      )
    } catch (error) {
      console.error(
        'Error revoking department access:',
        error
      )

      alert(
        error instanceof Error
          ? error.message
          : 'Failed to revoke department access.'
      )
    } finally {
      setIsRevoking(null)
    }
  }

  const selectClassName =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100'

  return (
    <>
      <motion.div
        initial={{
          opacity: 0,
          y: 16,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        transition={{
          duration: 0.35,
        }}
        className="mx-auto max-w-7xl space-y-6"
      >
        {/* HEADER */}
        <section className="overflow-hidden rounded-[32px] border border-slate-200/80 bg-white/70 p-5 shadow-[0_30px_90px_-30px_rgba(15,23,42,0.24)] backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                <button
                  type="button"
                  onClick={() =>
                    navigate('/super-admin')
                  }
                  className="transition hover:text-blue-600 dark:hover:text-blue-400"
                >
                  Super Admin
                </button>

                <span>/</span>

                <span>
                  Department Access
                </span>
              </div>

              <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">
                Department Access Management
              </h1>

              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Control which departments can
                view documents belonging to other
                departments.
              </p>
            </div>

            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              <Plus size={18} />
              Grant Department Access
            </button>
          </div>
        </section>

        {/* STATISTICS */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Access Rules"
            value={
              normalizedAssignments.length
            }
            icon={<Building2 size={22} />}
            iconClassName="bg-blue-100 text-blue-600 dark:bg-blue-400/10 dark:text-blue-400"
          />

          <StatCard
            title="Active Access"
            value={activeAccessCount}
            valueClassName="text-green-600 dark:text-green-400"
            icon={
              <CheckCircle2 size={22} />
            }
            iconClassName="bg-green-100 text-green-600 dark:bg-green-400/10 dark:text-green-400"
          />

          <StatCard
            title="Revoked Access"
            value={inactiveAccessCount}
            valueClassName="text-red-600 dark:text-red-400"
            icon={<XCircle size={22} />}
            iconClassName="bg-red-100 text-red-600 dark:bg-red-400/10 dark:text-red-400"
          />

          <StatCard
            title="Departments Involved"
            value={uniqueDepartments}
            icon={<Building2 size={22} />}
            iconClassName="bg-purple-100 text-purple-600 dark:bg-purple-400/10 dark:text-purple-400"
          />
        </section>

        {/* INFORMATION */}
        <section className="rounded-2xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-900/50 dark:bg-blue-950/30">
          <div className="flex gap-3">
            <Eye
              className="mt-0.5 shrink-0 text-blue-600 dark:text-blue-400"
              size={20}
            />

            <div>
              <h3 className="font-semibold text-blue-900 dark:text-blue-300">
                View Documents Only
              </h3>

              <p className="mt-1 text-sm text-blue-800 dark:text-blue-400">
                Department Access allows one
                department to view documents
                belonging to another department. It
                does not grant permission to edit,
                approve, delete, or manage those
                documents.
              </p>
            </div>
          </div>
        </section>

        {/* SEARCH */}
        <section className="rounded-2xl border border-slate-200/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
          <div className="relative">
            <Search
              size={18}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={searchTerm}
              onChange={(event) =>
                setSearchTerm(
                  event.target.value
                )
              }
              placeholder="Search by department, permission, or status..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        </section>

        {/* TABLE */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white/70 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px]">
              <thead className="border-b border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-800/50">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">
                    From Department
                  </th>

                  <th className="px-4 py-3 text-center text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Access
                  </th>

                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">
                    To Department
                  </th>

                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Permission
                  </th>

                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Status
                  </th>

                  <th className="px-4 py-3 text-right text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-14 text-center"
                    >
                      <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600 dark:border-slate-700 dark:border-t-blue-400" />

                      <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                        Loading department
                        access...
                      </p>
                    </td>
                  </tr>
                ) : filteredAssignments.length >
                  0 ? (
                  filteredAssignments.map(
                    (assignment) => (
                      <tr
                        key={assignment.id}
                        className="transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      >
                        <td className="px-4 py-4 text-sm font-medium text-slate-900 dark:text-slate-100">
                          {
                            assignment.requestingDepartment
                          }
                        </td>

                        <td className="px-4 py-4 text-center text-lg font-medium text-slate-400">
                          →
                        </td>

                        <td className="px-4 py-4 text-sm font-medium text-slate-900 dark:text-slate-100">
                          {
                            assignment.targetDepartment
                          }
                        </td>

                        <td className="px-4 py-4">
                          <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-1 text-xs font-medium capitalize text-blue-700 dark:bg-blue-400/10 dark:text-blue-300">
                            <Eye size={13} />
                            View
                          </span>
                        </td>

                        <td className="px-4 py-4">
                          {assignment.status ===
                          'Active' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-700 dark:bg-green-400/10 dark:text-green-300">
                              <CheckCircle2
                                size={13}
                              />
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-xs font-medium text-red-700 dark:bg-red-400/10 dark:text-red-300">
                              <XCircle
                                size={13}
                              />
                              Inactive
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                handleEditAssignment(
                                  assignment
                                )
                              }
                              title="Edit Department Access"
                              className="rounded-lg p-2 text-blue-600 transition hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-400/10"
                            >
                              <Edit size={17} />
                            </button>

                            {assignment.status ===
                              'Active' && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleRevoke(
                                    assignment.id
                                  )
                                }
                                disabled={
                                  isRevoking ===
                                  assignment.id
                                }
                                title="Revoke Department Access"
                                className="rounded-lg p-2 text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-400/10"
                              >
                                {isRevoking ===
                                assignment.id ? (
                                  <span className="block h-[17px] w-[17px] animate-spin rounded-full border-2 border-red-300 border-t-red-600" />
                                ) : (
                                  <XCircle
                                    size={17}
                                  />
                                )}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  )
                ) : (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-12 text-center"
                    >
                      <Building2
                        size={40}
                        className="mx-auto text-slate-300 dark:text-slate-700"
                      />

                      <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-300">
                        No department access
                        rules found
                      </p>

                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {searchTerm
                          ? 'Try a different search term.'
                          : "Grant access to allow one department to view another department's documents."}
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </motion.div>

      {/* CREATE MODAL */}
      {showCreateModal && (
        <ModalOverlay>
          <motion.div
            initial={{
              opacity: 0,
              scale: 0.95,
            }}
            animate={{
              opacity: 1,
              scale: 1,
            }}
            className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900"
          >
            <ModalHeader
              title="Grant Department Access"
              description="Allow one department to view documents belonging to another department."
              onClose={closeCreateModal}
            />

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6">
              <DepartmentSelect
                label="From Department"
                value={
                  newAssignment.requestingDepartment
                }
                onChange={(value) =>
                  setNewAssignment(
                    (current) => ({
                      ...current,
                      requestingDepartment:
                        value,
                    })
                  )
                }
                description="The department receiving access."
                selectClassName={
                  selectClassName
                }
              />

              <DepartmentSelect
                label="Access To Department"
                value={
                  newAssignment.targetDepartment
                }
                onChange={(value) =>
                  setNewAssignment(
                    (current) => ({
                      ...current,
                      targetDepartment: value,
                    })
                  )
                }
                description="The department whose documents can be viewed."
                selectClassName={
                  selectClassName
                }
              />

              <PermissionField
                selectClassName={
                  selectClassName
                }
              />

              <StatusSelect
                value={newAssignment.status}
                onChange={(value) =>
                  setNewAssignment(
                    (current) => ({
                      ...current,
                      status: value,
                    })
                  )
                }
                selectClassName={
                  selectClassName
                }
              />
            </div>

            <ModalFooter>
              <button
                type="button"
                onClick={closeCreateModal}
                disabled={isSaving}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleCreate}
                disabled={isSaving}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSaving
                  ? 'Saving...'
                  : 'Grant Access'}
              </button>
            </ModalFooter>
          </motion.div>
        </ModalOverlay>
      )}

      {/* EDIT MODAL */}
      {showEditModal &&
        selectedAssignment && (
          <ModalOverlay>
            <motion.div
              initial={{
                opacity: 0,
                scale: 0.95,
              }}
              animate={{
                opacity: 1,
                scale: 1,
              }}
              className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900"
            >
              <ModalHeader
                title="Edit Department Access"
                description="Update the departments or status for this access rule."
                onClose={closeEditModal}
              />

              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6">
                <DepartmentSelect
                  label="From Department"
                  value={
                    selectedAssignment.requestingDepartment
                  }
                  onChange={(value) =>
                    setSelectedAssignment(
                      (current) =>
                        current
                          ? {
                              ...current,
                              requestingDepartment:
                                value,
                            }
                          : current
                    )
                  }
                  selectClassName={
                    selectClassName
                  }
                />

                <DepartmentSelect
                  label="Access To Department"
                  value={
                    selectedAssignment.targetDepartment
                  }
                  onChange={(value) =>
                    setSelectedAssignment(
                      (current) =>
                        current
                          ? {
                              ...current,
                              targetDepartment:
                                value,
                            }
                          : current
                    )
                  }
                  selectClassName={
                    selectClassName
                  }
                />

                <PermissionField
                  selectClassName={
                    selectClassName
                  }
                />

                <StatusSelect
                  value={normalizeStatus(
                    selectedAssignment.status
                  )}
                  onChange={(value) =>
                    setSelectedAssignment(
                      (current) =>
                        current
                          ? {
                              ...current,
                              status: value,
                            }
                          : current
                    )
                  }
                  selectClassName={
                    selectClassName
                  }
                />
              </div>

              <ModalFooter>
                <button
                  type="button"
                  onClick={closeEditModal}
                  disabled={isSaving}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleUpdate}
                  disabled={isSaving}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSaving
                    ? 'Saving...'
                    : 'Update Access'}
                </button>
              </ModalFooter>
            </motion.div>
          </ModalOverlay>
        )}
    </>
  )
}

/* =============================================================
   STAT CARD
   ============================================================= */

interface StatCardProps {
  title: string
  value: number
  icon: React.ReactNode
  iconClassName: string
  valueClassName?: string
}

function StatCard({
  title,
  value,
  icon,
  iconClassName,
  valueClassName = 'text-slate-900 dark:text-slate-100',
}: StatCardProps) {
  return (
    <motion.div
      initial={{
        opacity: 0,
        y: 10,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      className="rounded-2xl border border-slate-200/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {title}
          </p>

          <p
            className={`mt-2 text-2xl font-semibold ${valueClassName}`}
          >
            {value}
          </p>
        </div>

        <div
          className={`rounded-xl p-3 ${iconClassName}`}
        >
          {icon}
        </div>
      </div>
    </motion.div>
  )
}

/* =============================================================
   MODAL OVERLAY
   ============================================================= */

function ModalOverlay({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      {children}
    </div>
  )
}

/* =============================================================
   MODAL HEADER
   ============================================================= */

function ModalHeader({
  title,
  description,
  onClose,
}: {
  title: string
  description: string
  onClose: () => void
}) {
  return (
    <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
      <div>
        <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
          Department Access
        </p>

        <h2 className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-100">
          {title}
        </h2>

        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {description}
        </p>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
      >
        <X size={20} />
      </button>
    </div>
  )
}

/* =============================================================
   MODAL FOOTER
   ============================================================= */

function ModalFooter({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex shrink-0 justify-end gap-3 border-t border-slate-200 px-6 py-4 dark:border-slate-800">
      {children}
    </div>
  )
}

/* =============================================================
   DEPARTMENT SELECT
   ============================================================= */

function DepartmentSelect({
  label,
  value,
  onChange,
  description,
  selectClassName,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  description?: string
  selectClassName: string
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}
      </label>

      <select
        value={value}
        onChange={(event) =>
          onChange(event.target.value)
        }
        className={selectClassName}
      >
        <option value="">
          Select Department
        </option>

        {DEPARTMENTS.map((department) => (
          <option
            key={department}
            value={department}
          >
            {department}
          </option>
        ))}
      </select>

      {description && (
        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          {description}
        </p>
      )}
    </div>
  )
}

/* =============================================================
   PERMISSION FIELD
   ============================================================= */

function PermissionField({
  selectClassName,
}: {
  selectClassName: string
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
        Permission
      </label>

      <select
        value="view"
        disabled
        className={`${selectClassName} cursor-not-allowed opacity-70`}
      >
        <option value="view">
          View Documents
        </option>
      </select>

      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
        Department Access is view-only.
      </p>
    </div>
  )
}

/* =============================================================
   STATUS SELECT
   ============================================================= */

function StatusSelect({
  value,
  onChange,
  selectClassName,
}: {
  value: AssignmentStatus
  onChange: (
    value: AssignmentStatus
  ) => void
  selectClassName: string
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
        Status
      </label>

      <select
        value={value}
        onChange={(event) =>
          onChange(
            event.target
              .value as AssignmentStatus
          )
        }
        className={selectClassName}
      >
        <option value="Active">
          Active
        </option>

        <option value="Inactive">
          Inactive
        </option>
      </select>
    </div>
  )
}