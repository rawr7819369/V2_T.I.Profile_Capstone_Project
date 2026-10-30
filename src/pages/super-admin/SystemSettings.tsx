import { motion } from 'framer-motion'
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Database,
  Info,
  LockKeyhole,
  RefreshCw,
  Save,
  ShieldCheck,
  UserCheck,
} from 'lucide-react'
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import { useSuperAdmin } from '../../context/SuperAdminContext'
import { supabase } from '../../supabase/config'

interface SystemSettings {
  notifications: {
    newDocumentSubmitted: boolean
    loginActivity: boolean
    securityAlerts: boolean
  }

  securitySettings: {
    sessionTimeoutMinutes: number
    maximumLoginAttempts: number
    accountLockoutDurationMinutes: number
    requireStrongPasswords: boolean
  }

  auditLogSettings: {
    retentionDays: number
  }

  systemInformation: {
    applicationName: string
    version: string
  }
}

interface StorageInfo {
  usedBytes: number
}

const DEFAULT_SYSTEM_SETTINGS: SystemSettings = {
  notifications: {
    newDocumentSubmitted: true,
    loginActivity: true,
    securityAlerts: true,
  },

  securitySettings: {
    sessionTimeoutMinutes: 30,
    maximumLoginAttempts: 3,
    accountLockoutDurationMinutes: 15,
    requireStrongPasswords: true,
  },

  auditLogSettings: {
    retentionDays: 365,
  },

  systemInformation: {
    applicationName: 'T.I.Pro-File',
    version: '1.0.0',
  },
}

function formatBytes(bytes: number): string {
  if (bytes <= 0) {
    return '0 Bytes'
  }

  const units = ['Bytes', 'KB', 'MB', 'GB', 'TB']

  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  )

  return `${(bytes / Math.pow(1024, index)).toFixed(
    index === 0 ? 0 : 2
  )} ${units[index]}`
}

function Toggle({
  checked,
  onChange,
  disabled = false,
}: {
  checked: boolean
  onChange: (value: boolean) => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 rounded-full transition ${
        checked
          ? 'bg-yellow-500'
          : 'bg-slate-300 dark:bg-slate-700'
      } ${
        disabled
          ? 'cursor-not-allowed opacity-50'
          : 'cursor-pointer'
      }`}
      aria-pressed={checked}
    >
      <span
        className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition ${
          checked ? 'left-6' : 'left-1'
        }`}
      />
    </button>
  )
}

function SettingRow({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-4 border-b border-slate-200 py-5 last:border-b-0 dark:border-slate-700/70 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          {title}
        </h3>

        <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500 dark:text-slate-400">
          {description}
        </p>
      </div>

      <div className="shrink-0">
        {children}
      </div>
    </div>
  )
}

function Section({
  icon,
  title,
  description,
  children,
}: {
  icon: ReactNode
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900/80 sm:p-6"
    >
      <div className="mb-2 flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-yellow-100 text-yellow-700 dark:bg-yellow-500/10 dark:text-yellow-400">
          {icon}
        </div>

        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {title}
          </h2>

          <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
            {description}
          </p>
        </div>
      </div>

      <div>{children}</div>
    </motion.section>
  )
}

