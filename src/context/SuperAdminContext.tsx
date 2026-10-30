import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'

import { supabase } from '../supabase/config'

import {
  createUser as createSupabaseUser,
} from '../supabase/profiles'

import type {
  CreateUserPayload,
} from '../types/auth'

import {
  useTheme,
} from './ThemeContext'

/* =========================================================
   TYPES
   ========================================================= */

export interface User {
  id: string
  name: string
  email: string
  role: 'Department Admin' | 'Staff'
  department: string
  status: 'Active' | 'Inactive' | 'Deactivated'
  lastLogin: string
  employeeId?: string
  phone?: string
  position?: string
  createdAt?: string
  createdBy?: string
  updatedAt?: string
}

export interface DepartmentAssignment {
  id: string
  requestingDepartment: string
  targetDepartment: string
  permission: 'view'
  status: 'Active' | 'Inactive'
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface AuditLogEntry {
  id: string
  action: string
  actor: string
  target: string
  category:
    | 'Account Creation'
    | 'Account Deactivation'
    | 'Credential Reset'
    | 'Department Assignment'
    | 'Department Access'
    | 'System Settings'
    | 'Document Submission'
    | 'Document Approval'
    | 'Document Rejection'
    | 'Account Deletion'
    | 'Account Activation'
    | 'Role Change'
    | 'Login Activity'
    | 'Security'
  documentId?: string | null
  documentName?: string | null
  timestamp: string
}

export interface SystemSettings {
  ocrSettings: {
    enabled: boolean
    automaticOnUpload: boolean
    requireVerification: boolean
  }

  notifications: {
    emailNotifications: boolean
    newDocumentSubmitted: boolean
    departmentReports: boolean
    loginActivity: boolean
    securityAlerts: boolean
  }

  securitySettings: {
    sessionTimeoutMinutes: number
    maximumLoginAttempts: number
    accountLockoutDurationMinutes: number
    requireStrongPasswords: boolean
    requirePasswordChange: boolean
  }

  auditLogSettings: {
    auditLogging: boolean
    retentionDays: number
    logLoginEvents: boolean
    logDocumentEvents: boolean
    logUserManagementEvents: boolean
    logDepartmentAccessEvents: boolean
  }

  systemInformation: {
    applicationName: string
    version: string
  }
}

interface SuperAdminContextType {
  /* =========================
     GLOBAL THEME
     ========================= */

  isDark: boolean
  toggleTheme: () => void
  setTheme: (dark: boolean) => void

  /* =========================
     USERS
     ========================= */

  users: User[]

  addUser: (
    payload: CreateUserPayload,
    password?: string
  ) => Promise<User>

  updateUser: (
    id: string,
    updates: Partial<User>
  ) => Promise<void>

  deleteUser: (
    id: string
  ) => Promise<void>

  resetCredentials: (
    email: string
  ) => Promise<void>

  /* =========================
     DEPARTMENT ACCESS
     ========================= */

  departmentAssignments: DepartmentAssignment[]

  addDepartmentAssignment: (
    assignment:
      | {
          requestingDepartment: string
          targetDepartment: string
          permission?: 'view'
          status?: 'Active' | 'Inactive'
        }
      | string,
    targetDepartment?: string
  ) => Promise<void>

  updateDepartmentAssignment: (
    id: string,
    updates: Partial<DepartmentAssignment>
  ) => Promise<void>

  deleteDepartmentAssignment: (
    id: string
  ) => Promise<void>

  /* =========================
     AUDIT LOG
     ========================= */

  auditLogs: AuditLogEntry[]

  addAuditLog: (
    entry: Omit<
      AuditLogEntry,
      'id' | 'timestamp'
    >
  ) => Promise<void>

  logDocumentSubmission: (
    documentId: string,
    documentName: string,
    actor: string,
    target?: string
  ) => Promise<void>

  logDocumentApproval: (
    documentId: string,
    documentName: string,
    actor: string,
    target?: string
  ) => Promise<void>

  logDocumentRejection: (
    documentId: string,
    documentName: string,
    actor: string,
    target?: string
  ) => Promise<void>

  /* =========================
     SYSTEM SETTINGS
     ========================= */

  systemSettings: SystemSettings

  updateSystemSettings: (
    updates: Partial<SystemSettings>
  ) => Promise<void>

  /* =========================
     DATA
     ========================= */

  refreshData: () => Promise<void>

