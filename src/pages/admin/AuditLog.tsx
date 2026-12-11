
import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Filter,
  RefreshCw,
  Search,
  Shield,
  X,
} from 'lucide-react'

import { supabase } from '../../supabase/config'
import { getDisplayName } from '../../utils/fileNames'
import AdminLayout from '../../layouts/AdminLayout'
import { useAuditLog } from '../../context/AuditLogContext'

const PAGE_SIZE = 10
const TIME_ZONE = 'Asia/Manila'

type ActorProfile = {
  name: string
  role: string
}

function auditText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function parseTimestamp(value: unknown): Date | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value
  }

  if (typeof value !== 'string' || !value.trim()) {
    return null
  }

  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function dateInput(value: string | Date | null | undefined): string {
  const date = parseTimestamp(value)
  if (!date) return ''

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)

  const year = parts.find(p => p.type === 'year')?.value
  const month = parts.find(p => p.type === 'month')?.value
  const day = parts.find(p => p.type === 'day')?.value

  return year && month && day
    ? `${year}-${month}-${day}`
    : ''
}

function formatDate(value: string | Date | null | undefined): string {
  const date = parseTimestamp(value)
  if (!date) return '—'

  return date.toLocaleDateString('en-PH', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  })
}

function formatTime(value: string | Date | null | undefined): string {
  const date = parseTimestamp(value)
  if (!date) return '—'

  return date.toLocaleTimeString('en-PH', {
    timeZone: TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatDateTime(value: string | Date | null | undefined): string {
  if (!parseTimestamp(value)) return '—'
  return `${formatDate(value)} ${formatTime(value)}`
}

function matchesDateRange(
  timestamp: string,
  dateFrom: string,
  dateTo: string,
): boolean {
  if (!dateFrom && !dateTo) return true

  const recordDate = dateInput(timestamp)

  if (!recordDate) return false
  if (dateFrom && recordDate < dateFrom) return false
  if (dateTo && recordDate > dateTo) return false

  return true
}

function getActionClass(action: string): string {
  const value = auditText(action).toLowerCase()

  if (
    /ocr review confirmed|document restored|verify|verif|approve|success|login|confirm/.test(
      value,
    )
  ) {
    return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
  }

  if (/return|reject|delete|archive|trash/.test(value)) {
    return 'bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400'
  }

  if (/upload|submit|create/.test(value)) {
    return 'bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400'
  }

  if (/update|edit|change/.test(value)) {
    return 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400'
  }

  return 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
}

function getRoleClass(role: string): string {
  const value = role.toLowerCase()

  if (value === 'staff') {
    return 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400'
  }

  if (value === 'admin' || value === 'super-admin') {
    return 'bg-purple-50 text-purple-700 dark:bg-purple-500/10 dark:text-purple-400'
  }

  return 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
}

function escapeReportHtml(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function escapeCsv(value: unknown): string {
  return `"${String(value ?? '').replaceAll('"', '""')}"`
}

export default function AuditLog() {
  const { auditLogs, loading, error, refreshLogs } = useAuditLog()

  type Log = (typeof auditLogs)[number]

  const [actorProfiles, setActorProfiles] = useState<
    Record<string, ActorProfile>
  >({})

  const [documentFilenames, setDocumentFilenames] = useState<
    Record<string, string>
  >({})

  const [searchTerm, setSearchTerm] = useState('')
  const [actionFilter, setActionFilter] = useState('all')
  const [roleFilter, setRoleFilter] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [showFilters, setShowFilters] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null)

  // Resolve actors using their profile information.
  useEffect(() => {
    let active = true

    const loadActors = async () => {
      const { data, error: profileError } = await supabase
        .from('profiles')
        .select('id, full_name, role')

      if (profileError) {
        console.warn(
          '[Admin Audit Log] Could not resolve actors:',
          profileError.message,
        )
        return
      }

      const byId = new Map<string, ActorProfile>()
      const byName = new Map<string, ActorProfile[]>()

      for (const profile of data ?? []) {
        const name = auditText(profile.full_name)
        const role = auditText(profile.role).toLowerCase()
        const entry = { name, role }

        byId.set(String(profile.id), entry)

        if (name) {
          const key = name.toLowerCase()
          byName.set(key, [...(byName.get(key) ?? []), entry])
        }
      }

      const resolved: Record<string, ActorProfile> = {}

      for (const log of auditLogs) {
        const metadata = log.metadata ?? {}

        const actorId =
          auditText(metadata.actorUserId) ||
          auditText(metadata.actor_user_id) ||
          auditText(metadata.userId) ||
          auditText(metadata.user_id)

        const exact = actorId ? byId.get(actorId) : undefined

        const actorName =
          auditText(log.actor) ||
          auditText(log.userName)

        const matches = byName.get(actorName.toLowerCase()) ?? []
        const unique = matches.length === 1 ? matches[0] : undefined

        const actor = exact ?? unique

        if (actor) resolved[log.id] = actor
      }

      if (active) setActorProfiles(resolved)
    }

    void loadActors()

    return () => {
      active = false
    }
  }, [auditLogs])

  // Resolve filenames from accessible documents.
  useEffect(() => {
    const ids = [
      ...new Set(
        auditLogs
          .map(log => log.documentId)
          .filter((id): id is string => Boolean(id)),
      ),
    ]

    if (!ids.length) {
      setDocumentFilenames({})
      return
    }

    let active = true

    const loadFilenames = async () => {
      const found: Record<string, string> = {}

      for (let i = 0; i < ids.length; i += 100) {
        const { data, error: documentError } = await supabase
          .from('documents')
          .select('id, file_name')
          .in('id', ids.slice(i, i + 100))

        if (documentError) {
          console.warn(
            '[Admin Audit Log] Cannot resolve filenames:',
            documentError.message,
          )
          continue
        }

        for (const row of data ?? []) {
          if (row.file_name) {
            found[String(row.id)] = String(row.file_name)
          }
        }
      }

      if (active) setDocumentFilenames(found)
    }

    void loadFilenames()

    return () => {
      active = false
    }
  }, [auditLogs])

  const actorFor = (log: Log): string => {
    return (
      actorProfiles[log.id]?.name ||
      auditText(log.actor) ||
      auditText(log.userName) ||
      '—'
    )
  }

  const roleFor = (log: Log): string => {
    const metadata = log.metadata ?? {}

    const profileRole = actorProfiles[log.id]?.role

    const storedRole =
      auditText(metadata.userRole) ||
      auditText(metadata.user_role)

    const role = (profileRole || storedRole).toLowerCase()

    if (
      role === 'admin' ||
      role === 'super-admin' ||
      role === 'department admin'
    ) {
      return 'Admin'
    }

    if (role === 'staff') return 'Staff'

    return '—'
  }

  const filename = (log: Log): string => {
    const metadata = log.metadata ?? {}

    const isFolder =
      auditText(log.action).toLowerCase().includes('folder') ||
      auditText(log.category).toLowerCase().includes('folder')

    if (isFolder) {
      return (
        auditText(metadata.folderName) ||
        auditText(log.target) ||
        '—'
      )
    }

    if (log.documentId && documentFilenames[log.documentId]) {
      return getDisplayName({
        file_name: documentFilenames[log.documentId],
      })
    }

    const explicit = [
      metadata.fileName,
      metadata.filename,
      metadata.file_name,
      metadata.originalFileName,
      metadata.original_filename,
      metadata.originalName,
    ]
      .map(auditText)
      .find(Boolean)

    if (explicit) {
      return getDisplayName({ file_name: explicit })
    }

    const candidates = [
      log.documentName,
      log.target,
    ].map(auditText)

    return (
      candidates.find(value => /\.[a-z0-9]{1,12}$/i.test(value)) ||
      candidates.find(Boolean) ||
      '—'
    )
  }

  const detailsFor = (log: Log): string => {
    const metadata = log.metadata ?? {}

    const explicit =
      auditText(metadata.details) ||
      auditText(log.details)

    if (explicit && explicit !== auditText(log.target)) {
      return explicit
    }

    const previous = auditText(metadata.previousStatus)
    const next = auditText(metadata.newStatus)

    if (previous && next) {
      return `Status changed from ${previous} to ${next}.`
    }

    return log.action
      ? `${log.action}.`
      : 'No additional details recorded.'
  }

  const recipientFor = (log: Log): string => {
    const metadata = log.metadata ?? {}

    return (
      auditText(metadata.recipientName) ||
      auditText(metadata.returnedTo) ||
      '—'
    )
  }

  const actions = useMemo(
    () =>
      [
        ...new Set(
          auditLogs
            .map(log => log.action)
            .filter(Boolean),
        ),
      ].sort(),
    [auditLogs],
  )

  // Filter first, then sort and paginate.
  const filteredLogs = useMemo(() => {
    const search = searchTerm.trim().toLowerCase()

    return auditLogs
      .filter(log => {
        const matchesSearch =
          !search ||
          [
            log.action,
            log.category,
            actorFor(log),
            log.target,
            filename(log),
            detailsFor(log),
            recipientFor(log),
            log.department,
          ].some(value =>
            auditText(value).toLowerCase().includes(search),
          )

        const matchesAction =
          actionFilter === 'all' ||
          log.action === actionFilter

        const matchesRole =
          roleFilter === 'all' ||
          roleFor(log).toLowerCase() === roleFilter

        const matchesDate = matchesDateRange(
          log.timestamp,
          dateFrom,
          dateTo,
        )

        return (
          matchesSearch &&
          matchesAction &&
          matchesRole &&
          matchesDate
        )
      })
      .sort((a, b) => {
        const first = parseTimestamp(a.timestamp)?.getTime() ?? 0
        const second = parseTimestamp(b.timestamp)?.getTime() ?? 0
        return second - first
      })
  }, [
    auditLogs,
    searchTerm,
    actionFilter,
    roleFilter,
    dateFrom,
    dateTo,
    actorProfiles,
    documentFilenames,
  ])

  useEffect(() => {
    setCurrentPage(1)
  }, [
    searchTerm,
    actionFilter,
    roleFilter,
    dateFrom,
    dateTo,
  ])

  const totalPages = Math.max(
    1,
    Math.ceil(filteredLogs.length / PAGE_SIZE),
  )

  const safePage = Math.min(currentPage, totalPages)

  const paginatedLogs = filteredLogs.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )

  const startItem = filteredLogs.length
    ? (safePage - 1) * PAGE_SIZE + 1
    : 0

  const endItem = Math.min(
    safePage * PAGE_SIZE,
    filteredLogs.length,
  )

  const selectedLog =
    auditLogs.find(log => log.id === selectedLogId) ?? null

  const hasFilters = Boolean(
    searchTerm ||
    actionFilter !== 'all' ||
    roleFilter !== 'all' ||
    dateFrom ||
    dateTo,
  )

  const today = dateInput(new Date())

  const todayCount = auditLogs.filter(
    log => dateInput(log.timestamp) === today,
  ).length

  const documentActivityCount = auditLogs.filter(
    log =>
      /document|upload|submit|ocr|review/i.test(
        `${log.action} ${log.category}`,
      ),
  ).length

  const securityActivityCount = auditLogs.filter(
    log =>
      /security|login|logout|password/i.test(
        `${log.action} ${log.category}`,
      ),
  ).length

  const clearFilters = () => {
    setSearchTerm('')
    setActionFilter('all')
    setRoleFilter('all')
    setDateFrom('')
    setDateTo('')
    setCurrentPage(1)
  }

  const handleRefresh = async () => {
    setIsRefreshing(true)

    try {
      await refreshLogs()
    } finally {
      setIsRefreshing(false)
    }
  }

  const exportCsv = () => {
    if (!filteredLogs.length) return

    const headers = [
      'Date',
      'Time',
      'Action',
      'Role',
      'Document / Target',
      'Details',
      'Performed By',
      'Recipient / Returned To',
    ]

    const rows = filteredLogs.map(log => [
      formatDate(log.timestamp),
      formatTime(log.timestamp),
      log.action,
      roleFor(log),
      filename(log),
      detailsFor(log),
      actorFor(log),
      recipientFor(log),
    ])

    const csv =
      '\uFEFF' +
      [headers, ...rows]
        .map(row => row.map(escapeCsv).join(','))
        .join('\r\n')

    const url = URL.createObjectURL(
      new Blob([csv], {
        type: 'text/csv;charset=utf-8;',
      }),
    )

    const link = document.createElement('a')
    link.href = url
    link.download = `admin-audit-log-${today}.csv`

    document.body.appendChild(link)
    link.click()
    link.remove()

    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const printReport = () => {
    if (!filteredLogs.length) return

    const popup = window.open(
      '',
      '_blank',
      'width=1100,height=800',
    )

    if (!popup) {
      window.alert('Please allow pop-ups to print the audit report.')
      return
    }

    const rows = filteredLogs
      .map(log => `
        <tr>
          <td>${escapeReportHtml(formatDate(log.timestamp))}</td>
          <td>${escapeReportHtml(formatTime(log.timestamp))}</td>
          <td>${escapeReportHtml(log.action)}</td>
          <td>${escapeReportHtml(roleFor(log))}</td>
          <td>${escapeReportHtml(filename(log))}</td>
          <td>${escapeReportHtml(detailsFor(log))}</td>
          <td>${escapeReportHtml(actorFor(log))}</td>
          <td>${escapeReportHtml(recipientFor(log))}</td>
        </tr>
      `)
      .join('')

    const filterSummary = [
      searchTerm ? `Search: ${searchTerm}` : '',
      actionFilter !== 'all' ? `Action: ${actionFilter}` : '',
      roleFilter !== 'all' ? `Role: ${roleFilter}` : '',
      dateFrom ? `Date From: ${dateFrom}` : '',
      dateTo ? `Date To: ${dateTo}` : '',
    ]
      .filter(Boolean)
      .join(' | ')

    popup.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>Admin Audit Log Report</title>
          <style>
            @page { size: A4 landscape; margin: 12mm; }
            * { box-sizing: border-box; }
            body {
              font-family: Arial, sans-serif;
              color: #111827;
              font-size: 11px;
              margin: 0;
            }
            .header {
              text-align: center;
              margin-bottom: 18px;
            }
            h1 { font-size: 20px; margin: 0; }
            h2 { font-size: 15px; margin: 5px 0; }
            p { color: #4b5563; }
            .summary {
              padding: 10px;
              margin-bottom: 12px;
              background: #f3f4f6;
              border: 1px solid #d1d5db;
            }
            table {
              width: 100%;
              border-collapse: collapse;
            }
            th, td {
              border: 1px solid #d1d5db;
              padding: 6px;
              text-align: left;
              vertical-align: top;
              overflow-wrap: anywhere;
            }
            th { background: #e5e7eb; }
            tr { page-break-inside: avoid; }
            .footer {
              margin-top: 16px;
              text-align: right;
              color: #6b7280;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Technological Institute of the Philippines</h1>
            <h2>T.I.Pro-File Documentation Management System</h2>
            <p>Admin Audit Log Report</p>
            <p>Generated: ${escapeReportHtml(formatDateTime(new Date()))}</p>
          </div>

          <div class="summary">
            <strong>Total Activities:</strong> ${filteredLogs.length}
            ${
              filterSummary
                ? `<p><strong>Filters:</strong> ${escapeReportHtml(filterSummary)}</p>`
                : ''
            }
          </div>

          <table>
            <thead>
              <tr>
                ${[
                  'Date',
                  'Time',
                  'Action',
                  'Role',
                  'Document / Target',
                  'Details',
                  'Performed By',
                  'Recipient / Returned To',
                ].map(header => `<th>${header}</th>`).join('')}
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>

          <div class="footer">
            T.I.Pro-File — Admin Audit Log
          </div>
        </body>
      </html>
    `)

    popup.document.close()
    popup.focus()
    popup.print()
  }

  const fieldClass =
    'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:focus:ring-blue-500/10'

  const panelClass =
    'rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900'

  const headers = [
    'Date & Time',
    'Action',
    'Role',
    'Document / Target',
    'Details',
    'Performed By',
    'Recipient / Returned To',
  ]

  return (
    <AdminLayout>
      <div className="min-h-full bg-slate-50 p-4 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100 sm:p-5 lg:p-6">
        <div className="mx-auto w-full max-w-[1600px]">

          {/* HEADER */}
          <div className="mb-5 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <div className="mb-1 flex items-center gap-2">
                <Shield className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                <h1 className="text-2xl font-bold tracking-tight">
                  Audit Log
                </h1>
              </div>

              <p className="text-sm text-slate-500 dark:text-slate-400">
                Monitor and review administrative activities in real time.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleRefresh()}
                disabled={isRefreshing || loading}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <RefreshCw
                  className={`h-4 w-4 ${
                    isRefreshing || loading ? 'animate-spin' : ''
                  }`}
                />
                Refresh
              </button>

              <button
                type="button"
                onClick={exportCsv}
                disabled={!filteredLogs.length}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                Export CSV
              </button>

              <button
                type="button"
                onClick={printReport}
                disabled={!filteredLogs.length}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <FileText className="h-4 w-4" />
                Print Report
              </button>
            </div>
          </div>

          {/* STATISTICS */}
          <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: 'Total Activities',
                value: auditLogs.length,
                icon: Activity,
                color: 'text-blue-600 dark:text-blue-400',
                background: 'bg-blue-50 dark:bg-blue-500/10',
              },
              {
                label: 'Today',
                value: todayCount,
                icon: Calendar,
                color: 'text-emerald-600 dark:text-emerald-400',
                background: 'bg-emerald-50 dark:bg-emerald-500/10',
              },
              {
                label: 'Document Activity',
                value: documentActivityCount,
                icon: FileText,
                color: 'text-purple-600 dark:text-purple-400',
                background: 'bg-purple-50 dark:bg-purple-500/10',
              },
              {
                label: 'Security Activity',
                value: securityActivityCount,
                icon: Shield,
                color: 'text-amber-600 dark:text-amber-400',
                background: 'bg-amber-50 dark:bg-amber-500/10',
              },
            ].map(item => {
              const Icon = item.icon

              return (
                <div
                  key={item.label}
                  className={`${panelClass} p-4`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {item.label}
                      </p>
                      <p className="mt-1 text-2xl font-bold">
                        {item.value}
                      </p>
                    </div>

                    <div className={`rounded-lg p-2.5 ${item.background}`}>
                      <Icon className={`h-5 w-5 ${item.color}`} />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* MAIN PANEL */}
          <div className={`${panelClass} overflow-hidden`}>

            {/* SEARCH */}
            <div className="border-b border-slate-200 p-4 dark:border-slate-800">
              <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
                <div className="relative min-w-0 flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                  <input
                    type="text"
                    value={searchTerm}
                    onChange={event =>
                      setSearchTerm(event.target.value)
                    }
                    placeholder="Search activities, documents, actions..."
                    className={`${fieldClass} pl-9 pr-9`}
                  />

                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm('')}
                      aria-label="Clear search"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setShowFilters(value => !value)}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition ${
                    showFilters || hasFilters
                      ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-400'
                      : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                  }`}
                >
                  <Filter className="h-4 w-4" />
                  Filters
                </button>
              </div>

              {/* FILTER CONTROLS */}
              {showFilters && (
                <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 md:grid-cols-2 lg:grid-cols-4 dark:border-slate-800">
                  <div>
                    <label
                      htmlFor="admin-audit-action"
                      className="mb-1 block text-xs font-semibold text-slate-500"
                    >
                      Action
                    </label>

                    <select
                      id="admin-audit-action"
                      value={actionFilter}
                      onChange={event =>
                        setActionFilter(event.target.value)
                      }
                      className={fieldClass}
                    >
                      <option value="all">All Actions</option>

                      {actions.map(action => (
                        <option key={action} value={action}>
                          {action}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="admin-audit-role"
                      className="mb-1 block text-xs font-semibold text-slate-500"
                    >
                      Role
                    </label>

                    <select
                      id="admin-audit-role"
                      value={roleFilter}
                      onChange={event =>
                        setRoleFilter(event.target.value)
                      }
                      className={fieldClass}
                    >
                      <option value="all">All Roles</option>
                      <option value="admin">Admin Only</option>
                      <option value="staff">Staff Only</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="admin-audit-from"
                      className="mb-1 block text-xs font-semibold text-slate-500"
                    >
                      Date From
                    </label>

                    <input
                      id="admin-audit-from"
                      type="date"
                      value={dateFrom}
                      max={dateTo || undefined}
                      onChange={event =>
                        setDateFrom(event.target.value)
                      }
                      className={fieldClass}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-audit-to"
                      className="mb-1 block text-xs font-semibold text-slate-500"
                    >
                      Date To
                    </label>

                    <input
                      id="admin-audit-to"
                      type="date"
                      value={dateTo}
                      min={dateFrom || undefined}
                      onChange={event =>
                        setDateTo(event.target.value)
                      }
                      className={fieldClass}
                    />
                  </div>
                </div>
              )}

              {/* ACTIVE FILTERS */}
              {hasFilters && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="text-xs text-slate-500">
                    Active filters:
                  </span>

                  {searchTerm && (
                    <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 dark:bg-blue-500/10 dark:text-blue-400">
                      Search: {searchTerm}
                    </span>
                  )}

                  {actionFilter !== 'all' && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs dark:bg-slate-800">
                      Action: {actionFilter}
                    </span>
                  )}

                  {roleFilter !== 'all' && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs dark:bg-slate-800">
                      Role: {roleFilter === 'admin' ? 'Admin Only' : 'Staff Only'}
                    </span>
                  )}

                  {dateFrom && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs dark:bg-slate-800">
                      Date From: {dateFrom}
                    </span>
                  )}

                  {dateTo && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs dark:bg-slate-800">
                      Date To: {dateTo}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={clearFilters}
                    className="ml-1 inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                  >
                    <X className="h-3.5 w-3.5" />
                    Clear all
                  </button>
                </div>
              )}

              {dateFrom && dateTo && dateFrom > dateTo && (
                <p className="mt-3 text-xs font-medium text-red-600">
                  Date From cannot be later than Date To.
                </p>
              )}

              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Showing <strong>{filteredLogs.length}</strong> of{' '}
                <strong>{auditLogs.length}</strong> activities
              </p>
            </div>

            {/* ERROR */}
            {error && (
              <div className="m-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                Unable to load audit activity: {error}
              </div>
            )}

            {/* TABLE */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px] text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/70">
                  <tr className="border-b border-slate-200 dark:border-slate-700">
                    {headers.map(header => (
                      <th
                        key={header}
                        className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {loading && !auditLogs.length ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-6 py-16 text-center text-sm text-slate-500"
                      >
                        Loading audit activities...
                      </td>
                    </tr>
                  ) : !paginatedLogs.length ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-16">
                        <div className="flex flex-col items-center justify-center text-center">
                          <div className="mb-3 rounded-full bg-slate-100 p-4 dark:bg-slate-800">
                            <Activity className="h-7 w-7 text-slate-400" />
                          </div>

                          <h3 className="text-sm font-semibold">
                            No audit activities found
                          </h3>

                          <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
                            Try changing your search or date range,
                            or refresh the audit log.
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    paginatedLogs.map(log => (
                      <tr
                        key={log.id}
                        onClick={() => setSelectedLogId(log.id)}
                        className="cursor-pointer transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      >
                        <td className="whitespace-nowrap px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-slate-400" />

                            <div>
                              <p className="text-sm font-medium">
                                {formatDate(log.timestamp)}
                              </p>
                              <p className="text-xs text-slate-500">
                                {formatTime(log.timestamp)}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getActionClass(log.action)}`}
                          >
                            {log.action || 'Unknown'}
                          </span>
                        </td>

                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${getRoleClass(roleFor(log))}`}
                          >
                            {roleFor(log)}
                          </span>
                        </td>

                        <td className="max-w-[260px] px-4 py-3">
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4 shrink-0 text-slate-400" />
                            <p
                              className="truncate text-sm font-medium"
                              title={filename(log)}
                            >
                              {filename(log)}
                            </p>
                          </div>
                        </td>

                        <td className="max-w-[320px] px-4 py-3">
                          <p
                            className="truncate text-sm text-slate-600 dark:text-slate-300"
                            title={detailsFor(log)}
                          >
                            {detailsFor(log)}
                          </p>
                        </td>

                        <td className="px-4 py-3">
                          <p className="text-sm font-medium">
                            {actorFor(log)}
                          </p>
                        </td>

                        <td className="max-w-[220px] px-4 py-3">
                          <p className="truncate text-sm text-slate-600 dark:text-slate-300">
                            {recipientFor(log)}
                          </p>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* PAGINATION */}
            <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Showing {startItem}–{endItem} of{' '}
                {filteredLogs.length} activities
              </p>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage(value => Math.max(1, value - 1))
                  }
                  disabled={safePage === 1}
                  aria-label="Previous page"
                  className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                {Array.from(
                  { length: totalPages },
                  (_, index) => index + 1,
                )
                  .filter(page =>
                    page === 1 ||
                    page === totalPages ||
                    Math.abs(page - safePage) <= 1,
                  )
                  .map((page, index, pages) => {
                    const previousPage = pages[index - 1]

                    return (
                      <div key={page} className="flex items-center gap-1">
                        {previousPage &&
                          page - previousPage > 1 && (
                            <span className="px-1 text-slate-400">
                              ...
                            </span>
                          )}

                        <button
                          type="button"
                          onClick={() => setCurrentPage(page)}
                          className={`min-w-9 rounded-lg px-3 py-2 text-sm font-medium transition ${
                            safePage === page
                              ? 'bg-blue-600 text-white'
                              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                          }`}
                        >
                          {page}
                        </button>
                      </div>
                    )
                  })}

                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage(value =>
                      Math.min(totalPages, value + 1),
                    )
                  }
                  disabled={safePage === totalPages}
                  aria-label="Next page"
                  className="rounded-lg border border-slate-200 p-2 text-slate-600 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* ACTIVITY DETAILS MODAL */}
          {selectedLog && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
              onMouseDown={event => {
                if (event.target === event.currentTarget) {
                  setSelectedLogId(null)
                }
              }}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Activity Details"
                className="w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                  <div>
                    <h2 className="text-lg font-semibold">
                      Activity Details
                    </h2>
                    <p className="text-xs text-slate-500">
                      {formatDateTime(selectedLog.timestamp)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedLogId(null)}
                    aria-label="Close"
                    className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="max-h-[70vh] space-y-4 overflow-y-auto p-5">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <p className="mb-1 text-xs font-medium uppercase text-slate-500">
                        Action
                      </p>
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getActionClass(selectedLog.action)}`}
                      >
                        {selectedLog.action || 'Unknown'}
                      </span>
                    </div>

                    <div>
                      <p className="mb-1 text-xs font-medium uppercase text-slate-500">
                        Role
                      </p>
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${getRoleClass(roleFor(selectedLog))}`}
                      >
                        {roleFor(selectedLog)}
                      </span>
                    </div>

                    <div>
                      <p className="mb-1 text-xs font-medium uppercase text-slate-500">
                        Performed By
                      </p>
                      <p className="text-sm font-medium">
                        {actorFor(selectedLog)}
                      </p>
                    </div>

                    <div>
                      <p className="mb-1 text-xs font-medium uppercase text-slate-500">
                        Target
                      </p>
                      <p className="break-words text-sm">
                        {filename(selectedLog)}
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="mb-1 text-xs font-medium uppercase text-slate-500">
                      Document
                    </p>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800">
                      <p className="break-words text-sm font-medium">
                        {filename(selectedLog)}
                      </p>

                      {selectedLog.documentId && (
                        <p className="mt-1 break-all text-xs text-slate-500">
                          ID: {selectedLog.documentId}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <p className="mb-1 text-xs font-medium uppercase text-slate-500">
                      Details
                    </p>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800">
                      <p className="whitespace-pre-wrap break-words text-sm leading-6">
                        {detailsFor(selectedLog)}
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="mb-1 text-xs font-medium uppercase text-slate-500">
                      Recipient / Returned To
                    </p>
                    <p className="text-sm">
                      {recipientFor(selectedLog)}
                    </p>
                  </div>

                  {selectedLog.department && (
                    <div>
                      <p className="mb-1 text-xs font-medium uppercase text-slate-500">
                        Department
                      </p>
                      <p className="text-sm">
                        {selectedLog.department}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex justify-end border-t border-slate-200 px-5 py-4 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setSelectedLogId(null)}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  )
}
