
import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Filter,
  Printer,
  RefreshCw,
  Search,
  Shield,
  X,
} from 'lucide-react'

import StaffLayout from '../../layouts/StaffLayout'
import { useAuditLog } from '../../context/AuditLogContext'
import { useAuthContext } from '../../context/AuthContext'
import { supabase } from '../../supabase/config'
import { getDisplayName } from '../../utils/fileNames'

const PAGE_SIZE = 10
const TIME_ZONE = 'Asia/Manila'

const text = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : ''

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

function dateInput(value: string): string {
  const date = parseTimestamp(value)
  if (!date) return ''

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)

  const year = parts.find(part => part.type === 'year')?.value
  const month = parts.find(part => part.type === 'month')?.value
  const day = parts.find(part => part.type === 'day')?.value

  return year && month && day
    ? `${year}-${month}-${day}`
    : ''
}

function formatDate(value: string): string {
  const date = parseTimestamp(value)

  if (!date) return '—'

  return date.toLocaleDateString('en-PH', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  })
}

function formatTime(value: string): string {
  const date = parseTimestamp(value)

  if (!date) return '—'

  return date.toLocaleTimeString('en-PH', {
    timeZone: TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
  })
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

function actionColor(action: string): string {
  const value = action.toLowerCase()

  if (
    /ocr review confirmed|document restored|approve|verif|confirm|login/.test(value)
  ) {
    return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
  }

  if (/reject|return|delete|trash/.test(value)) {
    return 'bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400'
  }

  if (/upload|submit|create/.test(value)) {
    return 'bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400'
  }

  if (/edit|update|change/.test(value)) {
    return 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400'
  }

  return 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function csvCell(value: unknown): string {
  return `"${String(value ?? '').replaceAll('"', '""')}"`
}

export default function StaffAuditLog() {
  const {
    auditLogs,
    loading,
    error,
    refreshLogs,
  } = useAuditLog()

  const {
    currentUser,
    userProfile,
  } = useAuthContext()

  const currentId = currentUser?.id ?? ''

  const profileName =
    text(userProfile?.fullName) ||
    text(userProfile?.email)

  const [search, setSearch] = useState('')
  const [actionFilter, setActionFilter] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [page, setPage] = useState(1)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const [fileNames, setFileNames] = useState<Record<string, string>>({})

  type Log = (typeof auditLogs)[number]

  // Only display records authorized for this staff account.
  const ownLogs = useMemo(() => {
    if (!currentId) return []

    return auditLogs.filter(log => {
      const metadata = log.metadata ?? {}

      const actorId =
        text(metadata.actorUserId) ||
        text(metadata.actor_user_id) ||
        text(metadata.userId) ||
        text(metadata.user_id)

      // Legacy records without actor IDs are expected to
      // have already been scoped by AuditLogContext.
      return !actorId || actorId === currentId
    })
  }, [auditLogs, currentId])

  // Resolve document names for display.
  useEffect(() => {
    const ids = [
      ...new Set(
        ownLogs
          .map(log => log.documentId)
          .filter((id): id is string => Boolean(id)),
      ),
    ]

    if (!ids.length) {
      setFileNames({})
      return
    }

    let active = true

    const load = async () => {
      const found: Record<string, string> = {}

      for (let i = 0; i < ids.length; i += 100) {
        const { data } = await supabase
          .from('documents')
          .select('id, file_name')
          .in('id', ids.slice(i, i + 100))

        for (const row of data ?? []) {
          if (row.file_name) {
            found[String(row.id)] = String(row.file_name)
          }
        }
      }

      if (active) setFileNames(found)
    }

    void load()

    return () => {
      active = false
    }
  }, [ownLogs])

  const actor = (log: Log): string =>
    text(log.actor) ||
    text(log.userName) ||
    profileName ||
    'Unknown user'

  const filename = (log: Log): string => {
    const metadata = log.metadata ?? {}

    const storedFileName = fileNames[log.documentId ?? '']
    if (storedFileName) {
      return getDisplayName({ file_name: storedFileName })
    }

    const candidates = [
      metadata.fileName,
      metadata.file_name,
      metadata.originalFileName,
      log.documentName,
      log.target,
    ]

    const values = candidates.map(text)

    const bestMatch =
      values.find(value => /\.[a-z0-9]{1,12}$/i.test(value)) ||
      values.find(Boolean)

    return bestMatch
      ? getDisplayName({ file_name: bestMatch })
      : '—'
  }

  const details = (log: Log): string =>
    text(log.metadata?.details) ||
    text(log.details) ||
    '—'

  const actionOptions = useMemo(
    () =>
      [
        ...new Set(
          ownLogs
            .map(log => log.action)
            .filter(Boolean),
        ),
      ].sort(),
    [ownLogs],
  )

  // Apply every filter before sorting and pagination.
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()

    return ownLogs
      .filter(log => {
        const matchesSearch =
          !query ||
          [
            log.action,
            filename(log),
            details(log),
            actor(log),
          ].some(value =>
            value.toLowerCase().includes(query),
          )

        const matchesAction =
          actionFilter === 'all' ||
          log.action === actionFilter

        const matchesDate = matchesDateRange(
          log.timestamp,
          dateFrom,
          dateTo,
        )

        return (
          matchesSearch &&
          matchesAction &&
          matchesDate
        )
      })
      .sort((a, b) => {
        const first = parseTimestamp(a.timestamp)?.getTime() ?? 0
        const second = parseTimestamp(b.timestamp)?.getTime() ?? 0
        return second - first
      })
  }, [
    ownLogs,
    search,
    actionFilter,
    dateFrom,
    dateTo,
    fileNames,
    profileName,
  ])

  useEffect(() => {
    setPage(1)
  }, [
    search,
    actionFilter,
    dateFrom,
    dateTo,
  ])

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE),
  )

  const safePage = Math.min(page, totalPages)

  const visible = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )

  const selected = ownLogs.find(
    log => log.id === selectedId,
  )

  const hasFilters = Boolean(
    search ||
    actionFilter !== 'all' ||
    dateFrom ||
    dateTo,
  )

  const clearFilters = () => {
    setSearch('')
    setActionFilter('all')
    setDateFrom('')
    setDateTo('')
    setPage(1)
  }

  const today = dateInput(new Date().toISOString())

  const todayCount = ownLogs.filter(
    log => dateInput(log.timestamp) === today,
  ).length

  const documentCount = ownLogs.filter(
    log =>
      /document|upload|submit|ocr|review/i.test(
        `${log.action} ${log.category}`,
      ),
  ).length

  const securityCount = ownLogs.filter(
    log =>
      /security|login|logout|password/i.test(
        `${log.action} ${log.category}`,
      ),
  ).length

  const exportCsv = () => {
    const rows = [
      [
        'Date & Time',
        'Action',
        'Document / Target',
        'Details',
        'Performed By',
      ],
      ...filtered.map(log => [
        `${formatDate(log.timestamp)} ${formatTime(log.timestamp)}`,
        log.action,
        filename(log),
        details(log),
        actor(log),
      ]),
    ]

    const csv =
      '\uFEFF' +
      rows
        .map(row => row.map(csvCell).join(','))
        .join('\r\n')

    const url = URL.createObjectURL(
      new Blob([csv], {
        type: 'text/csv;charset=utf-8;',
      }),
    )

    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `staff-audit-log-${today}.csv`
    anchor.click()

    window.setTimeout(() => {
      URL.revokeObjectURL(url)
    }, 1000)
  }

  const printReport = () => {
    const popup = window.open(
      '',
      '_blank',
      'width=1100,height=800',
    )

    if (!popup) {
      window.alert(
        'Please allow pop-ups to print the audit report.',
      )
      return
    }

    const rows = filtered
      .map(log => `
        <tr>
          <td>${escapeHtml(
            `${formatDate(log.timestamp)} ${formatTime(log.timestamp)}`,
          )}</td>
          <td>${escapeHtml(log.action)}</td>
          <td>${escapeHtml(filename(log))}</td>
          <td>${escapeHtml(details(log))}</td>
          <td>${escapeHtml(actor(log))}</td>
        </tr>
      `)
      .join('')

    popup.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>Staff Audit Log Report</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              color: #111827;
              padding: 25px;
            }
            h1 { font-size: 22px; }
            p { color: #64748b; }
            table {
              width: 100%;
              border-collapse: collapse;
              font-size: 11px;
            }
            th {
              background: #1e293b;
              color: white;
              text-align: left;
            }
            td, th {
              border: 1px solid #cbd5e1;
              padding: 9px;
              vertical-align: top;
            }
            tr:nth-child(even) {
              background: #f8fafc;
            }
            @page { size: A4 landscape; }
          </style>
        </head>
        <body>
          <h1>T.I.Pro-File — Staff Audit Log</h1>
          <p>
            Generated ${escapeHtml(
              new Date().toLocaleString('en-PH', {
                timeZone: TIME_ZONE,
              }),
            )}
            · ${filtered.length} activities
          </p>
          <table>
            <thead>
              <tr>
                <th>Date & Time</th>
                <th>Action</th>
                <th>Document / Target</th>
                <th>Details</th>
                <th>Performed By</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </body>
      </html>
    `)

    popup.document.close()
    popup.focus()
    popup.print()
  }

  const fieldClass =
    'h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-yellow-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'

  const panelClass =
    'rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900'

  return (
    <StaffLayout>
      <div className="w-full space-y-4 px-3 py-3 sm:px-4 sm:py-4">

        {/* HEADER */}
        <div className={`${panelClass} flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between`}>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-yellow-400/20 p-2.5 text-yellow-600 dark:text-yellow-300">
              <Activity className="h-5 w-5" />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                Audit Log
              </h1>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Review activities performed by your staff account.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowFilters(value => !value)}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              <Filter className="h-4 w-4" />
              Filters
            </button>

            <button
              type="button"
              onClick={exportCsv}
              disabled={!filtered.length}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
            >
              <Download className="h-4 w-4" />
              Download CSV
            </button>

            <button
              type="button"
              onClick={printReport}
              disabled={!filtered.length}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-yellow-500 px-3 text-sm font-semibold text-white hover:bg-yellow-600 disabled:opacity-40"
            >
              <Printer className="h-4 w-4" />
              Print Report
            </button>
          </div>
        </div>

        {/* SEARCH AND FILTERS */}
        <div className={`${panelClass} p-4`}>
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />

              <input
                value={search}
                onChange={event => setSearch(event.target.value)}
                placeholder="Search action, document, details, or performer..."
                className={`${fieldClass} pl-9`}
              />
            </div>

            <button
              type="button"
              onClick={() => void refreshLogs()}
              disabled={loading}
              title="Refresh audit log"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-500 disabled:opacity-40 dark:border-slate-700"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
              />
            </button>
          </div>

          {showFilters && (
            <div className="mt-4 grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-3 dark:border-slate-800">
              <div>
                <label
                  htmlFor="staff-audit-action"
                  className="mb-1 block text-xs font-semibold text-slate-500"
                >
                  Action
                </label>

                <select
                  id="staff-audit-action"
                  value={actionFilter}
                  onChange={event =>
                    setActionFilter(event.target.value)
                  }
                  className={fieldClass}
                >
                  <option value="all">All Actions</option>

                  {actionOptions.map(action => (
                    <option key={action} value={action}>
                      {action}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="staff-audit-date-from"
                  className="mb-1 block text-xs font-semibold text-slate-500"
                >
                  Date From
                </label>

                <input
                  id="staff-audit-date-from"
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
                  htmlFor="staff-audit-date-to"
                  className="mb-1 block text-xs font-semibold text-slate-500"
                >
                  Date To
                </label>

                <input
                  id="staff-audit-date-to"
                  type="date"
                  value={dateTo}
                  min={dateFrom || undefined}
                  onChange={event =>
                    setDateTo(event.target.value)
                  }
                  className={fieldClass}
                />
              </div>

              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="flex items-center gap-1 text-xs font-medium text-yellow-600"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear Filters
                </button>
              )}
            </div>
          )}

          {dateFrom && dateTo && dateFrom > dateTo && (
            <p className="mt-3 text-xs font-medium text-red-600">
              Date From cannot be later than Date To.
            </p>
          )}

          <p className="mt-3 text-xs text-slate-500">
            Showing <strong>{filtered.length}</strong> of{' '}
            <strong>{ownLogs.length}</strong> activities
          </p>
        </div>

        {/* ERRORS */}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            Unable to load audit activity: {error}
          </div>
        )}

        {/* STATISTICS */}
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: 'Total Activities',
              value: ownLogs.length,
              icon: Activity,
            },
            {
              label: "Today's Activities",
              value: todayCount,
              icon: Clock,
            },
            {
              label: 'Document Activities',
              value: documentCount,
              icon: FileText,
            },
            {
              label: 'Security Activities',
              value: securityCount,
              icon: Shield,
            },
          ].map(item => {
            const Icon = item.icon

            return (
              <div
                key={item.label}
                className={`${panelClass} flex items-center justify-between p-4`}
              >
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {item.label}
                  </p>

                  <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                    {item.value}
                  </p>
                </div>

                <div className="rounded-xl bg-yellow-400/10 p-2.5 text-yellow-600">
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            )
          })}
        </div>

        {/* ACTIVITY HISTORY */}
        <div className={`${panelClass} overflow-hidden`}>
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-4 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Activity History
              </h2>

              <p className="text-xs text-slate-500">
                Actions recorded for your account
              </p>
            </div>

            <span className="text-xs text-slate-500">
              {filtered.length} activities
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  {[
                    'Date & Time',
                    'Action',
                    'Document / Target',
                    'Details',
                    'Performed By',
                  ].map(header => (
                    <th
                      key={header}
                      className="px-4 py-3"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading && !ownLogs.length ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-16 text-center text-sm text-slate-500"
                    >
                      Loading audit activities...
                    </td>
                  </tr>
                ) : !visible.length ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-16 text-center text-sm text-slate-500"
                    >
                      No matching audit activities found.
                    </td>
                  </tr>
                ) : (
                  visible.map(log => (
                    <tr
                      key={log.id}
                      onClick={() => setSelectedId(log.id)}
                      className="cursor-pointer text-sm transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700 dark:text-slate-200">
                        <div className="font-medium">
                          {formatDate(log.timestamp)}
                        </div>

                        <div className="mt-1 text-xs text-slate-400">
                          {formatTime(log.timestamp)}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${actionColor(log.action)}`}
                        >
                          {log.action}
                        </span>
                      </td>

                      <td
                        className="max-w-[250px] truncate px-4 py-3 text-slate-700 dark:text-slate-200"
                        title={filename(log)}
                      >
                        {filename(log)}
                      </td>

                      <td
                        className="max-w-[320px] truncate px-4 py-3 text-slate-600 dark:text-slate-300"
                        title={details(log)}
                      >
                        {details(log)}
                      </td>

                      <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100">
                        {actor(log)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-xs text-slate-500 dark:border-slate-800">
            <span>
              {filtered.length
                ? (safePage - 1) * PAGE_SIZE + 1
                : 0}
              –
              {Math.min(
                safePage * PAGE_SIZE,
                filtered.length,
              )}{' '}
              of {filtered.length}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage === 1}
                onClick={() =>
                  setPage(value =>
                    Math.max(1, value - 1),
                  )
                }
                className="rounded-lg border border-slate-200 p-2 disabled:opacity-40 dark:border-slate-700"
                aria-label="Previous page"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <span>
                Page {safePage} of {totalPages}
              </span>

              <button
                type="button"
                disabled={safePage === totalPages}
                onClick={() =>
                  setPage(value =>
                    Math.min(totalPages, value + 1),
                  )
                }
                className="rounded-lg border border-slate-200 p-2 disabled:opacity-40 dark:border-slate-700"
                aria-label="Next page"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* ACTIVITY DETAILS MODAL */}
        {selected && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
            onMouseDown={event => {
              if (event.target === event.currentTarget) {
                setSelectedId(null)
              }
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Activity Details"
              className="w-full max-w-xl rounded-xl bg-white p-5 shadow-xl dark:bg-slate-900"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Activity Details
                </h2>

                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  aria-label="Close"
                >
                  <X className="h-5 w-5 text-slate-500" />
                </button>
              </div>

              <div className="mt-5 space-y-4 text-sm">
                {[
                  [
                    'Date & Time',
                    `${formatDate(selected.timestamp)} ${formatTime(selected.timestamp)}`,
                  ],
                  ['Action', selected.action],
                  ['Document / Target', filename(selected)],
                  ['Details', details(selected)],
                  ['Performed By', actor(selected)],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="border-b border-slate-100 pb-3 dark:border-slate-800"
                  >
                    <p className="mb-1 text-xs font-semibold uppercase text-slate-500">
                      {label}
                    </p>

                    <p className="break-words text-slate-800 dark:text-slate-100">
                      {value}
                    </p>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="mt-5 w-full rounded-lg bg-yellow-500 py-2.5 text-sm font-semibold text-white"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </StaffLayout>
  )
}