  loading: boolean
}

/* =========================================================
   CONTEXT
   ========================================================= */

const SuperAdminContext =
  createContext<
    SuperAdminContextType | undefined
  >(undefined)

/* =========================================================
   DEFAULT SYSTEM SETTINGS
   ========================================================= */

const DEFAULT_SYSTEM_SETTINGS: SystemSettings = {
  ocrSettings: {
    enabled: true,
    automaticOnUpload: true,
    requireVerification: true,
  },

  notifications: {
    emailNotifications: true,
    newDocumentSubmitted: true,
    departmentReports: true,
    loginActivity: true,
    securityAlerts: true,
  },

  securitySettings: {
    sessionTimeoutMinutes: 30,
    maximumLoginAttempts: 3,
    accountLockoutDurationMinutes: 15,
    requireStrongPasswords: true,
    requirePasswordChange: false,
  },

  auditLogSettings: {
    auditLogging: true,
    retentionDays: 365,
    logLoginEvents: true,
    logDocumentEvents: true,
    logUserManagementEvents: true,
    logDepartmentAccessEvents: true,
  },

  systemInformation: {
    applicationName: 'T.I.Pro-File',
    version: '1.0.0',
  },
}

/* =========================================================
   SUPABASE HELPERS
   ========================================================= */

type SupabaseRow =
  Record<string, unknown>

function getStringValue(
  row: SupabaseRow,
  key: string,
  fallback = ''
): string {
  const value = row[key]

  return typeof value === 'string'
    ? value
    : fallback
}

function getOptionalStringValue(
  row: SupabaseRow,
  key: string
): string | undefined {
  const value = row[key]

  return typeof value === 'string'
    ? value
    : undefined
}

/* =========================================================
   USER CONVERTER
   ========================================================= */

function convertProfileToUser(
  row: SupabaseRow
): User {
  const role =
    getStringValue(
      row,
      'role'
    ).toLowerCase()

  const status =
    getStringValue(
      row,
      'status'
    ).toLowerCase()

  let userStatus:
    User['status']

  if (
    status ===
    'deactivated'
  ) {
    userStatus =
      'Deactivated'
  } else if (
    status === 'suspended' ||
    status === 'locked' ||
    status === 'pending'
  ) {
    userStatus =
      'Inactive'
  } else {
    userStatus =
      'Active'
  }

  return {
    id: getStringValue(
      row,
      'id'
    ),

    name:
      getStringValue(
        row,
        'full_name'
      ) ||
      getStringValue(
        row,
        'name'
      ) ||
      getStringValue(
        row,
        'email'
      ),

    email: getStringValue(
      row,
      'email'
    ),

    role:
      role === 'admin'
        ? 'Department Admin'
        : 'Staff',

    department:
      getStringValue(
        row,
        'department'
      ),

    status: userStatus,

    lastLogin:
      getStringValue(
        row,
        'last_login_at'
      ) ||
      getStringValue(
        row,
        'last_sign_in_at'
      ),

    employeeId:
      getOptionalStringValue(
        row,
        'employee_id'
      ),

    phone:
      getOptionalStringValue(
        row,
        'phone'
      ),

    position:
      getOptionalStringValue(
        row,
        'position'
      ),

    createdAt:
      getOptionalStringValue(
        row,
        'created_at'
      ),

    createdBy:
      getOptionalStringValue(
        row,
        'created_by'
      ),

    updatedAt:
      getOptionalStringValue(
        row,
        'updated_at'
      ),
  }
}

/* =========================================================
   DEPARTMENT ASSIGNMENT CONVERTER
   ========================================================= */

function convertAssignment(
  row: SupabaseRow
): DepartmentAssignment {
  const status =
    getStringValue(
      row,
      'status'
    ).toLowerCase()

  return {
    id: getStringValue(
      row,
      'id'
    ),

    requestingDepartment:
      getStringValue(
        row,
        'requesting_department'
      ),

    targetDepartment:
      getStringValue(
        row,
        'target_department'
      ),

    permission: 'view',

    status:
      status === 'inactive'
        ? 'Inactive'
        : 'Active',

    createdBy:
      getStringValue(
        row,
        'created_by'
      ),

    createdAt:
      getStringValue(
        row,
        'created_at'
      ),

    updatedAt:
      getStringValue(
        row,
        'updated_at'
      ),
  }
}

/* =========================================================
   AUDIT LOG CONVERTER
   ========================================================= */

function convertAuditLog(
  row: SupabaseRow
): AuditLogEntry {
  const rawCategory =
    getStringValue(
      row,
      'category'
    )

  const categories:
    AuditLogEntry['category'][] =
    [
      'Account Creation',
      'Account Deactivation',
      'Credential Reset',
      'Department Assignment',
      'Department Access',
      'System Settings',
      'Document Submission',
      'Document Approval',
      'Document Rejection',
      'Account Deletion',
      'Account Activation',
      'Role Change',
      'Login Activity',
      'Security',
    ]

  const category =
    categories.includes(
      rawCategory as AuditLogEntry['category']
    )
      ? (
          rawCategory as
            AuditLogEntry['category']
        )
      : 'Account Creation'

  return {
    id: getStringValue(
      row,
      'id'
    ),

    action: getStringValue(
      row,
      'action'
    ),

    actor:
      getStringValue(
        row,
        'actor'
      ) ||
      getStringValue(
        row,
        'actor_name'
      ),

    target:
      getStringValue(
        row,
        'target'
      ),

    category,

    documentId:
      getOptionalStringValue(
        row,
        'document_id'
      ) ?? null,

    documentName:
      getOptionalStringValue(
        row,
        'document_name'
      ) ?? null,

    timestamp:
      getStringValue(
        row,
        'timestamp'
      ) ||
      getStringValue(
        row,
        'created_at'
      ),
  }
}

/* =========================================================
   SYSTEM SETTINGS CONVERTER
   ========================================================= */

function convertSystemSettings(
  row: SupabaseRow
): SystemSettings {
  const ocr =
    typeof row.ocr_settings ===
      'object' &&
    row.ocr_settings !== null
      ? row.ocr_settings as Record<
          string,
          unknown
        >
      : {}

  const notifications =
    typeof row.notifications ===
      'object' &&
    row.notifications !== null
      ? row.notifications as Record<
          string,
          unknown
        >
      : {}

  const security =
    typeof row.security_settings ===
      'object' &&
    row.security_settings !== null
      ? row.security_settings as Record<
          string,
          unknown
        >
      : {}

  const audit =
    typeof row.audit_log_settings ===
      'object' &&
    row.audit_log_settings !== null
      ? row.audit_log_settings as Record<
          string,
          unknown
        >
      : {}

  const information =
    typeof row.system_information ===
      'object' &&
    row.system_information !== null
      ? row.system_information as Record<
          string,
          unknown
        >
      : {}

  return {
    ocrSettings: {
      enabled:
        typeof ocr.enabled ===
        'boolean'
          ? ocr.enabled
          : DEFAULT_SYSTEM_SETTINGS
              .ocrSettings
              .enabled,

      automaticOnUpload:
        typeof ocr.automaticOnUpload ===
        'boolean'
          ? ocr.automaticOnUpload
          : DEFAULT_SYSTEM_SETTINGS
              .ocrSettings
              .automaticOnUpload,

      requireVerification:
        typeof ocr.requireVerification ===
        'boolean'
          ? ocr.requireVerification
          : DEFAULT_SYSTEM_SETTINGS
              .ocrSettings
              .requireVerification,
    },

    notifications: {
      emailNotifications:
        typeof notifications.emailNotifications ===
        'boolean'
          ? notifications.emailNotifications
          : DEFAULT_SYSTEM_SETTINGS
              .notifications
              .emailNotifications,

      newDocumentSubmitted:
        typeof notifications.newDocumentSubmitted ===
        'boolean'
          ? notifications.newDocumentSubmitted
          : DEFAULT_SYSTEM_SETTINGS
              .notifications
              .newDocumentSubmitted,

      departmentReports:
        typeof notifications.departmentReports ===
        'boolean'
          ? notifications.departmentReports
          : DEFAULT_SYSTEM_SETTINGS
              .notifications
              .departmentReports,

      loginActivity:
        typeof notifications.loginActivity ===
        'boolean'
          ? notifications.loginActivity
          : DEFAULT_SYSTEM_SETTINGS
              .notifications
              .loginActivity,

      securityAlerts:
        typeof notifications.securityAlerts ===
        'boolean'
          ? notifications.securityAlerts
          : DEFAULT_SYSTEM_SETTINGS
              .notifications
              .securityAlerts,
    },

    securitySettings: {
      sessionTimeoutMinutes:
        typeof security.sessionTimeoutMinutes ===
        'number'
          ? security.sessionTimeoutMinutes
          : DEFAULT_SYSTEM_SETTINGS
              .securitySettings
              .sessionTimeoutMinutes,

      maximumLoginAttempts:
        typeof security.maximumLoginAttempts ===
        'number'
          ? security.maximumLoginAttempts
          : DEFAULT_SYSTEM_SETTINGS
              .securitySettings
              .maximumLoginAttempts,

      accountLockoutDurationMinutes:
        typeof security.accountLockoutDurationMinutes ===
        'number'
          ? security.accountLockoutDurationMinutes
          : DEFAULT_SYSTEM_SETTINGS
              .securitySettings
              .accountLockoutDurationMinutes,

      requireStrongPasswords:
        typeof security.requireStrongPasswords ===
        'boolean'
          ? security.requireStrongPasswords
          : DEFAULT_SYSTEM_SETTINGS
              .securitySettings
              .requireStrongPasswords,

      requirePasswordChange:
        typeof security.requirePasswordChange ===
        'boolean'
          ? security.requirePasswordChange
          : DEFAULT_SYSTEM_SETTINGS
              .securitySettings
              .requirePasswordChange,
    },

    auditLogSettings: {
      auditLogging:
        typeof audit.auditLogging ===
        'boolean'
          ? audit.auditLogging
          : DEFAULT_SYSTEM_SETTINGS
              .auditLogSettings
              .auditLogging,

      retentionDays:
        typeof audit.retentionDays ===
        'number'
          ? audit.retentionDays
          : DEFAULT_SYSTEM_SETTINGS
              .auditLogSettings
              .retentionDays,

      logLoginEvents:
        typeof audit.logLoginEvents ===
        'boolean'
          ? audit.logLoginEvents
          : DEFAULT_SYSTEM_SETTINGS
              .auditLogSettings
              .logLoginEvents,

      logDocumentEvents:
        typeof audit.logDocumentEvents ===
        'boolean'
          ? audit.logDocumentEvents
          : DEFAULT_SYSTEM_SETTINGS
              .auditLogSettings
              .logDocumentEvents,

      logUserManagementEvents:
        typeof audit.logUserManagementEvents ===
        'boolean'
          ? audit.logUserManagementEvents
          : DEFAULT_SYSTEM_SETTINGS
              .auditLogSettings
              .logUserManagementEvents,

      logDepartmentAccessEvents:
        typeof audit.logDepartmentAccessEvents ===
        'boolean'
          ? audit.logDepartmentAccessEvents
          : DEFAULT_SYSTEM_SETTINGS
              .auditLogSettings
              .logDepartmentAccessEvents,
    },

    systemInformation: {
      applicationName:
        typeof information.applicationName ===
        'string'
          ? information.applicationName
          : DEFAULT_SYSTEM_SETTINGS
              .systemInformation
              .applicationName,

      version:
        typeof information.version ===
        'string'
          ? information.version
          : DEFAULT_SYSTEM_SETTINGS
              .systemInformation
              .version,
    },
  }
}

/* =========================================================
   MANAGE USER EDGE FUNCTION
   ========================================================= */

async function invokeManageUser(
  payload: Record<string, unknown>
) {
  const {
    data: sessionData,
    error: sessionError,
  } =
    await supabase.auth.getSession()

  if (
    sessionError ||
    !sessionData.session
  ) {
    throw new Error(
      'Your session has expired. Please sign in again.'
    )
  }

  const {
    data,
    error,
  } =
    await supabase.functions.invoke(
      'manage-user',
      {
        body: payload,
        headers: {
          Authorization:
            `Bearer ${sessionData.session.access_token}`,
        },
      }
    )

  if (error) {
    let message =
      error.message ||
      'Unable to manage user.'

    try {
      const context =
        error.context

      if (
        context &&
        typeof context ===
          'object'
      ) {
        const response =
          context as Response

        const responseText =
          await response.text()

        if (responseText) {
          try {
            const parsed =
              JSON.parse(
                responseText
              )

            if (
              typeof parsed?.error ===
              'string'
            ) {
              message =
                parsed.error
            }
          } catch {
            // Keep original error message.
          }
        }
      }
    } catch {
      // Keep original message.
    }

    throw new Error(message)
  }

  if (
    !data ||
    typeof data !==
      'object' ||
    data.success !== true
  ) {
    const message =
      data &&
      typeof data ===
        'object' &&
      typeof data.error ===
        'string'
        ? data.error
        : 'Unable to manage user.'

    throw new Error(message)
  }

  return data
}

/* =========================================================
   PROVIDER
   ========================================================= */

export function SuperAdminProvider({
  children,
}: {
  children: ReactNode
}) {
  /* =======================================================
     GLOBAL THEME
     ======================================================= */

  /*
   * IMPORTANT:
   *
   * Theme state no longer lives inside SuperAdminContext.
   *
   * It now comes from the application-wide ThemeProvider
   * located in main.tsx.
   *
   * This guarantees that Super Admin, Department Admin,
   * Staff, Department Assignment, System Settings, and
   * every other module use the same theme state.
   */
  const {
    isDark,
    toggleTheme,
    setTheme,
  } = useTheme()

  /* =======================================================
     DATA STATE
     ======================================================= */

  const [users, setUsers] =
    useState<User[]>([])

  const [
    departmentAssignments,
    setDepartmentAssignments,
  ] =
    useState<
      DepartmentAssignment[]
    >([])

  const [auditLogs, setAuditLogs] =
    useState<AuditLogEntry[]>([])

  const [
    systemSettings,
    setSystemSettings,
  ] =
    useState<SystemSettings>(
      DEFAULT_SYSTEM_SETTINGS
    )

  const [loading, setLoading] =
    useState(true)

  /* =======================================================
     LOAD DATA
     ======================================================= */

  const loadData =
    useCallback(async () => {
      try {
        setLoading(true)

        const [
          profilesResult,
          assignmentsResult,
          auditLogsResult,
          settingsResult,
        ] =
          await Promise.all([
            /*
             * PROFILES
             */
            supabase
              .from('profiles')
              .select(
                [
                  'id',
                  'email',
                  'full_name',
                  'role',
                  'department',
                  'status',
                  'last_login_at',
                  'employee_id',
                  'phone',
                  'position',
                  'created_at',
                  'created_by',
                  'updated_at',
                ].join(',')
              )
              .in(
                'role',
                [
                  'admin',
                  'staff',
                ]
              )
              .order(
                'created_at',
                {
                  ascending: false,
                }
              ),

            /*
             * DEPARTMENT ASSIGNMENTS
             */
            supabase
              .from(
                'department_assignments'
              )
              .select('*')
              .order(
                'created_at',
                {
                  ascending: false,
                }
              ),

            /*
             * AUDIT LOGS
             */
            supabase
              .from('audit_logs')
              .select('*')
              .order(
                'timestamp',
                {
                  ascending: false,
                }
              ),

            /*
             * SYSTEM SETTINGS
             */
            supabase
              .from('system_settings')
              .select('*')
              .eq(
                'id',
                'default'
              )
              .maybeSingle(),
          ])

        /* =================================================
           INDIVIDUAL QUERY ERRORS
           ================================================= */

        if (
          profilesResult.error
        ) {
          console.error(
            '[SuperAdminContext] Profiles query failed:',
            profilesResult.error
          )

          throw new Error(
            `Profiles query failed: ${profilesResult.error.message}`
          )
        }

        if (
          assignmentsResult.error
        ) {
          console.error(
            '[SuperAdminContext] Department assignments query failed:',
            assignmentsResult.error
          )

          throw new Error(
            `Department assignments query failed: ${assignmentsResult.error.message}`
          )
        }

        if (
          auditLogsResult.error
        ) {
          console.error(
            '[SuperAdminContext] Audit logs query failed:',
            auditLogsResult.error
          )

          throw new Error(
            `Audit logs query failed: ${auditLogsResult.error.message}`
          )
        }

        if (
          settingsResult.error
        ) {
          console.error(
            '[SuperAdminContext] System settings query failed:',
            settingsResult.error
          )

          throw new Error(
            `System settings query failed: ${settingsResult.error.message}`
          )
        }

        /* =================================================
           CONVERT DATA
           ================================================= */

        const profileRows =
          (profilesResult.data ??
            []) as unknown as SupabaseRow[]

        const assignmentRows =
          (assignmentsResult.data ??
            []) as unknown as SupabaseRow[]

        const auditRows =
          (auditLogsResult.data ??
            []) as unknown as SupabaseRow[]

        setUsers(
          profileRows.map(
            convertProfileToUser
          )
        )

        setDepartmentAssignments(
          assignmentRows.map(
            convertAssignment
          )
        )

        setAuditLogs(
          auditRows.map(
            convertAuditLog
          )
        )

        if (
          settingsResult.data
        ) {
          setSystemSettings(
            convertSystemSettings(
              settingsResult.data as unknown as SupabaseRow
            )
          )
        } else {
          setSystemSettings(
            DEFAULT_SYSTEM_SETTINGS
          )
        }

        console.info(
          '[SuperAdminContext] Data loaded successfully:',
          {
            users:
              profileRows.length,
            departmentAssignments:
              assignmentRows.length,
            auditLogs:
              auditRows.length,
            hasSystemSettings:
              Boolean(
                settingsResult.data
              ),
          }
        )
      } catch (error) {
        console.error(
          '[SuperAdminContext] Failed to load Super Admin data:',
          error
        )
      } finally {
        setLoading(false)
      }
    }, [])

  /* =======================================================
     INITIAL LOAD
     ======================================================= */

  useEffect(() => {
    const timer =
      window.setTimeout(
        () => {
          void loadData()
        },
        0
      )

    return () => {
      window.clearTimeout(
        timer
      )
    }
  }, [loadData])

  /* =======================================================
     REALTIME
     ======================================================= */

  useEffect(() => {
    const profilesChannel =
      supabase
        .channel(
          'super-admin-profiles'
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'profiles',
          },
          () => {
            void loadData()
          }
        )
        .subscribe()

    const departmentChannel =
      supabase
        .channel(
          'super-admin-department-access'
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table:
              'department_assignments',
          },
          () => {
            void loadData()
          }
        )
        .subscribe()

    const auditChannel =
      supabase
        .channel(
          'super-admin-audit-logs'
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'audit_logs',
          },
          () => {
            void loadData()
          }
        )
        .subscribe()

