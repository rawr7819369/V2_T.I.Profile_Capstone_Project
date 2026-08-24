import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Download, RefreshCw } from 'lucide-react'
import Sidebar from '../../components/super-admin/Sidebar'
import Topbar from '../../components/super-admin/Topbar'
import { useSuperAdmin } from '../../context/SuperAdminContext'

export default function AuditLogPage() {
  const navigate = useNavigate()
  const { auditLogs, refreshData } = useSuperAdmin()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('theme-mode')
    return saved ? JSON.parse(saved) : false
  })
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')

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

  const categories = ['All', 'Account Creation', 'Account Deactivation', 'Credential Reset', 'Department Assignment', 'System Settings', 'Document Submission', 'Document Approval', 'Document Rejection']

  const filteredLogs = auditLogs.filter((log) => {
    const matchesSearch = !searchTerm || 
      log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.actor.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.target.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = categoryFilter === 'All' || log.category === categoryFilter
    return matchesSearch && matchesCategory
  })

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Account Creation':
        return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300'
      case 'Account Deactivation':
        return 'bg-red-100 text-red-700 dark:bg-red-400/15 dark:text-red-300'
      case 'Credential Reset':
        return 'bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300'
      case 'Department Assignment':
        return 'bg-blue-100 text-blue-700 dark:bg-blue-400/15 dark:text-blue-300'
      case 'System Settings':
        return 'bg-purple-100 text-purple-700 dark:bg-purple-400/15 dark:text-purple-300'
      case 'Document Submission':
        return 'bg-cyan-100 text-cyan-700 dark:bg-cyan-400/15 dark:text-cyan-300'
      case 'Document Approval':
        return 'bg-green-100 text-green-700 dark:bg-green-400/15 dark:text-green-300'
      case 'Document Rejection':
        return 'bg-orange-100 text-orange-700 dark:bg-orange-400/15 dark:text-orange-300'
      default:
        return 'bg-slate-100 text-slate-700 dark:bg-slate-400/15 dark:text-slate-300'
    }
  }

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp)
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    })
  }

  const handleExport = () => {
    const csvContent = [
      ['Action', 'Actor', 'Target', 'Timestamp', 'Category'],
      ...filteredLogs.map(log => [log.action, log.actor, log.target, formatTimestamp(log.timestamp), log.category])
    ].map(row => row.join(',')).join('\n')
    
    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `audit_log_${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  const handleRefresh = async () => {
    try {
      await refreshData()
    } catch (error) {
      console.error('Error refreshing data:', error)
      alert('Failed to refresh data. Please try again.')
    }
  }

  return (
    <div className={`${isDark ? 'dark' : ''}`}>
      <div className={`${isDark ? 'bg-[radial-gradient(circle_at_top_left,_rgba(250,204,21,0.12),_transparent_28%),linear-gradient(135deg,_#030712_0%,_#111827_100%)] text-slate-100' : 'bg-[radial-gradient(circle_at_top_left,_rgba(250,204,21,0.14),_transparent_28%),linear-gradient(135deg,_#ffffff_0%,_#f8fafc_100%)] text-slate-900'} min-h-screen`}>
        <div className="mx-auto flex min-h-screen w-full max-w-none flex-col lg:flex-row">
          <div className="hidden lg:block">
            <Sidebar collapsed={collapsed} onToggleCollapse={() => setCollapsed((value) => !value)} isDark={isDark} activePath="/super-admin/audit" onNavigate={(path) => navigate(path)} />
          </div>

          {sidebarOpen && (
            <div className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden" onClick={() => setSidebarOpen(false)}>
              <div className="h-full w-[82%] max-w-[320px]" onClick={(event) => event.stopPropagation()}>
                <Sidebar collapsed={false} onToggleCollapse={() => setSidebarOpen(false)} mobile isDark={isDark} activePath="/super-admin/audit" onNavigate={(path) => navigate(path)} />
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
                      <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">Audit Log</h1>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Monitor document activities including submissions, approvals, and rejections. Track staff actions and admin approvals with timestamps.</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={handleExport} className="rounded-2xl border border-slate-200 bg-white/80 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-700">
                        <span className="flex items-center gap-2"><Download size={16} /> Export</span>
                      </button>
                      <button type="button" onClick={handleRefresh} className="rounded-2xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white dark:bg-slate-100 dark:text-slate-900">
                        <span className="flex items-center gap-2"><RefreshCw size={16} /> Refresh</span>
                      </button>
                    </div>
                  </div>
                </section>

                <section className="rounded-[32px] border border-slate-200/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                    <div className="flex flex-1 items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800/70">
                      <Search size={18} className="text-slate-400" />
                      <input
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Search logs by action, actor, or target..."
                        className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400 dark:text-white"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {categories.map((category) => (
                        <button
                          key={category}
                          type="button"
                          onClick={() => setCategoryFilter(category)}
                          className={`rounded-2xl border px-3 py-2 text-sm font-semibold transition ${
                            categoryFilter === category
                              ? 'border-amber-400 bg-amber-400/15 text-amber-700 dark:text-amber-300'
                              : 'border-slate-200 bg-white/80 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          {category}
                        </button>
                      ))}
                    </div>
                  </div>
                </section>

                <section className="rounded-[32px] border border-slate-200/80 bg-white/70 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-700">
                          <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">Timestamp</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">Action</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">Actor</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">Target</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700 dark:text-slate-300">Category</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredLogs.map((log) => (
                          <tr key={log.id} className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                            <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">{formatTimestamp(log.timestamp)}</td>
                            <td className="px-4 py-3 text-sm font-medium text-slate-900 dark:text-slate-100">{log.action}</td>
                            <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">{log.actor}</td>
                            <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">{log.target}</td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getCategoryColor(log.category)}`}>
                                {log.category}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {filteredLogs.length === 0 && (
                    <div className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      No audit logs found matching your search criteria.
                    </div>
                  )}
                </section>
              </motion.div>
            </main>
          </div>
        </div>
      </div>
    </div>
  )
}