export default function SystemSettingsPage() {
  const { addAuditLog } = useSuperAdmin()

  const [savedNotice, setSavedNotice] = useState(false)
  const [settingsLoading, setSettingsLoading] = useState(true)
  const [settingsSaving, setSettingsSaving] = useState(false)
  const [settingsError, setSettingsError] = useState<string | null>(null)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [remoteChangesAvailable, setRemoteChangesAvailable] = useState(false)
  const dirtyRef = useRef(false)
  const saveInProgressRef = useRef(false)
  const notificationsRef = useRef<Record<string, unknown>>({})
  const securityRef = useRef<Record<string, unknown>>({})
  const auditRef = useRef<Record<string, unknown>>({})

  const [localSettings, setLocalSettings] =
    useState<SystemSettings>(DEFAULT_SYSTEM_SETTINGS)

  const [storageInfo, setStorageInfo] =
    useState<StorageInfo | null>(null)

  const [storageLoading, setStorageLoading] =
    useState(true)

  const [storageError, setStorageError] =
    useState<string | null>(null)

  useEffect(() => {
    if (!savedNotice) {
      return
    }

    const timer = window.setTimeout(() => {
      setSavedNotice(false)
    }, 3000)

    return () => {
      window.clearTimeout(timer)
    }
  }, [savedNotice])

  const applyDatabaseSettings = (row: Record<string, unknown>) => {
    const readObject = (value: unknown): Record<string, unknown> =>
      value !== null && typeof value === 'object' && !Array.isArray(value)
        ? value as Record<string, unknown>
        : {}

    const notifications = readObject(row.notifications)
    notificationsRef.current = notifications
    securityRef.current = readObject(row.security_settings)
    auditRef.current = readObject(row.audit_log_settings)
    const mappedNotifications = {
      ...DEFAULT_SYSTEM_SETTINGS.notifications,
      ...notifications,
    }

    // Preserve existing legacy notification fields while displaying new controls.
    const next: SystemSettings = {
      notifications: {
        ...DEFAULT_SYSTEM_SETTINGS.notifications,
        ...mappedNotifications,
      },
      securitySettings: {
        ...DEFAULT_SYSTEM_SETTINGS.securitySettings,
        ...readObject(row.security_settings),
      } as SystemSettings['securitySettings'],
      auditLogSettings: {
        ...DEFAULT_SYSTEM_SETTINGS.auditLogSettings,
        ...readObject(row.audit_log_settings),
      } as SystemSettings['auditLogSettings'],
      systemInformation: {
        ...DEFAULT_SYSTEM_SETTINGS.systemInformation,
        ...readObject(row.system_information),
      } as SystemSettings['systemInformation'],
    }
    setLocalSettings(next)
    dirtyRef.current = false
    setHasUnsavedChanges(false)
    setRemoteChangesAvailable(false)
  }

  const loadSettings = async (force = false) => {
    setSettingsLoading(true)
    setSettingsError(null)
    const { data, error } = await supabase
      .from('system_settings')
      .select('id, ocr_settings, notifications, security_settings, audit_log_settings, system_information, updated_at')
      .eq('id', 'default')
      .single()

    if (error || !data) {
      setSettingsError(error?.message ?? 'The default settings record was not found.')
    } else if (dirtyRef.current && !force) {
      setRemoteChangesAvailable(true)
    } else {
      applyDatabaseSettings(data as Record<string, unknown>)
    }
    setSettingsLoading(false)
  }

  useEffect(() => {
    void loadSettings()
    const channel = supabase
      .channel('superadmin-system-settings')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'system_settings',
        filter: 'id=eq.default',
      }, () => {
        // Do not replace changes currently being edited or saved.
        if (dirtyRef.current || saveInProgressRef.current) {
          setRemoteChangesAvailable(true)
        } else {
          void loadSettings()
        }
      })
      .subscribe()

    return () => { void supabase.removeChannel(channel) }
    // Initial load and subscription only; callbacks access refs for edit state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const updateSettings = <K extends keyof SystemSettings>(
    section: K,
    value: SystemSettings[K]
  ) => {
    dirtyRef.current = true
    setHasUnsavedChanges(true)
    setSavedNotice(false)
    setLocalSettings((current) => ({
      ...current,
      [section]: value,
    }))
  }

  const loadStorageInfo = async () => {
    setStorageLoading(true)
    setStorageError(null)

    const { data, error } =
      await supabase.rpc(
        'get_document_storage_usage'
      )

    if (error) {
      console.error(
        '[SystemSettings] Storage usage error:',
        error
      )

      setStorageError(
        error.message ||
          'Unable to retrieve storage usage.'
      )

      setStorageLoading(false)
      return
    }

    const usedBytes = Number(data ?? 0)

    setStorageInfo({ usedBytes })

    setStorageLoading(false)
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadStorageInfo()
    }, 0)

    return () => {
      window.clearTimeout(timer)
    }
  }, [])

  const handleSave = async () => {
    if (settingsSaving || settingsLoading) return
    setSettingsSaving(true)
    saveInProgressRef.current = true
    setSettingsError(null)
    setSavedNotice(false)

    try {
      const { error } = await supabase
        .from('system_settings')
        .update({
          notifications: {
            ...notificationsRef.current,
            ...localSettings.notifications,
          },
          security_settings: { ...securityRef.current, ...localSettings.securitySettings },
          audit_log_settings: {
            ...auditRef.current,
            ...localSettings.auditLogSettings,
            auditLogging: true,
            logLoginEvents: true,
            logDocumentEvents: true,
            logUserManagementEvents: true,
            logDepartmentAccessEvents: true,
          },
          system_information: localSettings.systemInformation,
          updated_at: new Date().toISOString(),
        })
        .eq('id', 'default')
        .select('id')
        .single()

      if (error) throw error

      dirtyRef.current = false
      setHasUnsavedChanges(false)
      setRemoteChangesAvailable(false)
      setSavedNotice(true)
      try {
        await addAuditLog({
          action: 'System Settings Updated',
          actor: 'Super Admin',
          target: 'System Settings',
          category: 'System Settings',
        })
      } catch (auditError) {
        console.error('[SystemSettings] Audit log error:', auditError)
      }
    } catch (error) {
      setSettingsError(error instanceof Error ? error.message : 'Failed to save system settings.')
    } finally {
      saveInProgressRef.current = false
      setSettingsSaving(false)
    }
  }

  const handleRefresh = async () => {
    await loadStorageInfo()
  }

  return (
    <motion.div
      initial={{
        opacity: 0,
        y: 8,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      transition={{
        duration: 0.25,
      }}
      className="mx-auto w-full max-w-7xl"
    >
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            System Settings
          </h1>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage security, notifications, audit compliance, and system information.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {settingsLoading && (
            <span className="text-xs text-slate-500">Loading settings...</span>
          )}
          {savedNotice && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
              <CheckCircle2 size={16} />
              Settings saved
            </div>
          )}

          <button
            type="button"
            onClick={handleSave}
            disabled={settingsLoading || settingsSaving || !hasUnsavedChanges}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-yellow-500 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-sm transition hover:bg-yellow-400"
          >
            <Save size={16} />
            {settingsSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      {settingsError && (
        <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {settingsError}
          <button type="button" className="ml-3 underline" onClick={() => void loadSettings(true)}>Retry loading</button>
        </div>
      )}
      {remoteChangesAvailable && (
        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Settings changed in another session. Your unsaved edits are preserved.
          <button type="button" className="ml-3 font-semibold underline" onClick={() => void loadSettings(true)}>
            Discard edits and load latest
          </button>
        </div>
      )}
      <div className="space-y-5">
        <Section
          icon={<Database size={20} />}
          title="Cloud Storage"
          description="Monitor the document storage currently used by the system."
        >
          {storageLoading ? (
            <div className="flex items-center gap-2 py-6 text-sm text-slate-500 dark:text-slate-400">
              <RefreshCw
                size={16}
                className="animate-spin"
              />
              Checking cloud storage...
            </div>
          ) : storageError ? (
            <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400">
              <AlertTriangle
                size={18}
                className="mt-0.5 shrink-0"
              />

              <div className="flex-1">
                <p className="font-semibold">
                  Unable to read storage usage
                </p>

                <p className="mt-1">
                  {storageError}
                </p>
              </div>

              <button
                type="button"
                onClick={handleRefresh}
                className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold hover:bg-red-100 dark:border-red-500/20 dark:hover:bg-red-500/10"
              >
                Retry
              </button>
            </div>
          ) : storageInfo ? (
            <div className="flex flex-col gap-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Documents bucket usage</p>
                <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">{formatBytes(storageInfo.usedBytes)}</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Storage capacity depends on your Supabase plan and configuration.
                </p>
              </div>
              <button type="button" onClick={handleRefresh} className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300">
                <RefreshCw size={14} /> Refresh
              </button>
            </div>
          ) : null}
        </Section>

        <Section
          icon={<UserCheck size={20} />}
          title="Notification Settings"
          description="Notification preferences; event producers must honor these settings."
        >


          <SettingRow
            title="New Document Submitted"
            description="Notify when a new document is submitted."
          >
            <Toggle
              checked={
                localSettings.notifications
                  .newDocumentSubmitted
              }
              onChange={(value) =>
                updateSettings(
                  'notifications',
                  {
                    ...localSettings.notifications,
                    newDocumentSubmitted: value,
                  }
                )
              }
            />
          </SettingRow>



          <SettingRow
            title="Login Activity"
            description="Notify about relevant successful and failed login activity."
          >
            <Toggle
              checked={
                localSettings.notifications
                  .loginActivity
              }
              onChange={(value) =>
                updateSettings(
                  'notifications',
                  {
                    ...localSettings.notifications,
                    loginActivity: value,
                  }
                )
              }
            />
          </SettingRow>

          <SettingRow
            title="Security Alerts"
            description="Notify Super Admin about important account and security events."
          >
            <Toggle
              checked={
                localSettings.notifications
                  .securityAlerts
              }
              onChange={(value) =>
                updateSettings(
                  'notifications',
                  {
                    ...localSettings.notifications,
                    securityAlerts: value,
                  }
                )
              }
            />
          </SettingRow>
        </Section>

        <Section
          icon={<LockKeyhole size={20} />}
          title="Security Settings"
          description="Configure account and authentication security controls."
        >
          <SettingRow
            title="Session Timeout"
            description="Inactivity timeout policy; requires enforcement in the session layer."
          >
            <select
              value={
                localSettings.securitySettings
                  .sessionTimeoutMinutes
              }
              onChange={(event) =>
                updateSettings(
                  'securitySettings',
                  {
                    ...localSettings.securitySettings,
                    sessionTimeoutMinutes:
                      Number(
                        event.target.value
                      ),
                  }
                )
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-yellow-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
            >
              {[15, 30, 45, 60, 120].map(
                (minutes) => (
                  <option
                    key={minutes}
                    value={minutes}
                  >
                    {minutes} minutes
                  </option>
                )
              )}
            </select>
          </SettingRow>

          <SettingRow
            title="Maximum Login Attempts"
            description="Failed-login threshold; requires secure server-side enforcement."
          >
            <select
              value={
                localSettings.securitySettings
                  .maximumLoginAttempts
              }
              onChange={(event) =>
                updateSettings(
                  'securitySettings',
                  {
                    ...localSettings.securitySettings,
                    maximumLoginAttempts:
                      Number(
                        event.target.value
                      ),
                  }
                )
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-yellow-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
            >
              {[3, 5, 10].map(
                (attempts) => (
                  <option
                    key={attempts}
                    value={attempts}
                  >
                    {attempts} attempts
                  </option>
                )
              )}
            </select>
          </SettingRow>

          <SettingRow
            title="Account Lockout Duration"
            description="Temporary restriction duration; requires server-side enforcement."
          >
            <select
              value={
                localSettings.securitySettings
                  .accountLockoutDurationMinutes
              }
              onChange={(event) =>
                updateSettings(
                  'securitySettings',
                  {
                    ...localSettings.securitySettings,
                    accountLockoutDurationMinutes:
                      Number(
                        event.target.value
                      ),
                  }
                )
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-yellow-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
            >
              {[5, 15, 30, 60].map(
                (minutes) => (
                  <option
                    key={minutes}
                    value={minutes}
                  >
                    {minutes} minutes
                  </option>
                )
              )}
            </select>
          </SettingRow>

          <SettingRow
            title="Require Strong Passwords"
            description="Require passwords to meet the application's strength requirements."
          >
            <Toggle
              checked={
                localSettings.securitySettings
                  .requireStrongPasswords
              }
              onChange={(value) =>
                updateSettings(
                  'securitySettings',
                  {
                    ...localSettings.securitySettings,
                    requireStrongPasswords: value,
                  }
                )
              }
            />
          </SettingRow>


        </Section>

        <Section
          icon={<ShieldCheck size={20} />}
          title="Audit & Compliance"
          description="Critical audit events are mandatory. Configure the retention policy."
        >


          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-5 text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
            <div className="flex items-center gap-2 font-semibold"><ShieldCheck size={16} /> Mandatory audit events</div>
            <p className="mt-2">Login, document, user-management and department-access activity must remain logged. Enforce this independently on the server.</p>
          </div>
          <SettingRow
            title="Retention Period"
            description="Retention policy target. Automated cleanup requires a separate server-side job."
          >
            <select
              value={
                localSettings.auditLogSettings
                  .retentionDays
              }
              onChange={(event) =>
                updateSettings(
                  'auditLogSettings',
                  {
                    ...localSettings.auditLogSettings,
                    retentionDays:
                      Number(
                        event.target.value
                      ),
                  }
                )
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-yellow-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
            >
              {[30, 90, 180, 365, 730].map(
                (days) => (
                  <option
                    key={days}
                    value={days}
                  >
                    {days} days
                  </option>
                )
              )}
            </select>
          </SettingRow>








        </Section>

        <Section
          icon={<CalendarClock size={20} />}
          title="System Information"
          description="Basic application information."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Application
              </p>

              <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                {
                  localSettings
                    .systemInformation
                    .applicationName
                }
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Version
              </p>

              <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                {
                  localSettings
                    .systemInformation
                    .version
                }
              </p>
            </div>
          </div>
        </Section>

        <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white/80 p-5 text-xs leading-5 text-slate-500 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-400">
          <Info
            size={18}
            className="mt-0.5 shrink-0"
          />

          <p>
            Security controls such as login-attempt
            limits, account lockout, session expiration,
            and unknown-account detection should be
            enforced server-side in addition to these
            administrative settings.
          </p>
        </div>
      </div>
    </motion.div>
  )
}