    const settingsChannel =
      supabase
        .channel(
          'super-admin-system-settings'
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table:
              'system_settings',
          },
          () => {
            void loadData()
          }
        )
        .subscribe()

    return () => {
      void supabase.removeChannel(
        profilesChannel
      )

      void supabase.removeChannel(
        departmentChannel
      )

      void supabase.removeChannel(
        auditChannel
      )

      void supabase.removeChannel(
        settingsChannel
      )
    }
  }, [loadData])

  /* =======================================================
     AUDIT LOG
     ======================================================= */

  const addAuditLog =
    useCallback(
      async (
        entry: Omit<
          AuditLogEntry,
          'id' | 'timestamp'
        >
      ) => {
        try {
          const {
            error,
          } =
            await supabase
              .from('audit_logs')
              .insert({
                action:
                  entry.action,

                actor:
                  entry.actor,

                target:
                  entry.target,

                category:
                  entry.category,

                document_id:
                  entry.documentId ??
                  null,

                document_name:
                  entry.documentName ??
                  null,

                timestamp:
                  new Date().toISOString(),
              })

          if (error) {
            console.error(
              '[SuperAdminContext] Failed to add audit log:',
              error
            )

            return
          }

          console.info(
            '[SuperAdminContext] Audit log created:',
            entry.action
          )
        } catch (error) {
          console.error(
            '[SuperAdminContext] Failed to add audit log:',
            error
          )
        }
      },
      []
    )

  /* =======================================================
     ADD USER
     ======================================================= */

  const addUser =
    useCallback(
      async (
        payload: CreateUserPayload,
        password?: string
      ): Promise<User> => {
        try {
          const databaseRole =
            String(
              payload.role
            ).toLowerCase() ===
              'admin' ||
            String(
              payload.role
            ).toLowerCase() ===
              'department admin'
              ? 'admin'
              : 'staff'

          const {
            data: authData,
            error: authError,
          } =
            await supabase.auth.getUser()

          if (
            authError ||
            !authData.user
          ) {
            throw new Error(
              'Unable to identify the current user.'
            )
          }

          const finalPassword =
            password ??
            payload.password

          const created =
            await createSupabaseUser(
              {
                ...payload,

                role:
                  databaseRole as CreateUserPayload['role'],

                password:
                  finalPassword,
              },
              authData.user.id
            )

          const createdUser =
            convertProfileToUser(
              created as unknown as SupabaseRow
            )

          await loadData()

          void addAuditLog({
            action:
              'User Created',

            actor:
              'System Administrator',

            target:
              createdUser.email,

            category:
              'Account Creation',

            documentId:
              null,

            documentName:
              null,
          })

          return createdUser
        } catch (error) {
          const message =
            error instanceof Error
              ? error.message
              : 'Unable to create user.'

          if (
            message
              .toLowerCase()
              .includes(
                'already registered'
              ) ||
            message
              .toLowerCase()
              .includes(
                'already exists'
              ) ||
            message
              .toLowerCase()
              .includes(
                'duplicate'
              )
          ) {
            throw new Error(
              'This email address is already registered.'
            )
          }

          throw error
        }
      },
      [
        addAuditLog,
        loadData,
      ]
    )

  /* =======================================================
     UPDATE USER
     ======================================================= */

  const updateUser =
    useCallback(
      async (
        id: string,
        updates: Partial<User>
      ) => {
        const payload: Record<
          string,
          unknown
        > = {
          action: 'update',
          userId: id,
        }

        if (
          updates.name !==
          undefined
        ) {
          payload.fullName =
            updates.name
        }

        if (
          updates.email !==
          undefined
        ) {
          payload.email =
            updates.email
        }

        if (
          updates.department !==
          undefined
        ) {
          payload.department =
            updates.department
        }

        if (
          updates.employeeId !==
          undefined
        ) {
          payload.employeeId =
            updates.employeeId
        }

        if (
          updates.phone !==
          undefined
        ) {
          payload.phone =
            updates.phone
        }

        if (
          updates.position !==
          undefined
        ) {
          payload.position =
            updates.position
        }

        if (
          updates.role !==
          undefined
        ) {
          payload.role =
            updates.role ===
            'Department Admin'
              ? 'admin'
              : 'staff'
        }

        if (
          updates.status !==
          undefined
        ) {
          payload.status =
            updates.status ===
            'Deactivated'
              ? 'deactivated'
              : updates.status ===
                  'Inactive'
                ? 'locked'
                : 'active'
        }

        await invokeManageUser(
          payload
        )

        await loadData()
      },
      [loadData]
    )

  /* =======================================================
     DELETE USER
     ======================================================= */

  const deleteUser =
    useCallback(
      async (
        id: string
      ) => {
        const existing =
          users.find(
            user =>
              user.id === id
          )

        await invokeManageUser({
          action: 'delete',
          userId: id,
        })

        setUsers(
          current =>
            current.filter(
              user =>
                user.id !== id
            )
        )

        void addAuditLog({
          action:
            'User Deleted',

          actor:
            'System Administrator',

          target:
            existing?.email ??
            id,

          category:
            'Account Deletion',

          documentId:
            null,

          documentName:
            null,
        })

        await loadData()
      },
      [
        addAuditLog,
        loadData,
        users,
      ]
    )

  /* =======================================================
     RESET CREDENTIALS
     ======================================================= */

  const resetCredentials =
    useCallback(
      async (
        email: string
      ) => {
        const {
          error,
        } =
          await supabase.auth.resetPasswordForEmail(
            email
          )

        if (error) {
          throw error
        }

        void addAuditLog({
          action:
            'Credentials Reset',

          actor:
            'System Administrator',

          target:
            email,

          category:
            'Credential Reset',

          documentId:
            null,

          documentName:
            null,
        })
      },
      [addAuditLog]
    )

  /* =======================================================
     ADD DEPARTMENT ASSIGNMENT
     ======================================================= */

  const addDepartmentAssignment =
    useCallback(
      async (
        assignment:
          | {
              requestingDepartment: string
              targetDepartment: string
              permission?: 'view'
              status?:
                | 'Active'
                | 'Inactive'
            }
          | string,
        targetDepartment?: string
      ) => {
        const requestingDepartment =
          typeof assignment ===
          'string'
            ? assignment
            : assignment.requestingDepartment

        const target =
          typeof assignment ===
          'string'
            ? targetDepartment ?? ''
            : assignment.targetDepartment

        if (
          requestingDepartment ===
          target
        ) {
          throw new Error(
            'The requesting department and target department must be different.'
          )
        }

        if (!target) {
          throw new Error(
            'Target department is required.'
          )
        }

        const {
          data: authData,
          error: authError,
        } =
          await supabase.auth.getUser()

        if (
          authError ||
          !authData.user
        ) {
          throw new Error(
            'Unable to identify the current user.'
          )
        }

        const status =
          typeof assignment ===
          'string'
            ? 'Active'
            : assignment.status ??
              'Active'

        const {
          error,
        } =
          await supabase
            .from(
              'department_assignments'
            )
            .insert({
              requesting_department:
                requestingDepartment,

              target_department:
                target,

              permission:
                'view',

              status,

              created_by:
                authData.user.id,
            })

        if (error) {
          if (
            error.code ===
            '23505'
          ) {
            throw new Error(
              'This department access already exists.'
            )
          }

          throw error
        }

        void addAuditLog({
          action:
            'Department Access Created',

          actor:
            'System Administrator',

          target:
            `${requestingDepartment} ? ${target}`,

          category:
            'Department Access',

          documentId:
            null,

          documentName:
            null,
        })

        await loadData()
      },
      [
        addAuditLog,
        loadData,
      ]
    )

  /* =======================================================
     UPDATE DEPARTMENT ASSIGNMENT
     ======================================================= */

  const updateDepartmentAssignment =
    useCallback(
      async (
        id: string,
        updates: Partial<DepartmentAssignment>
      ) => {
        const existing =
          departmentAssignments.find(
            assignment =>
              assignment.id === id
          )

        if (!existing) {
          throw new Error(
            'Department access record not found.'
          )
        }

        const requestingDepartment =
          updates.requestingDepartment ??
          existing.requestingDepartment

        const targetDepartment =
          updates.targetDepartment ??
          existing.targetDepartment

        if (
          requestingDepartment ===
          targetDepartment
        ) {
          throw new Error(
            'The requesting department and target department must be different.'
          )
        }

        const databaseUpdates: Record<
          string,
          unknown
        > = {
          updated_at:
            new Date().toISOString(),

          permission:
            'view',
        }

        if (
          updates.requestingDepartment !==
          undefined
        ) {
          databaseUpdates.requesting_department =
            updates.requestingDepartment
        }

        if (
          updates.targetDepartment !==
          undefined
        ) {
          databaseUpdates.target_department =
            updates.targetDepartment
        }

        if (
          updates.status !==
          undefined
        ) {
          databaseUpdates.status =
            updates.status
        }

        const {
          error,
        } =
          await supabase
            .from(
              'department_assignments'
            )
            .update(
              databaseUpdates
            )
            .eq(
              'id',
              id
            )

        if (error) {
          throw error
        }

        if (
          updates.status !==
          undefined
        ) {
          void addAuditLog({
            action:
              updates.status ===
              'Active'
                ? 'Department Access Activated'
                : 'Department Access Deactivated',

            actor:
              'System Administrator',

            target:
              `${requestingDepartment} ? ${targetDepartment}`,

            category:
              'Department Access',

            documentId:
              null,

            documentName:
              null,
          })
        }

        await loadData()
      },
      [
        addAuditLog,
        departmentAssignments,
        loadData,
      ]
    )

  /* =======================================================
     DELETE DEPARTMENT ASSIGNMENT
     ======================================================= */

  const deleteDepartmentAssignment =
    useCallback(
      async (
        id: string
      ) => {
        const existing =
          departmentAssignments.find(
            assignment =>
              assignment.id === id
          )

        const {
          error,
        } =
          await supabase
            .from(
              'department_assignments'
            )
            .delete()
            .eq(
              'id',
              id
            )

        if (error) {
          throw error
        }

        void addAuditLog({
          action:
            'Department Access Deleted',

          actor:
            'System Administrator',

          target:
            existing
              ? `${existing.requestingDepartment} ? ${existing.targetDepartment}`
              : id,

          category:
            'Department Access',

          documentId:
            null,

          documentName:
            null,
        })

        await loadData()
      },
      [
        addAuditLog,
        departmentAssignments,
        loadData,
      ]
    )

  /* =======================================================
     DOCUMENT AUDIT HELPERS
     ======================================================= */

  const logDocumentSubmission =
    useCallback(
      async (
        documentId: string,
        documentName: string,
        actor: string,
        target = ''
      ) => {
        await addAuditLog({
          action:
            'Document Submitted',

          actor,

          target,

          category:
            'Document Submission',

          documentId,

          documentName,
        })
      },
      [addAuditLog]
    )

  const logDocumentApproval =
    useCallback(
      async (
        documentId: string,
        documentName: string,
        actor: string,
        target = ''
      ) => {
        await addAuditLog({
          action:
            'Document Approved',

          actor,

          target,

          category:
            'Document Approval',

          documentId,

          documentName,
        })
      },
      [addAuditLog]
    )

  const logDocumentRejection =
    useCallback(
      async (
        documentId: string,
        documentName: string,
        actor: string,
        target = ''
      ) => {
        await addAuditLog({
          action:
            'Document Rejected',

          actor,

          target,

          category:
            'Document Rejection',

          documentId,

          documentName,
        })
      },
      [addAuditLog]
    )

  /* =======================================================
     SYSTEM SETTINGS
     ======================================================= */

  const updateSystemSettings =
    useCallback(
      async (
        updates: Partial<SystemSettings>
      ) => {
        const merged:
          SystemSettings = {
          ocrSettings: {
            ...systemSettings.ocrSettings,
            ...(updates.ocrSettings ??
              {}),
          },

          notifications: {
            ...systemSettings.notifications,
            ...(updates.notifications ??
              {}),
          },

          securitySettings: {
            ...systemSettings.securitySettings,
            ...(updates.securitySettings ??
              {}),
          },

          auditLogSettings: {
            ...systemSettings.auditLogSettings,
            ...(updates.auditLogSettings ??
              {}),
          },

          systemInformation: {
            ...systemSettings.systemInformation,
            ...(updates.systemInformation ??
              {}),
          },
        }

        const {
          error,
        } =
          await supabase
            .from(
              'system_settings'
            )
            .upsert(
              {
                id: 'default',

                ocr_settings:
                  merged.ocrSettings,

                notifications:
                  merged.notifications,

                security_settings:
                  merged.securitySettings,

                audit_log_settings:
                  merged.auditLogSettings,

                system_information:
                  merged.systemInformation,

                updated_at:
                  new Date().toISOString(),
              },
              {
                onConflict:
                  'id',
              }
            )

        if (error) {
          throw error
        }

        setSystemSettings(
          merged
        )

        void addAuditLog({
          action:
            'System Settings Updated',

          actor:
            'System Administrator',

          target:
            'System Settings',

          category:
            'System Settings',

          documentId:
            null,

          documentName:
            null,
        })

        await loadData()
      },
      [
        addAuditLog,
        loadData,
        systemSettings,
      ]
    )

  /* =======================================================
     REFRESH
     ======================================================= */

  const refreshData =
    useCallback(async () => {
      await loadData()
    }, [loadData])

  /* =======================================================
     PROVIDER
     ======================================================= */

  return (
    <SuperAdminContext.Provider
      value={{
        /*
         * Theme comes from the global ThemeProvider.
         */
        isDark,
        toggleTheme,
        setTheme,

        users,
        addUser,
        updateUser,
        deleteUser,
        resetCredentials,

        departmentAssignments,
        addDepartmentAssignment,
        updateDepartmentAssignment,
        deleteDepartmentAssignment,

        auditLogs,
        addAuditLog,
        logDocumentSubmission,
        logDocumentApproval,
        logDocumentRejection,

        systemSettings,
        updateSystemSettings,

        refreshData,
        loading,
      }}
    >
      {children}
    </SuperAdminContext.Provider>
  )
}

/* =========================================================
   HOOK
   ========================================================= */

export function useSuperAdmin() {
  const context =
    useContext(
      SuperAdminContext
    )

  if (!context) {
    throw new Error(
      'useSuperAdmin must be used within a SuperAdminProvider'
    )
  }

  return context
}
