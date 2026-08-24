import { useState } from 'react'
import { Clock, FileText, User, Shield, AlertTriangle, ChevronDown } from 'lucide-react'
import { useAuditLog, type AuditLog } from '../../context/AuditLogContext'
import { useAuthContext } from '../../context/AuthContext'

export default function AuditLogViewer() {
  const { loading, getDepartmentLogs } = useAuditLog()
  const { userProfile } = useAuthContext()
  const [filterCategory, setFilterCategory] = useState<'all' | 'document' | 'user' | 'system' | 'security'>('all')
  const [filterRole, setFilterRole] = useState<'all' | 'admin' | 'staff'>('all')

  const deptId = (userProfile?.department || 'general').toLowerCase().trim()
  const departmentLogs = getDepartmentLogs(deptId)

  const filteredLogs = departmentLogs.filter(log => {
    if (filterCategory !== 'all' && log.category !== filterCategory) return false
    if (filterRole !== 'all' && log.userRole !== filterRole) return false
    return true
  })

  const getCategoryIcon = (category: AuditLog['category']) => {
    switch (category) {
      case 'document': return FileText
      case 'user': return User
      case 'security': return Shield
      case 'system': return AlertTriangle
      default: return Clock
    }
  }

  const getCategoryColor = (category: AuditLog['category']) => {
    switch (category) {
      case 'document': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
      case 'user': return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
      case 'security': return 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300'
      case 'system': return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
      default: return 'bg-slate-100 text-slate-700 dark:bg-slate-900/30 dark:text-slate-300'
    }
  }

  const getRoleBadge = (role: string) => {
    if (role === 'admin' || role === 'Department Admin') {
      return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
    }
    return 'bg-slate-100 text-slate-700 dark:bg-slate-900/30 dark:text-slate-300'
  }

  const formatTimestamp = (timestamp: any) => {
    if (!timestamp) return 'Unknown'
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp)
    return date.toLocaleString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-amber-500" />
            <p className="text-sm text-slate-500 dark:text-slate-400">Loading audit logs...</p>
            <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
              Department: {deptId}
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-700">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Audit Log</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {userProfile?.department || 'General'} Department Activity
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Category Filter */}
          <div className="relative">
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value as any)}
              className="appearance-none rounded-lg border border-slate-200 bg-white px-3 py-2 pr-8 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">All Categories</option>
              <option value="document">Documents</option>
              <option value="user">Users</option>
              <option value="security">Security</option>
              <option value="system">System</option>
            </select>
            <ChevronDown className="absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          </div>
          
          {/* Role Filter */}
          <div className="relative">
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value as any)}
              className="appearance-none rounded-lg border border-slate-200 bg-white px-3 py-2 pr-8 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">All Roles</option>
              <option value="admin">Admins</option>
              <option value="staff">Staff</option>
            </select>
            <ChevronDown className="absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          </div>
        </div>
      </div>

      {/* Log Entries */}
      <div className="max-h-[500px] overflow-y-auto">
        {filteredLogs.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <Clock className="mx-auto mb-4 h-12 w-12 text-slate-300 dark:text-slate-600" />
            <p className="text-sm text-slate-500 dark:text-slate-400">No audit logs found</p>
            <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
              Total logs: {departmentLogs.length} • Filtered: {filteredLogs.length}
            </p>
            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
              Department: {deptId}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredLogs.map((log) => {
              const CategoryIcon = getCategoryIcon(log.category)
              return (
                <div key={log.id} className="px-6 py-4 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <div className="flex items-start gap-4">
                    {/* Category Icon */}
                    <div className={`mt-0.5 rounded-lg p-2 ${getCategoryColor(log.category)}`}>
                      <CategoryIcon className="h-4 w-4" />
                    </div>
                    
                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <p className="text-sm font-medium text-slate-900 dark:text-white">
                            {log.action}
                          </p>
                          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                            {log.details}
                          </p>
                          {log.documentName && (
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-500">
                              Document: {log.documentName}
                            </p>
                          )}
                        </div>
                        <span className={`shrink-0 rounded-full px-2 py-1 text-xs font-medium ${getRoleBadge(log.userRole)}`}>
                          {log.userRole === 'Department Admin' ? 'Admin' : log.userRole}
                        </span>
                      </div>
                      
                      {/* Footer */}
                      <div className="mt-2 flex items-center gap-4 text-xs text-slate-500 dark:text-slate-500">
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {log.userName}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatTimestamp(log.timestamp)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
