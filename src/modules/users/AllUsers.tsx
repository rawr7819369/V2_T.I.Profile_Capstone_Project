import { useMemo, useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Users, ShieldCheck, Clock3, BadgeCheck, RefreshCcw, UserPlus } from 'lucide-react'
import UserStatsCard from '../../components/users/UserStatsCard'
import UserToolbar from '../../components/users/UserToolbar'
import UserFilters from '../../components/users/UserFilters'
import BulkActionBar from '../../components/users/BulkActionBar'
import UserTable from '../../components/users/UserTable'
import UserDrawer from '../../components/users/UserDrawer'
import EmptyState from '../../components/users/EmptyState'
import CreateUserModal from '../../components/users/CreateUserModal'
import { getAllUsers, getUsersByRole } from '../../firebase/firestore'
import { useAuth } from '../../hooks/useAuth'
import type { FirestoreUser } from '../../types/auth'
import type { LucideIcon } from 'lucide-react'

interface UserTableRow {
  id: number
  name: string
  employeeId: string
  email: string
  department: string
  role: string
  status: string
  lastLogin: string
  createdDate: string
  phone: string
  office: string
  position: string
}

function firestoreUserToRow(u: FirestoreUser, index: number): UserTableRow & FirestoreUser {
  // Convert Timestamp to ISO string for date filtering
  let createdDate = '—'
  if (u.createdAt) {
    try {
      if (typeof u.createdAt === 'object' && 'toDate' in u.createdAt) {
        createdDate = (u.createdAt as any).toDate().toISOString()
      } else if (typeof u.createdAt === 'string') {
        createdDate = u.createdAt
      }
    } catch (error) {
      console.error('Error converting createdAt:', error)
    }
  }
  
  return {
    ...u,
    id: index + 1,
    name: u.fullName,
    employeeId: u.employeeId || '—',
    email: u.email,
    department: u.department || '—',
    role: u.role,
    status: u.status,
    lastLogin: '—',
    createdDate,
    phone: u.phone || '—',
    office: u.officeLocation || '—',
    position: u.position || '—',
  }
}

const stats = [
  { title: 'Total Users', value: 0, description: 'Institution-wide accounts', icon: Users as LucideIcon, accent: 'bg-amber-100 text-amber-700', filter: 'reset' as const },
  { title: 'Super Admin', value: 0, description: 'Full system control', icon: ShieldCheck as LucideIcon, accent: 'bg-emerald-100 text-emerald-700', filter: 'role' as const, filterValue: 'super-admin' },
  { title: 'Suspended Users', value: 0, description: 'Pending review', icon: Clock3 as LucideIcon, accent: 'bg-rose-100 text-rose-700', filter: 'status' as const, filterValue: 'suspended' },
  { title: 'Admins', value: 0, description: 'Department management', icon: BadgeCheck as LucideIcon, accent: 'bg-sky-100 text-sky-700', filter: 'role' as const, filterValue: 'admin' },
  { title: 'Staff Members', value: 0, description: 'Operational roles', icon: Users as LucideIcon, accent: 'bg-violet-100 text-violet-700', filter: 'role' as const, filterValue: 'staff' },
  { title: 'Locked Accounts', value: 0, description: 'Security lockout', icon: ShieldCheck as LucideIcon, accent: 'bg-amber-100 text-amber-700', filter: 'status' as const, filterValue: 'locked' },
]

