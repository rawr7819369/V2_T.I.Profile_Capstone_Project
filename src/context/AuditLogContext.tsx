import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import { supabase } from '../supabase/config'
import { useAuthContext } from './AuthContext'

export interface AuditLog {
  id: string

  action: string
  actor: string
  target: string
  category: string

  documentId: string | null
  documentName: string | null

  submittedBy: string | null
  submittedByName: string | null

  approvedBy: string | null
  approvedByName: string | null

  submissionTime: string | null
  approvalTime: string | null

  timestamp: string

  department: string | null

  metadata: Record<string, unknown>

  userName: string
  userRole: string
  details: string
}

interface AuditLogContextValue {
  logs: AuditLog[]
  auditLogs: AuditLog[]

  loading: boolean
  error: string | null

  refreshLogs: () => Promise<void>

  logAction: (
    action: string,
    category: string,
    details: string,
    metadata?: Record<string, unknown>,
  ) => Promise<void>

  getDepartmentLogs: (
    department: string,
  ) => AuditLog[]

  getActionCount: (
    action: string,
  ) => number

  getActiveStaffCount: (
    department?: string,
  ) => number

  getTotalStaffCount: (
    department?: string,
  ) => Promise<number>
}

const AuditLogContext =
  createContext<AuditLogContextValue | undefined>(
    undefined,
  )

/*
 * ============================================================
 * HELPERS
 * ============================================================
 */

