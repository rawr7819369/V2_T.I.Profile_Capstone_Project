import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../../supabase/config'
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
import AdminLayout from '../../layouts/AdminLayout'
import { useAuditLog } from '../../context/AuditLogContext'
const PAGE_SIZE = 10
function formatDate(value: string | Date | null | undefined) {
  if (!value) return '—'
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  })
}
function formatTime(value: string | Date | null | undefined) {
  if (!value) return '—'
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleTimeString('en-PH', {
    hour: '2-digit',
    minute: '2-digit',
  })
}
function formatDateTime(value: string | Date | null | undefined) {
  if (!value) return '—'
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return `${formatDate(date)} ${formatTime(date)}`
}
function getActionClass(action: string) {
  const normalized = action.toLowerCase()
  if (normalized.includes('ocr review confirmed') || normalized.includes('document restored')) {
    return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
  }
  if (
    normalized.includes('verify') ||
    normalized.includes('approve') ||
    normalized.includes('success') ||
    normalized.includes('login')
  ) {
    return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
  }
  if (
    normalized.includes('return') ||
    normalized.includes('reject') ||
    normalized.includes('delete') ||
    normalized.includes('archive')
  ) {
    return 'bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400'
  }
  if (
    normalized.includes('upload') ||
    normalized.includes('submit') ||
    normalized.includes('create')
  ) {
    return 'bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400'
  }
  if (
    normalized.includes('update') ||
    normalized.includes('edit') ||
    normalized.includes('change')
  ) {
    return 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400'
  }
  return 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
}
function getRoleClass(category: string) {
  const normalized = category.toLowerCase()
  if (normalized === 'staff') {
    return 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400'
  }
  if (normalized === 'admin' || normalized === 'super-admin') {
    return 'bg-purple-50 text-purple-700 dark:bg-purple-500/10 dark:text-purple-400'
  }
  if (normalized.includes('system')) {
    return 'bg-orange-50 text-orange-700 dark:bg-orange-500/10 dark:text-orange-400'
  }
  return 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
}
// Keep document, user, and details consistent across the table and reports.
function auditText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}
function getAuditFilename(
  log: {
    documentName: string | null
    target: string
    metadata: Record<string, unknown>
    documentId?: string | null
    action?: string
    category?: string
  },
  filenames: Record<string, string> = {},
): string {
  const metadata = log.metadata ?? {}

  const isFolderAction =
    auditText(log.action).toLowerCase().includes('folder') ||
    auditText(log.category).toLowerCase().includes('folder')

  // Folder actions must display the actual folder name.
  if (isFolderAction) {
    return (
      auditText(metadata.folderName) ||
      auditText(log.target) ||
      '—'
    )
  }

  // For document actions, use the actual filename when available.
  const fromDocument = log.documentId
    ? filenames[log.documentId]
    : undefined

  if (fromDocument) return fromDocument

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

  if (explicit) return explicit

  const candidates = [
    log.documentName,
    log.target,
  ].map(auditText)

  return (
    candidates.find(value =>
      /\.[a-z0-9]{1,12}$/i.test(value),
    ) ||
    auditText(log.target) ||
    auditText(log.documentName) ||
    '—'
  )
}
function getAuditActor(log: { actor: string; userName: string }): string {
  return auditText(log.actor) || auditText(log.userName) || '—'
}
function getAuditDetails(log: {
  details: string
  target: string
  action: string
  metadata: Record<string, unknown>
}): string {
  const metadata = log.metadata ?? {}
  const explicit = auditText(metadata.details) || auditText(log.details)
  if (explicit && explicit !== auditText(log.target)) return explicit
  const previous = auditText(metadata.previousStatus)
  const next = auditText(metadata.newStatus)
  const action = auditText((log as { action?: string }).action)
  if (previous && next) return `Status changed from ${previous} to ${next}.`
  if (action) return `${action}.`
  return 'No additional details recorded.'
}
function getAuditRecipient(log: { metadata: Record<string, unknown> }): string {
  const metadata = log.metadata ?? {}
  return auditText(metadata.recipientName) || auditText(metadata.returnedTo) || '—'
}
function escapeReportHtml(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}
export default function AuditLog() {
  const { auditLogs, refreshLogs } = useAuditLog()
  const [actorProfiles, setActorProfiles] = useState<Record<string, { name: string; role: string }>>({})
  useEffect(() => {
    let active = true
    const loadActors = async () => {
      const { data, error } = await supabase.from('profiles').select('id, full_name, role')
      if (error) {
        console.warn('[Admin Audit Log] Could not resolve actors:', error.message)
        return
      }
      const byId = new Map<string, { name: string; role: string }>()
      const byName = new Map<string, { name: string; role: string }[]>()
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
      const resolved: Record<string, { name: string; role: string }> = {}
      for (const log of auditLogs) {
        const metadata = log.metadata ?? {}
        const actorId = auditText(metadata.actorUserId) || auditText(metadata.actor_user_id)
        const exact = actorId ? byId.get(actorId) : undefined
        const matches = byName.get(getAuditActor(log).toLowerCase()) ?? []
        const unique = matches.length === 1 ? matches[0] : undefined
        const actor = exact ?? unique
        if (actor) resolved[log.id] = actor
      }
      if (active) setActorProfiles(resolved)
    }
    void loadActors()
    return () => { active = false }
  }, [auditLogs])
  const actorFor = (log: (typeof auditLogs)[number]) => {
    const resolved = actorProfiles[log.id]
    return resolved?.name || getAuditActor(log)
  }
  const roleFor = (log: (typeof auditLogs)[number]) => {
    const profileRole = actorProfiles[log.id]?.role
    const storedRole = auditText(log.metadata?.userRole) || auditText(log.metadata?.user_role)
    const role = (profileRole || storedRole).toLowerCase()
    if (role === 'admin' || role === 'super-admin' || role === 'department admin') return 'Admin'
    if (role === 'staff') return 'Staff'
    return '—'
  }
  const [documentFilenames, setDocumentFilenames] = useState<Record<string, string>>({})
  useEffect(() => {
    const ids = [...new Set(auditLogs.map(log => log.documentId).filter((id): id is string => Boolean(id)))]
    if (ids.length === 0) return
    let active = true
    const loadFilenames = async () => {
      const filenames: Record<string, string> = {}
      for (let start = 0; start < ids.length; start += 100) {
        const { data, error } = await supabase.from('documents').select('id, file_name').in('id', ids.slice(start, start + 100))
        if (error) {
          console.warn('[Admin Audit Log] Cannot resolve document filenames:', error.message)
          continue
        }
        for (const row of data ?? []) {
          if (row.file_name) filenames[String(row.id)] = String(row.file_name)
        }
      }
      if (active) setDocumentFilenames(filenames)
    }
    void loadFilenames()
    return () => { active = false }
  }, [auditLogs])
  const filename = (log: (typeof auditLogs)[number]) => getAuditFilename(log, documentFilenames)
  const [searchTerm, setSearchTerm] = useState('')
  const [actionFilter, setActionFilter] = useState('all')
  const [roleFilter, setRoleFilter] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [selectedLog, setSelectedLog] = useState<
    (typeof auditLogs)[number] | null
  >(null)
  useEffect(() => {
    setCurrentPage(1)
  }, [
    searchTerm,
    actionFilter,
    roleFilter,
    dateFrom,
    dateTo,
    documentFilenames,
  ])
  const actions = useMemo(() => {
    return Array.from(
      new Set(
        auditLogs
          .map((log) => log.action)
          .filter((action): action is string => Boolean(action)),
      ),
    ).sort()
  }, [auditLogs])
  const filteredLogs = useMemo(() => {
    let fromDate: Date | null = null
    let toDate: Date | null = null
    if (dateFrom) {
      fromDate = new Date(`${dateFrom}T00:00:00`)
    }
    if (dateTo) {
      toDate = new Date(`${dateTo}T23:59:59.999`)
    }
    return auditLogs.filter((log) => {
      const timestamp = new Date(log.timestamp)
      if (Number.isNaN(timestamp.getTime())) {
        return false
      }
      const search = searchTerm.trim().toLowerCase()
      const matchesSearch =
        !search ||
        log.action?.toLowerCase().includes(search) ||
        log.category?.toLowerCase().includes(search) ||
        actorFor(log).toLowerCase().includes(search) ||
        log.target?.toLowerCase().includes(search) ||
        filename(log).toLowerCase().includes(search) ||
        getAuditDetails(log).toLowerCase().includes(search) ||
          getAuditRecipient(log).toLowerCase().includes(search)
      const matchesAction =
        actionFilter === 'all' || log.action === actionFilter
      const matchesRole =
        roleFilter === 'all' || roleFor(log).toLowerCase() === roleFilter
      const matchesDateFrom =
        !fromDate || timestamp >= fromDate
      const matchesDateTo =
        !toDate || timestamp <= toDate
      return (
        matchesSearch &&
        matchesAction &&
        matchesRole &&
        matchesDateFrom &&
        matchesDateTo
      )
    })
  }, [
    auditLogs,
    searchTerm,
    actionFilter,
    roleFilter,
    dateFrom,
    dateTo,
    documentFilenames,
    actorProfiles,
  ])
  const totalPages = Math.max(
    1,
    Math.ceil(filteredLogs.length / PAGE_SIZE),
  )
  const paginatedLogs = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return filteredLogs.slice(start, start + PAGE_SIZE)
  }, [filteredLogs, currentPage])
  const startItem =
    filteredLogs.length === 0
      ? 0
      : (currentPage - 1) * PAGE_SIZE + 1
  const endItem = Math.min(
    currentPage * PAGE_SIZE,
    filteredLogs.length,
  )
  const todayCount = useMemo(() => {
    const now = new Date()
    return auditLogs.filter((log) => {
      const date = new Date(log.timestamp)
      return (
        date.getFullYear() === now.getFullYear() &&
        date.getMonth() === now.getMonth() &&
        date.getDate() === now.getDate()
      )
    }).length
  }, [auditLogs])
  const documentActivityCount = useMemo(() => {
    return auditLogs.filter((log) =>
      log.category?.toLowerCase().includes('document'),
    ).length
  }, [auditLogs])
  const securityActivityCount = useMemo(() => {
    return auditLogs.filter((log) => {
      const value = `${log.action} ${log.category}`.toLowerCase()
      return (
        value.includes('login') ||
        value.includes('logout') ||
        value.includes('security') ||
        value.includes('password')
      )
    }).length
  }, [auditLogs])
  const handleRefresh = async () => {
    setIsRefreshing(true)
    try {
      await refreshLogs()
    } finally {
      setIsRefreshing(false)
    }
  }
  const clearFilters = () => {
    setSearchTerm('')
    setActionFilter('all')
    setRoleFilter('all')
    setDateFrom('')
    setDateTo('')
    setCurrentPage(1)
  }
  const exportCsv = () => {
    if (filteredLogs.length === 0) return
    const escapeCsv = (value: unknown) => {
      const text = String(value ?? '')
      return `"${text.replace(/"/g, '""')}"`
    }
    const headers = [
      'Date', 'Time', 'Action', 'Role', 'Document / Target',
      'Details', 'Performed By', 'Recipient / Returned To',
    ]
    const rows = filteredLogs.map((log) => [
      formatDate(log.timestamp), formatTime(log.timestamp),
      log.action, roleFor(log), filename(log), getAuditDetails(log),
      actorFor(log), getAuditRecipient(log),
    ])
    const csv = [
      headers.map(escapeCsv).join(','),
      ...rows.map((row) => row.map(escapeCsv).join(',')),
    ].join('\n')
    const blob = new Blob([csv], {
      type: 'text/csv;charset=utf-8;',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `admin-audit-log-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }
  const printReport = () => {
    if (filteredLogs.length === 0) return
    const rows = filteredLogs
      .map((log) => `
          <tr>
            <td>${escapeReportHtml(formatDate(log.timestamp))}</td>
            <td>${escapeReportHtml(formatTime(log.timestamp))}</td>
            <td>${escapeReportHtml(log.action ?? '—')}</td>
            <td>${escapeReportHtml(roleFor(log))}</td>
            <td>${escapeReportHtml(filename(log))}</td>
            <td>${escapeReportHtml(getAuditDetails(log))}</td>
            <td>${escapeReportHtml(actorFor(log))}</td>
            <td>${escapeReportHtml(getAuditRecipient(log))}</td>
          </tr>
        `)
      .join('')
    const filterSummary = [
      searchTerm ? `Search: ${searchTerm}` : '',
      actionFilter !== 'all' ? `Action: ${actionFilter}` : '',
      roleFilter !== 'all'
        ? `Role: ${roleFilter === 'admin' ? 'Admin Only' : 'Staff Only'}`
        : '',
      dateFrom ? `Date From: ${dateFrom}` : '',
      dateTo ? `Date To: ${dateTo}` : '',
    ]
      .filter(Boolean)
      .join(' • ')
    const reportWindow = window.open('', '_blank')
    if (!reportWindow) return
    reportWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Admin Audit Log Report</title>
          <style>
            @page {
              size: A4 landscape;
              margin: 12mm;
            }
            * {
              box-sizing: border-box;
            }
            body {
              font-family: Arial, Helvetica, sans-serif;
              color: #111827;
              margin: 0;
              font-size: 11px;
            }
            .header {
              text-align: center;
              margin-bottom: 18px;
            }
            .header h1 {
              margin: 0;
              font-size: 20px;
            }
            .header h2 {
              margin: 4px 0;
              font-size: 15px;
            }
            .header p {
              margin: 4px 0;
              color: #4b5563;
            }
            .summary {
              margin-bottom: 12px;
              padding: 8px 10px;
              background: #f3f4f6;
              border: 1px solid #d1d5db;
            }
            table {
              width: 100%;
              border-collapse: collapse;
            }
            th,
            td {
              border: 1px solid #d1d5db;
              padding: 6px;
              text-align: left;
              vertical-align: top;
            }
            th {
              background: #e5e7eb;
              font-weight: 700;
            }
            tr {
              page-break-inside: avoid;
            }
            .footer {
              margin-top: 16px;
              text-align: right;
              color: #6b7280;
              font-size: 10px;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Technological Institute of the Philippines</h1>
            <h2>T.I.Pro-File Documentation Management System</h2>
            <p>Admin Audit Log Report</p>
            <p>Generated: ${formatDateTime(new Date())}</p>
          </div>
          <div class="summary">
            <strong>Total Activities:</strong> ${filteredLogs.length}
            ${
              filterSummary
                ? `<br><strong>Filters:</strong> ${escapeReportHtml(filterSummary)}`
                : ''
            }
          </div>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Time</th>
                <th>Action</th>
                <th>Role</th>
                <th>Document / Target</th>
                <th>Details</th>
                <th>Performed By</th>
                <th>Recipient / Returned To</th>
              </tr>
            </thead>
            <tbody>
              ${rows}
            </tbody>
          </table>
          <div class="footer">
            T.I.Pro-File • Admin Audit Log
          </div>
        </body>
      </html>
    `)
    reportWindow.document.close()
    reportWindow.focus()
    setTimeout(() => {
      reportWindow.print()
    }, 300)
  }
  return (
    <AdminLayout>
      <div className="min-h-full bg-slate-50 p-4 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100 sm:p-5 lg:p-6">
        <div className="mx-auto w-full max-w-[1600px]">
          {/* Header */}
          <div className="mb-5 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <div className="mb-1 flex items-center gap-2">
                <Shield className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                <h1 className="text-2xl font-bold tracking-tight">
                  Audit Log
                </h1>
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Monitor and review your administrative activities in
                real time.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RefreshCw
                  className={`h-4 w-4 ${
                    isRefreshing ? 'animate-spin' : ''
                  }`}
                />
                Refresh
              </button>
              <button
                type="button"
                onClick={exportCsv}
                disabled={filteredLogs.length === 0}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={printReport}
                disabled={filteredLogs.length === 0}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <FileText className="h-4 w-4" />
                Print Report
              </button>
            </div>
          </div>
          {/* Summary */}
          <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Total Activities
                  </p>
                  <p className="mt-1 text-2xl font-bold">
                    {auditLogs.length}
                  </p>
                </div>
                <div className="rounded-lg bg-blue-50 p-2.5 dark:bg-blue-500/10">
                  <Activity className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Today
                  </p>
                  <p className="mt-1 text-2xl font-bold">
                    {todayCount}
                  </p>
                </div>
                <div className="rounded-lg bg-emerald-50 p-2.5 dark:bg-emerald-500/10">
                  <Calendar className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Document Activity
                  </p>
                  <p className="mt-1 text-2xl font-bold">
                    {documentActivityCount}
                  </p>
                </div>
                <div className="rounded-lg bg-purple-50 p-2.5 dark:bg-purple-500/10">
                  <FileText className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Security Activity
                  </p>
                  <p className="mt-1 text-2xl font-bold">
                    {securityActivityCount}
                  </p>
                </div>
                <div className="rounded-lg bg-amber-50 p-2.5 dark:bg-amber-500/10">
                  <Shield className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
              </div>
            </div>
          </div>
          {/* Main */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            {/* Toolbar */}
            <div className="border-b border-slate-200 p-4 dark:border-slate-800">
              <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
                {/* Search */}
                <div className="relative min-w-0 flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(event) =>
                      setSearchTerm(event.target.value)
                    }
                    placeholder="Search activities, documents, actions..."
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-9 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:ring-blue-500/10"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
                {/* Filter button */}
                <button
                  type="button"
                  onClick={() => setShowFilters((value) => !value)}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition ${
                    showFilters ||
                    actionFilter !== 'all' ||
                    roleFilter !== 'all' ||
                    Boolean(dateFrom) ||
                    Boolean(dateTo)
                      ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-400'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  <Filter className="h-4 w-4" />
                  Filters
                </button>
              </div>
              {/* Filters */}
              {showFilters && (
                <>
                  <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
                    {/* Action */}
                    <select
                      value={actionFilter}
                      onChange={(event) =>
                        setActionFilter(event.target.value)
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:focus:ring-blue-500/10"
                    >
                      <option value="all">All Actions</option>
                      {actions.map((action) => (
                        <option key={action} value={action}>
                          {action}
                        </option>
                      ))}
                    </select>
                    {/* Role */}
                    <select
                      value={roleFilter}
                      onChange={(event) =>
                        setRoleFilter(event.target.value)
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:focus:ring-blue-500/10"
                    >
                      <option value="all">All Roles</option>
                      <option value="admin">Admin Only</option>
                      <option value="staff">Staff Only</option>
                    </select>
                    {/* Date From */}
                    <div className="relative">
                      <Calendar className="pointer-events-none absolute left-3 top-1/2 z-20 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="date"
                        value={dateFrom}
                        max={dateTo || undefined}
                        onChange={(event) =>
                          setDateFrom(event.target.value)
                        }
                        aria-label="Date From"
                        className={`w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:focus:ring-blue-500/10 ${
                          dateFrom
                            ? 'text-slate-700 dark:text-slate-200'
                            : 'text-transparent dark:text-transparent'
                        }`}
                      />
                      {!dateFrom && (
                        <span className="pointer-events-none absolute left-9 top-1/2 z-10 -translate-y-1/2 bg-white pr-1 text-sm text-slate-400 dark:bg-slate-800">
                          Date From
                        </span>
                      )}
                    </div>
                    {/* Date To */}
                    <div className="relative">
                      <Calendar className="pointer-events-none absolute left-3 top-1/2 z-20 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="date"
                        value={dateTo}
                        min={dateFrom || undefined}
                        onChange={(event) =>
                          setDateTo(event.target.value)
                        }
                        aria-label="Date To"
                        className={`w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:focus:ring-blue-500/10 ${
                          dateTo
                            ? 'text-slate-700 dark:text-slate-200'
                            : 'text-transparent dark:text-transparent'
                        }`}
                      />
                      {!dateTo && (
                        <span className="pointer-events-none absolute left-9 top-1/2 z-10 -translate-y-1/2 bg-white pr-1 text-sm text-slate-400 dark:bg-slate-800">
                          Date To
                        </span>
                      )}
                    </div>
                  </div>
                  {/* Active filters */}
                  {(searchTerm ||
                    actionFilter !== 'all' ||
                    roleFilter !== 'all' ||
                    dateFrom ||
                    dateTo) && (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        Active filters:
                      </span>
                      {searchTerm && (
                        <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 dark:bg-blue-500/10 dark:text-blue-400">
                          Search: {searchTerm}
                        </span>
                      )}
                      {actionFilter !== 'all' && (
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          Action: {actionFilter}
                        </span>
                      )}
                      {roleFilter !== 'all' && (
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          Role: {roleFilter === 'admin' ? 'Admin Only' : 'Staff Only'}
                        </span>
                      )}
                      {dateFrom && (
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          Date From: {dateFrom}
                        </span>
                      )}
                      {dateTo && (
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          Date To: {dateTo}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="ml-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                      >
                        Clear all
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px] text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/70">
                  <tr className="border-b border-slate-200 dark:border-slate-700">
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Date & Time
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Action
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Role
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Document / Target
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Details
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Performed By
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Recipient / Returned To
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {paginatedLogs.length === 0 ? (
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
                    paginatedLogs.map((log) => (
                      <tr
                        key={log.id}
                        onClick={() => setSelectedLog(log)}
                        className="cursor-pointer transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      >
                        <td className="whitespace-nowrap px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-slate-400" />
                            <div>
                              <p className="text-sm font-medium">
                                {formatDate(log.timestamp)}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                {formatTime(log.timestamp)}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getActionClass(
                              log.action,
                            )}`}
                          >
                            {log.action || 'Unknown'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${getRoleClass(
                              roleFor(log),
                            )}`}
                          >
                            {roleFor(log)}
                          </span>
                        </td>
                        <td className="max-w-[260px] px-4 py-3">
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4 shrink-0 text-slate-400" />
                            <p className="truncate text-sm font-medium">
                              {filename(log)}
                            </p>
                          </div>
                        </td>
                        <td className="max-w-[320px] px-4 py-3">
                          <p className="truncate text-sm text-slate-600 dark:text-slate-300">
                            {getAuditDetails(log)}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <div>
                            <p className="text-sm font-medium">
                              {actorFor(log)}
                            </p>
                          </div>
                        </td>
                          <td className="max-w-[220px] px-4 py-3">
                            <p className="truncate text-sm text-slate-600 dark:text-slate-300">
                              {getAuditRecipient(log)}
                            </p>
                          </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {/* Pagination */}
            <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Showing {startItem}–{endItem} of{' '}
                {filteredLogs.length} activities
              </p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((page) =>
                      Math.max(1, page - 1),
                    )
                  }
                  disabled={currentPage === 1}
                  className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                {Array.from(
                  { length: totalPages },
                  (_, index) => index + 1,
                )
                  .filter(
                    (page) =>
                      page === 1 ||
                      page === totalPages ||
                      Math.abs(page - currentPage) <= 1,
                  )
                  .map((page, index, pages) => {
                    const previousPage = pages[index - 1]
                    return (
                      <div
                        key={page}
                        className="flex items-center gap-1"
                      >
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
                            currentPage === page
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
                    setCurrentPage((page) =>
                      Math.min(totalPages, page + 1),
                    )
                  }
                  disabled={currentPage === totalPages}
                  className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
        {/* Details modal */}
        {selectedLog && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setSelectedLog(null)}
          >
            <div
              className="w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                <div>
                  <h2 className="text-lg font-semibold">
                    Activity Details
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatDateTime(selectedLog.timestamp)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedLog(null)}
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="space-y-4 p-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Action
                    </p>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getActionClass(
                        selectedLog.action,
                      )}`}
                    >
                      {selectedLog.action || 'Unknown'}
                    </span>
                  </div>
                  <div>
                    <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Role
                    </p>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${getRoleClass(
                        roleFor(selectedLog),
                      )}`}
                    >
                      {roleFor(selectedLog)}
                    </span>
                  </div>
                  <div>
                    <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Performed By
                    </p>
                    <p className="text-sm font-medium">
                      {actorFor(selectedLog)}
                    </p>
                  </div>
                  <div>
                    <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Target
                    </p>
                    <p className="break-words text-sm">
                      {filename(selectedLog)}
                    </p>
                  </div>
                </div>
                <div>
                  <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Document
                  </p>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800">
                    <p className="break-words text-sm font-medium">
                      {filename(selectedLog)}
                    </p>
                    {selectedLog.documentId && (
                      <p className="mt-1 break-all text-xs text-slate-500 dark:text-slate-400">
                        ID: {selectedLog.documentId}
                      </p>
                    )}
                  </div>
                </div>
                <div>
                  <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Details
                  </p>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800">
                    <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-700 dark:text-slate-200">
                      {getAuditDetails(selectedLog)}
                    </p>
                  </div>
                </div>
                                  <div>
                    <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Recipient / Returned To
                    </p>
                    <p className="text-sm">{getAuditRecipient(selectedLog)}</p>
                  </div>
{selectedLog.department && (
                  <div>
                    <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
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
                  onClick={() => setSelectedLog(null)}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