export default function AllUsers() {
  const { userProfile } = useAuth()
  const [users, setUsers] = useState<FirestoreUser[]>([])
  const [loadingUsers, setLoadingUsers] = useState(true)
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [searchValue, setSearchValue] = useState('')
  const [role, setRole] = useState('all')
  const [department, setDepartment] = useState('all')
  const [status, setStatus] = useState('all')
  const [accountType, setAccountType] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [selectedUser, setSelectedUser] = useState<(UserTableRow & FirestoreUser) | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [showPalette, setShowPalette] = useState(false)

  const loadUsers = useCallback(async () => {
    setLoadingUsers(true)
    try {
      let fetched: FirestoreUser[] = []
      if (userProfile?.role === 'super-admin') {
        fetched = await getAllUsers()
      } else if (userProfile?.role === 'admin') {
        // Admin can only see staff
        fetched = await getUsersByRole('staff')
      }
      setUsers(fetched)
    } catch {
      setUsers([])
    } finally {
      setLoadingUsers(false)
    }
  }, [userProfile?.role])

  useEffect(() => {
    loadUsers()
  }, [loadUsers])

  const tableRows = useMemo(() => users.map((u, i) => firestoreUserToRow(u, i)), [users])

  const liveStats = useMemo(() => stats.map((s) => {
    if (s.filter === 'reset') return { ...s, value: users.length }
    if (s.filter === 'role') return { ...s, value: users.filter((u) => u.role === s.filterValue).length }
    if (s.filter === 'status') return { ...s, value: users.filter((u) => u.status === s.filterValue).length }
    return s
  }), [users])

  const filteredUsers = useMemo(() => {
    return tableRows.filter((user) => {
      const matchesSearch = [user.name, user.email, user.employeeId, user.department, user.role].some(
        (field) => field.toLowerCase().includes(searchValue.toLowerCase())
      )
      const matchesRole = role === 'all' || user.role === role
      const matchesDepartment = department === 'all' || user.department === department
      const matchesStatus = status === 'all' || user.status === status
      const matchesAccountType = accountType === 'all' || user.role.includes(accountType)
      
      // Date filtering
      let matchesDateRange = true
      if (dateFrom || dateTo) {
        const userDate = user.createdDate && user.createdDate !== '—' ? new Date(user.createdDate) : new Date()
        if (dateFrom) {
          const fromDate = new Date(dateFrom)
          matchesDateRange = matchesDateRange && userDate >= fromDate
        }
        if (dateTo) {
          const toDate = new Date(dateTo)
          toDate.setHours(23, 59, 59, 999) // End of the day
          matchesDateRange = matchesDateRange && userDate <= toDate
        }
      }
      
      return matchesSearch && matchesRole && matchesDepartment && matchesStatus && matchesAccountType && matchesDateRange
    })
  }, [tableRows, searchValue, role, department, status, accountType, dateFrom, dateTo])

  const toggleSelect = (id: number) => {
    setSelectedIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  }

  const handleStatsClick = (filter: string, filterValue?: string) => {
    if (filter === 'reset') { setRole('all'); setDepartment('all'); setStatus('all'); setAccountType('all'); setDateFrom(''); setDateTo(''); return }
    if (filter === 'role' && filterValue) { setRole(filterValue); setDepartment('all'); setStatus('all'); setAccountType('all'); setDateFrom(''); setDateTo(''); return }
    if (filter === 'status' && filterValue) { setStatus(filterValue); setRole('all'); setDepartment('all'); setAccountType('all'); setDateFrom(''); setDateTo('') }
  }

  const openUser = (user: UserTableRow) => {
    const fullUser = tableRows.find((item) => item.id === user.id)
    if (fullUser) { setSelectedUser(fullUser); setDrawerOpen(true) }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }} className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {liveStats.map((stat) => (
          <UserStatsCard key={stat.title} {...stat} onClick={() => handleStatsClick(stat.filter, stat.filterValue)} />
        ))}
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex-1">
          <UserToolbar searchValue={searchValue} onSearchChange={setSearchValue} onOpenFilters={() => setShowFilters((v) => !v)} onOpenCommandPalette={() => setShowPalette(true)} />
        </div>
        <button
          type="button"
          id="create-user-btn"
          onClick={() => setCreateModalOpen(true)}
          className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
        >
          <UserPlus className="h-4 w-4" />
          Add User
        </button>
      </div>

      {showFilters && (
        <UserFilters 
          role={role} 
          department={department} 
          status={status} 
          accountType={accountType} 
          dateFrom={dateFrom} 
          dateTo={dateTo}
          onRoleChange={setRole} 
          onDepartmentChange={setDepartment} 
          onStatusChange={setStatus} 
          onAccountTypeChange={setAccountType}
          onDateFromChange={setDateFrom}
          onDateToChange={setDateTo}
        />
      )}

      {selectedIds.length > 0 && (
        <BulkActionBar selectedCount={selectedIds.length} onActivate={() => {}} onSuspend={() => {}} onDelete={() => {}} onAssignRole={() => {}} onAssignDepartment={() => {}} onExport={() => {}} />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-slate-200/80 bg-white/80 px-4 py-3 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
        <div>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">User Directory</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">{loadingUsers ? 'Loading...' : `${filteredUsers.length} matching accounts`}</p>
        </div>
        <button type="button" onClick={loadUsers} className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
          <RefreshCcw size={15} /> Refresh
        </button>
      </div>

      {loadingUsers ? (
        <div className="flex items-center justify-center rounded-[24px] border border-slate-200 bg-white/70 py-16 dark:border-slate-700 dark:bg-slate-900/70">
          <p className="text-sm text-slate-500 dark:text-slate-400">Loading users from Firestore...</p>
        </div>
      ) : filteredUsers.length > 0 ? (
        <UserTable users={filteredUsers} selectedIds={selectedIds} onToggleSelect={toggleSelect} onOpenUser={openUser} />
      ) : (
        <EmptyState title="No users found" description="Your current filter set returned no matches. Adjust the search or reset the filters to continue." />
      )}

      <UserDrawer user={selectedUser} open={drawerOpen} onClose={() => setDrawerOpen(false)} />

      <CreateUserModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onCreated={loadUsers}
      />

      {showPalette && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/40 p-4" onClick={() => setShowPalette(false)}>
          <div className="w-full max-w-xl rounded-[28px] border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900" onClick={(event) => event.stopPropagation()}>
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-400">Command palette</p>
            <h3 className="mt-2 text-xl font-semibold text-slate-900 dark:text-slate-100">Find users, actions, or reports</h3>
            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">Search users by name, email, or department</div>
          </div>
        </div>
      )}
    </motion.div>
  )
}
