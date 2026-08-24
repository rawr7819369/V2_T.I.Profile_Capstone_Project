import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Save, RefreshCw } from 'lucide-react'
import Sidebar from '../../components/super-admin/Sidebar'
import Topbar from '../../components/super-admin/Topbar'
import { useSuperAdmin } from '../../context/SuperAdminContext'

export default function SystemSettingsPage() {
  const navigate = useNavigate()
  const { systemSettings, updateSystemSettings, refreshData } = useSuperAdmin()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('theme-mode')
    return saved ? JSON.parse(saved) : false
  })
  const [savedNotice, setSavedNotice] = useState(false)
  const [localSettings, setLocalSettings] = useState(systemSettings)

  useEffect(() => {
    localStorage.setItem('theme-mode', JSON.stringify(isDark))
    document.documentElement.classList.toggle('dark', isDark)
  }, [isDark])

  useEffect(() => {
    setLocalSettings(systemSettings)
  }, [systemSettings])

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1024) {
        setSidebarOpen(false)
      }
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => setSavedNotice(false), 2000)
    return () => window.clearTimeout(timer)
  }, [savedNotice])

  const handleSave = async () => {
    try {
      await updateSystemSettings(localSettings)
      setSavedNotice(true)
    } catch (error) {
      console.error('Error saving settings:', error)
      alert('Failed to save settings. Please try again.')
    }
  }

  const handleRefresh = async () => {
    try {
      await refreshData()
      setLocalSettings(systemSettings)
      setSavedNotice(true)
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
            <Sidebar collapsed={collapsed} onToggleCollapse={() => setCollapsed((value) => !value)} isDark={isDark} activePath="/super-admin/settings" onNavigate={(path) => navigate(path)} />
          </div>

          {sidebarOpen && (
            <div className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden" onClick={() => setSidebarOpen(false)}>
              <div className="h-full w-[82%] max-w-[320px]" onClick={(event) => event.stopPropagation()}>
                <Sidebar collapsed={false} onToggleCollapse={() => setSidebarOpen(false)} mobile isDark={isDark} activePath="/super-admin/settings" onNavigate={(path) => navigate(path)} />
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
                      <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">System Settings</h1>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Configure system-wide settings for file types, departments, notifications, and backup options.</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={handleRefresh} className="rounded-2xl border border-slate-200 bg-white/80 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-700">
                        <span className="flex items-center gap-2"><RefreshCw size={16} /> Refresh</span>
                      </button>
                      <button type="button" onClick={handleSave} className="rounded-2xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white dark:bg-slate-100 dark:text-slate-900">
                        <span className="flex items-center gap-2"><Save size={16} /> Save Settings</span>
                      </button>
                    </div>
                  </div>
                </section>

                <section className="rounded-[32px] border border-slate-200/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
                  <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-4">File Type Limits</h2>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Allowed File Types</label>
                      <input
                        type="text"
                        value={localSettings.fileTypeLimits.allowedTypes}
                        onChange={(e) => setLocalSettings({ 
                          ...localSettings, 
                          fileTypeLimits: { ...localSettings.fileTypeLimits, allowedTypes: e.target.value }
                        })}
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800/70 dark:text-white"
                        placeholder="Enter allowed file types separated by commas"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Maximum File Size</label>
                      <input
                        type="text"
                        value={localSettings.fileTypeLimits.maxSize}
                        onChange={(e) => setLocalSettings({ 
                          ...localSettings, 
                          fileTypeLimits: { ...localSettings.fileTypeLimits, maxSize: e.target.value }
                        })}
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800/70 dark:text-white"
                        placeholder="Enter maximum file size (e.g., 50MB)"
                      />
                    </div>
                  </div>
                </section>

                <section className="rounded-[32px] border border-slate-200/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
                  <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-4">Department List</h2>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Departments</label>
                    <textarea
                      value={localSettings.departments}
                      onChange={(e) => setLocalSettings({ ...localSettings, departments: e.target.value })}
                      rows={4}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800/70 dark:text-white"
                      placeholder="Enter departments separated by commas"
                    />
                  </div>
                </section>

                <section className="rounded-[32px] border border-slate-200/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
                  <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-4">Notification Preferences</h2>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/70">
                      <div>
                        <div className="font-medium text-slate-900 dark:text-slate-100">Email Alerts</div>
                        <div className="text-sm text-slate-600 dark:text-slate-400">Receive email notifications for important system events</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={localSettings.notifications.emailAlerts}
                        onChange={(e) => setLocalSettings({ 
                          ...localSettings, 
                          notifications: { ...localSettings.notifications, emailAlerts: e.target.checked }
                        })}
                        className="h-5 w-5 rounded border-slate-300 text-slate-900 focus:ring-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/70">
                      <div>
                        <div className="font-medium text-slate-900 dark:text-slate-100">System Alerts</div>
                        <div className="text-sm text-slate-600 dark:text-slate-400">Show in-app notifications for system updates</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={localSettings.notifications.systemAlerts}
                        onChange={(e) => setLocalSettings({ 
                          ...localSettings, 
                          notifications: { ...localSettings.notifications, systemAlerts: e.target.checked }
                        })}
                        className="h-5 w-5 rounded border-slate-300 text-slate-900 focus:ring-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/70">
                      <div>
                        <div className="font-medium text-slate-900 dark:text-slate-100">Audit Notifications</div>
                        <div className="text-sm text-slate-600 dark:text-slate-400">Receive notifications for audit log entries</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={localSettings.notifications.auditNotifications}
                        onChange={(e) => setLocalSettings({ 
                          ...localSettings, 
                          notifications: { ...localSettings.notifications, auditNotifications: e.target.checked }
                        })}
                        className="h-5 w-5 rounded border-slate-300 text-slate-900 focus:ring-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                  </div>
                </section>

                <section className="rounded-[32px] border border-slate-200/80 bg-white/70 p-5 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
                  <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-4">Backup & Export Settings</h2>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/70">
                      <div>
                        <div className="font-medium text-slate-900 dark:text-slate-100">Auto Backup</div>
                        <div className="text-sm text-slate-600 dark:text-slate-400">Automatically backup system data</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={localSettings.backupSettings.autoBackup}
                        onChange={(e) => setLocalSettings({ 
                          ...localSettings, 
                          backupSettings: { ...localSettings.backupSettings, autoBackup: e.target.checked }
                        })}
                        className="h-5 w-5 rounded border-slate-300 text-slate-900 focus:ring-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Backup Frequency</label>
                      <select
                        value={localSettings.backupSettings.backupFrequency}
                        onChange={(e) => setLocalSettings({ 
                          ...localSettings, 
                          backupSettings: { ...localSettings.backupSettings, backupFrequency: e.target.value }
                        })}
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800/70 dark:text-white"
                      >
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Retention Period (Days)</label>
                      <input
                        type="number"
                        value={localSettings.backupSettings.retentionDays}
                        onChange={(e) => setLocalSettings({ 
                          ...localSettings, 
                          backupSettings: { ...localSettings.backupSettings, retentionDays: e.target.value }
                        })}
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800/70 dark:text-white"
                        placeholder="Enter number of days to retain backups"
                      />
                    </div>
                  </div>
                </section>
              </motion.div>
            </main>
          </div>
        </div>
      </div>
    </div>
  )
}