function normalizeName(
  value: string | null | undefined,
): string {
  return (value ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
}

function normalizeDepartment(
  value: string | null | undefined,
): string {
  return (value ?? '')
    .split('(')[0]
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
}

function getDisplayName(
  currentUser: Record<string, unknown> | null,
  userProfile: Record<string, unknown> | null,
): string {
  const metadata =
    currentUser?.user_metadata &&
    typeof currentUser.user_metadata === 'object'
      ? (currentUser.user_metadata as Record<
          string,
          unknown
        >)
      : {}

  const candidates = [
    userProfile?.fullName,

    currentUser?.full_name,
    currentUser?.fullName,
    currentUser?.name,

    metadata.full_name,
    metadata.fullName,
    metadata.name,
    metadata.display_name,

    currentUser?.email,
  ]

  const value = candidates.find(
    (candidate) =>
      typeof candidate === 'string' &&
      candidate.trim().length > 0,
  )

  return value
    ? String(value).trim()
    : ''
}

function getRoleLabel(
  userProfile: Record<string, unknown> | null,
): string {
  const role = String(
    userProfile?.role ?? '',
  ).trim()

  if (role === 'admin') {
    return 'Department Admin'
  }

  if (role === 'super-admin') {
    return 'Super Admin'
  }

  if (role === 'staff') {
    return 'Staff'
  }

  return role || 'Staff'
}

/*
 * ============================================================
 * AUDIT LOG MAPPER
 * ============================================================
 */

function mapAuditLog(
  row: Record<string, unknown>,
): AuditLog {
  const actor = String(
    row.actor ?? '',
  )

  const metadata =
    row.metadata &&
    typeof row.metadata === 'object'
      ? (row.metadata as Record<
          string,
          unknown
        >)
      : {}

  // The actor is the person who performed the action, not the uploader.
  const userName = String(metadata.userName ?? actor ?? '')

  const userRole =
    String(
      metadata.userRole ??
        metadata.user_role ??
        '',
    ) || 'Unknown'

  const details = String(
    metadata.details ??
      row.target ??
      '',
  )

  return {
    id: String(
      row.id ?? '',
    ),

    action: String(
      row.action ?? '',
    ),

    actor,

    target: String(
      row.target ?? '',
    ),

    category: String(
      row.category ?? '',
    ),

    documentId: row.document_id
      ? String(row.document_id)
      : null,

    documentName: row.document_name
      ? String(row.document_name)
      : null,

    submittedBy: row.submitted_by
      ? String(row.submitted_by)
      : null,

    submittedByName:
      row.submitted_by_name
        ? String(
            row.submitted_by_name,
          )
        : null,

    approvedBy: row.approved_by
      ? String(
          row.approved_by,
        )
      : null,

    approvedByName:
      row.approved_by_name
        ? String(
            row.approved_by_name,
          )
        : null,

    submissionTime:
      row.submission_time
        ? String(
            row.submission_time,
          )
        : null,

    approvalTime:
      row.approval_time
        ? String(
            row.approval_time,
          )
        : null,

    timestamp: String(
      row.timestamp ??
        new Date().toISOString(),
    ),

    department:
      row.department
        ? String(
            row.department,
          )
        : null,

    metadata,

    userName,

    userRole,

    details,
  }
}

/*
 * ============================================================
 * PROVIDER
 * ============================================================
 */

export function AuditLogProvider({
  children,
}: {
  children: ReactNode
}) {
  const {
    currentUser,
    userProfile,
  } = useAuthContext()

  const [auditLogs, setAuditLogs] =
    useState<AuditLog[]>([])

  const [loading, setLoading] =
    useState(true)

  const [error, setError] =
    useState<string | null>(null)

  /*
   * ============================================================
   * STAFF COUNT CACHE
   * ============================================================
   *
   * Kept for compatibility with older Admin components.
   *
   * ActiveStaffCount currently uses the dedicated RPC.
   */

  const [
    staffCounts,
    setStaffCounts,
  ] = useState<
    Record<
      string,
      {
        active: number
        total: number
      }
    >
  >({})

  /*
   * ============================================================
   * CURRENT USER RECORDS
   * ============================================================
   */

  const currentUserRecord =
    currentUser as unknown as
      | Record<string, unknown>
      | null

  const userProfileRecord =
    userProfile as unknown as
      | Record<string, unknown>
      | null

  /*
   * ============================================================
   * STABLE CURRENT USER VALUES
   * ============================================================
   */

  const currentUserId =
    currentUser?.id ?? ''

  const currentUserEmail =
    currentUser?.email ?? ''

  const currentUserName =
    useMemo(
      () =>
        getDisplayName(
          currentUserRecord,
          userProfileRecord,
        ),
      [
        currentUserId,
        currentUserEmail,
        userProfile?.fullName,
      ],
    )

  const currentUserActor =
    useMemo(
      () =>
        normalizeName(
          currentUserName,
        ),
      [currentUserName],
    )

  /*
   * ============================================================
   * STAFF COUNTS
   * ============================================================
   */

  useEffect(() => {
    let cancelled = false

    const loadStaffCounts =
      async () => {
        try {
          const {
            data,
            error: queryError,
          } = await supabase
            .from('profiles')
            .select(
              'id, department, role, status',
            )
            .eq(
              'role',
              'staff',
            )

          if (queryError) {
            console.error(
              '[AuditLogContext] Failed to load staff counts:',
              queryError,
            )

            return
          }

          if (cancelled) {
            return
          }

          const counts: Record<
            string,
            {
              active: number
              total: number
            }
          > = {}

          for (const row of data ?? []) {
            const department =
              normalizeDepartment(
                row.department,
              ) || 'general'

            if (!counts[department]) {
              counts[department] = {
                active: 0,
                total: 0,
              }
            }

            counts[department].total += 1

            if (
              String(
                row.status ?? '',
              ).toLowerCase() ===
              'active'
            ) {
              counts[department].active += 1
            }
          }

          if (!cancelled) {
            setStaffCounts(
              counts,
            )
          }
        } catch (err) {
          console.error(
            '[AuditLogContext] Unexpected staff count error:',
            err,
          )
        }
      }

    void loadStaffCounts()

    return () => {
      cancelled = true
    }
  }, [currentUserId])

  /*
   * ============================================================
   * LOAD ACCOUNT AUDIT LOGS
   * ============================================================
   */

  const loadLogs =
    useCallback(async () => {
      if (
        !currentUserId ||
        !currentUserActor
      ) {
        setAuditLogs([])
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setError(null)

        console.log(
          '[AuditLogContext] Loading account audit logs:',
          {
            userId:
              currentUserId,

            userName:
              currentUserName,
          },
        )

        const {
          data,
          error: queryError,
        } = await supabase
          .from('audit_logs')
          .select(
            `
              id,
              action,
              actor,
              target,
              category,
              document_id,
              document_name,
              submitted_by,
              submitted_by_name,
              approved_by,
              approved_by_name,
              submission_time,
              approval_time,
              timestamp,
              department,
              metadata
            `,
          )
          .order(
            'timestamp',
            {
              ascending: false,
            },
          )

        if (queryError) {
          console.error(
            '[AuditLogContext] Failed to load audit logs:',
            queryError,
          )

          setError(
            queryError.message,
          )

          setAuditLogs([])
          return
        }

        const allLogs =
          (data ?? []).map(
            (row) =>
              mapAuditLog(
                row as Record<
                  string,
                  unknown
                >,
              ),
          )

         const role = String(userProfileRecord?.role ?? '').toLowerCase()
         const isDepartmentAdmin = role === 'admin'
         const isSuperAdmin = role === 'super-admin'
         const adminDepartment = normalizeDepartment(
           String(userProfileRecord?.department ?? ''),
         )

         // Resolve department Staff by their profile IDs. For legacy audit
         // entries without actor IDs, match names only when unambiguous.
         const staffIds = new Set<string>()
         const staffNameCounts = new Map<string, number>()
         if (isDepartmentAdmin && adminDepartment) {
           const { data: staffProfiles, error: staffError } = await supabase
             .from('profiles')
             .select('id, full_name, department, role')
             .eq('role', 'staff')

           if (staffError) {
             console.warn('[AuditLogContext] Staff lookup failed:', staffError)
           } else {
             for (const profile of staffProfiles ?? []) {
               if (normalizeDepartment(profile.department) !== adminDepartment) continue
               staffIds.add(String(profile.id))
               const name = normalizeName(profile.full_name)
               if (name) staffNameCounts.set(name, (staffNameCounts.get(name) ?? 0) + 1)
             }
           }
         }

         const accountLogs = allLogs.filter((log) => {
           if (isSuperAdmin) return true

           const actorId = String(
             log.metadata.actorUserId ?? log.metadata.actorId ?? '',
           )
           const actorName = normalizeName(log.actor)
           const ownAction = actorId
             ? actorId === currentUserId
             : actorName === currentUserActor

           if (ownAction) return true
           if (!isDepartmentAdmin || !adminDepartment) return false

           const isStaffActor = actorId
             ? staffIds.has(actorId)
             : (staffNameCounts.get(actorName) ?? 0) === 1

           const logDepartment = normalizeDepartment(log.department)
           return isStaffActor &&
             (!logDepartment || logDepartment === adminDepartment)
         })

        console.log(
          '[AuditLogContext] Account audit logs loaded:',
          {
            totalRows:
              allLogs.length,

            matchingRows:
              accountLogs.length,

            currentUser:
              currentUserName,
          },
        )

        setAuditLogs(
          accountLogs,
        )
      } catch (err) {
        console.error(
          '[AuditLogContext] Unexpected audit log error:',
          err,
        )

        setError(
          err instanceof Error
            ? err.message
            : 'Failed to load audit logs.',
        )

        setAuditLogs([])
      } finally {
        setLoading(false)
      }
    }, [
      currentUserId,
      currentUserActor,
      currentUserName,
      userProfileRecord?.role,
      userProfileRecord?.department,
    ])

  /*
   * ============================================================
   * INITIAL LOAD + REALTIME
   * ============================================================
   *
   * IMPORTANT:
   *
   * Every Realtime channel gets a UNIQUE instance name.
   *
   * This prevents React development-mode remounts from
   * colliding with a channel that is still being removed.
   */

  useEffect(() => {
    if (
      !currentUserId ||
      !currentUserActor
    ) {
      setAuditLogs([])
      setLoading(false)
      return
    }

    let cancelled = false

    void loadLogs()

    /*
     * Use a unique channel instance.
     *
     * crypto.randomUUID() prevents two immediately-created
     * channels from having the same Supabase channel name.
     */

    const uniqueChannelId =
      typeof crypto !== 'undefined' &&
      typeof crypto.randomUUID ===
        'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()
            .toString(36)
            .slice(2)}`

    const channelName =
      `staff-audit-log-${currentUserId}-${uniqueChannelId}`

    console.log(
      '[AuditLogContext] Starting Staff Audit Log Realtime:',
      {
        channelName,

        userId:
          currentUserId,

        userName:
          currentUserName,
      },
    )

    let channel:
      ReturnType<typeof supabase.channel> | null =
      null

    try {
      channel =
        supabase
          .channel(channelName)
          .on(
            'postgres_changes',
            {
              event: 'INSERT',
              schema: 'public',
              table: 'audit_logs',
            },
             () => {
               if (cancelled) return
               // Reuse the exact same Staff/Admin authorization logic as
               // the initial query, including department checks.
               void loadLogs()
            },
          )
          .subscribe(
            (
              status,
              realtimeError,
            ) => {
              if (cancelled) {
                return
              }

              console.log(
                '[AuditLogContext] Realtime status:',
                status,
              )

              if (realtimeError) {
                console.error(
                  '[AuditLogContext] Realtime error:',
                  realtimeError,
                )
              }

              if (
                status ===
                'SUBSCRIBED'
              ) {
                console.log(
                  '[AuditLogContext] Staff Audit Log Realtime connected.',
                )
              }

              if (
                status ===
                'CHANNEL_ERROR'
              ) {
                console.error(
                  '[AuditLogContext] Staff Audit Log Realtime channel error.',
                  realtimeError,
                )
              }

              if (
                status ===
                'TIMED_OUT'
              ) {
                console.error(
                  '[AuditLogContext] Staff Audit Log Realtime timed out.',
                  realtimeError,
                )
              }

              if (
                status ===
                'CLOSED'
              ) {
                console.warn(
                  '[AuditLogContext] Staff Audit Log Realtime channel closed.',
                )
              }
            },
          )
    } catch (err) {
      /*
       * Realtime must never crash the AuditLogProvider.
       *
       * The normal database loading continues to work even
       * if the browser cannot establish the realtime channel.
       */

      console.error(
        '[AuditLogContext] Failed to create Staff Audit Log Realtime channel:',
        err,
      )

      channel = null
    }

    return () => {
      cancelled = true

      if (!channel) {
        return
      }

      console.log(
        '[AuditLogContext] Removing Staff Audit Log Realtime channel:',
        channelName,
      )

      void supabase
        .removeChannel(
          channel,
        )
        .catch((err) => {
          console.warn(
            '[AuditLogContext] Failed to remove Staff Audit Log Realtime channel:',
            err,
          )
        })
    }
  }, [
    currentUserId,
    currentUserActor,
    currentUserName,
    loadLogs,
  ])

  /*
   * ============================================================
   * REFRESH
   * ============================================================
   */

  const refreshLogs =
    useCallback(async () => {
      await loadLogs()
    }, [loadLogs])

  /*
   * ============================================================
   * LOG ACTION
   * ============================================================
   */

  const logAction =
    useCallback(
      async (
        action: string,
        category: string,
        details: string,
        metadata:
          | Record<string, unknown>
          | undefined = {},
      ) => {
        const actor =
          currentUserName ||
          'Unknown User'

        const payload = {
          action,

          actor,

          target:
            String(
              metadata.target ??
                details ??
                '',
            ),

          category,

          document_id:
            metadata.documentId ??
            metadata.document_id ??
            null,

          document_name:
            metadata.documentName ??
            metadata.document_name ??
            null,

          submitted_by:
            metadata.submittedBy ??
            metadata.submitted_by ??
            null,

          submitted_by_name:
            metadata.submittedByName ??
            metadata.submitted_by_name ??
            null,

          approved_by:
            metadata.approvedBy ??
            metadata.approved_by ??
            null,

          approved_by_name:
            metadata.approvedByName ??
            metadata.approved_by_name ??
            null,

          submission_time:
            metadata.submissionTime ??
            metadata.submission_time ??
            null,

          approval_time:
            metadata.approvalTime ??
            metadata.approval_time ??
            null,

          timestamp:
            new Date().toISOString(),

          department:
            metadata.department ??
            null,

          metadata: {
            ...metadata,
            actorUserId: currentUserId,
            details,

            userName:
              actor,

            userRole:
              getRoleLabel(
                userProfileRecord,
              ),
          },
        }

        try {
          const {
            data,
            error:
              insertError,
          } = await supabase
            .from('audit_logs')
            .insert(payload)
            .select()
            .single()

          if (insertError) {
            console.error(
              '[AuditLogContext] Failed to log audit action:',
              insertError,
            )

            throw insertError
          }

          console.log(
            '[AuditLogContext] Audit action logged:',
            data,
          )

          /*
           * Immediately add the new audit log locally.
           *
           * Realtime may also deliver the same INSERT,
           * therefore duplicate IDs are checked.
           */

          const newLog =
            mapAuditLog(
              data as Record<
                string,
                unknown
              >,
            )

          if (
            normalizeName(
              newLog.actor,
            ) ===
            currentUserActor
          ) {
            setAuditLogs(
              (previousLogs) => {
                const exists =
                  previousLogs.some(
                    (existingLog) =>
                      existingLog.id ===
                      newLog.id,
                  )

                if (exists) {
                  return previousLogs
                }

                return [
                  newLog,
                  ...previousLogs,
                ]
              },
            )
          }
        } catch (err) {
          console.error(
            '[AuditLogContext] Audit action failed:',
            err,
          )

          throw err
        }
      },
      [
        currentUserName,
        currentUserActor,
        currentUserId,
        userProfileRecord,
      ],
    )

  /*
   * ============================================================
   * DEPARTMENT LOGS
   * ============================================================
   */

  const getDepartmentLogs =
    useCallback(
      (
        department: string,
      ) => {
        const normalizedDepartment =
          normalizeDepartment(
            department,
          )

        return auditLogs.filter(
          (log) =>
            normalizeDepartment(
              log.department,
            ) ===
            normalizedDepartment,
        )
      },
      [auditLogs],
    )

  /*
   * ============================================================
   * ACTION COUNT
   * ============================================================
   */

  const getActionCount =
    useCallback(
      (action: string) =>
        auditLogs.filter(
          (log) =>
            log.action ===
            action,
        ).length,
      [auditLogs],
    )

  /*
   * ============================================================
   * ACTIVE STAFF COUNT
   * ============================================================
   */

  const getActiveStaffCount =
    useCallback(
      (
        department?: string,
      ) => {
        const normalizedDepartment =
          normalizeDepartment(
            department,
          ) || 'general'

        return (
          staffCounts[
            normalizedDepartment
          ]?.active ?? 0
        )
      },
      [staffCounts],
    )

  /*
   * ============================================================
   * TOTAL STAFF COUNT
   * ============================================================
   */

  const getTotalStaffCount =
    useCallback(
      async (
        department?: string,
      ) => {
        const normalizedDepartment =
          normalizeDepartment(
            department,
          )

        let query =
          supabase
            .from('profiles')
            .select(
              'id, department, role',
              {
                count: 'exact',
                head: true,
              },
            )
            .eq(
              'role',
              'staff',
            )

        if (
          normalizedDepartment &&
          normalizedDepartment !==
            'general'
        ) {
          query =
            query.ilike(
              'department',
              `%${normalizedDepartment}%`,
            )
        }

        const {
          count,
          error:
            queryError,
        } = await query

        if (queryError) {
          console.error(
            '[AuditLogContext] Failed to get total staff count:',
            queryError,
          )

          return 0
        }

        return count ?? 0
      },
      [],
    )

  /*
   * ============================================================
   * CONTEXT VALUE
   * ============================================================
   */

  const value =
    useMemo<AuditLogContextValue>(
      () => ({
        logs: auditLogs,

        auditLogs,

        loading,

        error,

        refreshLogs,

        logAction,

        getDepartmentLogs,

        getActionCount,

        getActiveStaffCount,

        getTotalStaffCount,
      }),
      [
        auditLogs,
        loading,
        error,
        refreshLogs,
        logAction,
        getDepartmentLogs,
        getActionCount,
        getActiveStaffCount,
        getTotalStaffCount,
      ],
    )

  return (
    <AuditLogContext.Provider
      value={value}
    >
      {children}
    </AuditLogContext.Provider>
  )
}

/*
 * ============================================================
 * HOOK
 * ============================================================
 */

export function useAuditLog() {
  const context =
    useContext(
      AuditLogContext,
    )

  if (!context) {
    throw new Error(
      'useAuditLog must be used inside AuditLogProvider',
    )
  }

  return context
}