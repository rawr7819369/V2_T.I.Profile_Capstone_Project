import { motion } from 'framer-motion'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Search,
  Download,
  RefreshCw,
  CalendarDays,
  X,
  Filter,
  ChevronLeft,
  ChevronRight,
  Printer,
} from 'lucide-react'

import { useSuperAdmin } from '../../context/SuperAdminContext'
import { supabase } from '../../supabase/config'
import { getDisplayName } from '../../utils/fileNames'

const LOGS_PER_PAGE = 10

const CATEGORY_OPTIONS = [
  'All',
  'Account Creation',
  'Account Deactivation',
  'Credential Reset',
  'Department Access',
  'System Settings',
  'Document Submission',
  'Document Approval',
  'Document Rejection',
  'Login Activity',
  'Security',
  'Account Deletion',
  'Account Activation',
  'Role Change',
]

function formatDateTime(value: string) {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return date.toLocaleString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

function formatReportDate(value: string) {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return date.toLocaleString('en-PH', {
    year: 'numeric',
    month: 'long',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })
}

function escapeCsv(value: unknown) {
  const text = String(value ?? '')

  if (
    text.includes(',') ||
    text.includes('"') ||
    text.includes('\n')
  ) {
    return `"${text.replace(/"/g, '""')}"`
  }

  return text
}

function escapeHtml(value: unknown) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

export default function AuditLog() {
  const { auditLogs } = useSuperAdmin()
  const [documentFileNames, setDocumentFileNames] =
    useState<Record<string, string>>({})

  useEffect(() => {
    const documentIds = Array.from(
      new Set(
        auditLogs
          .map(log => log.documentId)
          .filter((id): id is string => Boolean(id)),
      ),
    )
    if (documentIds.length === 0) return

    let cancelled = false
    const loadDocumentNames = async () => {
      const { data, error } = await supabase
        .from('documents')
        .select('id, file_name')
        .in('id', documentIds)

      if (error) {
        console.error(
          '[SuperAdminAuditLog] Failed to load document filenames:',
          error,
        )
        return
      }

      if (cancelled) return
      setDocumentFileNames(Object.fromEntries(
        (data ?? [])
          .filter(row => typeof row.file_name === 'string')
          .map(row => [String(row.id), String(row.file_name)]),
      ))
    }

    void loadDocumentNames()
    return () => {
      cancelled = true
    }
  }, [auditLogs])

  const targetFor = useCallback(
    (log: (typeof auditLogs)[number]): string => {
      const fileName = documentFileNames[log.documentId ?? '']
      return fileName
        ? getDisplayName({ file_name: fileName })
        : log.target
    },
    [documentFileNames],
  )

  /*
   * SEARCH IS ALWAYS VISIBLE.
   */
  const [searchTerm, setSearchTerm] = useState('')

  /*
   * FILTER PANEL IS HIDDEN BY DEFAULT.
   */
  const [showFilters, setShowFilters] = useState(false)

  /*
   * FILTER VALUES REMAIN ACTIVE EVEN WHEN
   * THE FILTER PANEL IS HIDDEN.
   */
  const [categoryFilter, setCategoryFilter] =
    useState('All')

  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  /*
   * PAGINATION
   */
  const [currentPage, setCurrentPage] = useState(1)

  /*
   * FILTER AUDIT LOGS
   *
   * Search checks:
   * - Action
   * - User
   * - Target
   *
   * Filters:
   * - Category
   * - From date
   * - To date
   */
  const filteredLogs = useMemo(() => {
    const normalizedSearch =
      searchTerm.trim().toLowerCase()

    return auditLogs.filter((log) => {
      const matchesSearch =
        normalizedSearch === '' ||
        log.action
          .toLowerCase()
          .includes(normalizedSearch) ||
        log.actor
          .toLowerCase()
          .includes(normalizedSearch) ||
        targetFor(log)
          .toLowerCase()
          .includes(normalizedSearch)

      const matchesCategory =
        categoryFilter === 'All' ||
        log.category === categoryFilter

      let matchesFromDate = true
      let matchesToDate = true

      if (fromDate) {
        const startDate = new Date(
          `${fromDate}T00:00:00`,
        )

        if (!Number.isNaN(startDate.getTime())) {
          matchesFromDate =
            new Date(log.timestamp).getTime() >=
            startDate.getTime()
        }
      }

      if (toDate) {
        const endDate = new Date(
          `${toDate}T23:59:59.999`,
        )

        if (!Number.isNaN(endDate.getTime())) {
          matchesToDate =
            new Date(log.timestamp).getTime() <=
            endDate.getTime()
        }
      }

      return (
        matchesSearch &&
        matchesCategory &&
        matchesFromDate &&
        matchesToDate
      )
    })
  }, [
    auditLogs,
    searchTerm,
    categoryFilter,
    fromDate,
    toDate,
    targetFor,
  ])

  /*
   * TOTAL PAGES
   */
  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredLogs.length / LOGS_PER_PAGE,
    ),
  )

  /*
   * KEEP PAGE NUMBER VALID.
   */
  useEffect(() => {
    setCurrentPage((page) =>
      Math.min(
        Math.max(page, 1),
        totalPages,
      ),
    )
  }, [totalPages])

  /*
   * RESET TO PAGE 1 WHEN SEARCH/FILTERS CHANGE.
   */
  useEffect(() => {
    setCurrentPage(1)
  }, [
    searchTerm,
    categoryFilter,
    fromDate,
    toDate,
  ])

  /*
   * CURRENT PAGE ONLY.
   */
  const paginatedLogs = useMemo(() => {
    const startIndex =
      (currentPage - 1) * LOGS_PER_PAGE

    return filteredLogs.slice(
      startIndex,
      startIndex + LOGS_PER_PAGE,
    )
  }, [filteredLogs, currentPage])

  /*
   * ACTIVE FILTER CHECK.
   */
  const hasActiveFilters =
    categoryFilter !== 'All' ||
    fromDate !== '' ||
    toDate !== ''

  /*
   * FILTER SUMMARY.
   */
  const filterSummary = useMemo(() => {
    const values: string[] = []

    if (categoryFilter !== 'All') {
      values.push(categoryFilter)
    }

    if (fromDate) {
      values.push(`From ${fromDate}`)
    }

    if (toDate) {
      values.push(`To ${toDate}`)
    }

    return values
  }, [
    categoryFilter,
    fromDate,
    toDate,
  ])

  /*
   * CLEAR FILTERS ONLY.
   *
   * SEARCH REMAINS UNCHANGED.
   */
  const handleClearFilters = () => {
    setCategoryFilter('All')
    setFromDate('')
    setToDate('')
  }

  /*
   * CLEAR SEARCH ONLY.
   */
  const handleClearSearch = () => {
    setSearchTerm('')
  }

  /*
   * DOWNLOAD ALL MATCHING RECORDS.
   *
   * IMPORTANT:
   * Uses filteredLogs, NOT paginatedLogs.
   */
  const handleDownload = () => {
    if (filteredLogs.length === 0) {
      return
    }

    const headers = [
      'Action',
      'User',
      'Target',
      'Timestamp',
      'Category',
    ]

    const rows = filteredLogs.map((log) => [
      log.action,
      log.actor,
      targetFor(log),
      formatDateTime(log.timestamp),
      log.category,
    ])

    const csvContent = [
      headers.map(escapeCsv).join(','),
      ...rows.map((row) =>
        row.map(escapeCsv).join(','),
      ),
    ].join('\r\n')

    const blob = new Blob(
      [csvContent],
      {
        type: 'text/csv;charset=utf-8;',
      },
    )

    const url =
      URL.createObjectURL(blob)

    const link =
      document.createElement('a')

    link.href = url

    link.download = `audit-log-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`

    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    URL.revokeObjectURL(url)
  }

  /*
   * PRINT ALL MATCHING RECORDS.
   *
   * IMPORTANT:
   * Uses filteredLogs, NOT paginatedLogs.
   */
  const handlePrintReport = () => {
    if (filteredLogs.length === 0) {
      return
    }

    window.setTimeout(() => {
      window.print()
    }, 100)
  }

  /*
   * PAGE NUMBERS.
   */
  const pageNumbers = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from(
        { length: totalPages },
        (_, index) => index + 1,
      )
    }

    const pages: Array<
      number | 'ellipsis'
    > = []

    pages.push(1)

    if (currentPage > 4) {
      pages.push('ellipsis')
    }

    const start = Math.max(
      2,
      currentPage - 1,
    )

    const end = Math.min(
      totalPages - 1,
      currentPage + 1,
    )

    for (
      let page = start;
      page <= end;
      page += 1
    ) {
      pages.push(page)
    }

    if (
      currentPage <
      totalPages - 3
    ) {
      pages.push('ellipsis')
    }

    pages.push(totalPages)

    return pages
  }, [
    currentPage,
    totalPages,
  ])

  /*
   * TABLE RANGE.
   */
  const showingStart =
    filteredLogs.length === 0
      ? 0
      : (currentPage - 1) *
          LOGS_PER_PAGE +
        1

  const showingEnd = Math.min(
    currentPage * LOGS_PER_PAGE,
    filteredLogs.length,
  )

  return (
    <>
      {/* PRINT-ONLY REPORT */}
      <div
        id="audit-print-report"
        className="hidden"
      >
        <div className="print-report-header">
          <h1>
            T.I.Pro-File Audit Log Report
          </h1>

          <p>
            Generated:{' '}
            {formatReportDate(
              new Date().toISOString(),
            )}
          </p>

          <p>
            Total Matching Records:{' '}
            {filteredLogs.length}
          </p>

          {searchTerm && (
            <p>
              Search:{' '}
              <strong>
                {escapeHtml(searchTerm)}
              </strong>
            </p>
          )}

          {filterSummary.length > 0 && (
            <p>
              Filters:{' '}
              <strong>
                {escapeHtml(
                  filterSummary.join(
                    ' • ',
                  ),
                )}
              </strong>
            </p>
          )}
        </div>

        <table className="print-report-table">
          <thead>
            <tr>
              <th>Action</th>
              <th>User</th>
              <th>Target</th>
              <th>Timestamp</th>
              <th>Category</th>
            </tr>
          </thead>

          <tbody>
            {filteredLogs.map((log) => (
              <tr key={log.id}>
                <td>
                  {escapeHtml(
                    log.action,
                  )}
                </td>

                <td>
                  {escapeHtml(
                    log.actor,
                  )}
                </td>

                <td>
                  {escapeHtml(
                    targetFor(log),
                  )}
                </td>

                <td>
                  {escapeHtml(
                    formatDateTime(
                      log.timestamp,
                    ),
                  )}
                </td>

                <td>
                  {escapeHtml(
                    log.category,
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <style>
        {`
          @media print {
            @page {
              size: A4 landscape;
              margin: 12mm;
            }

            body * {
              visibility: hidden !important;
            }

            #audit-print-report,
            #audit-print-report * {
              visibility: visible !important;
            }

            #audit-print-report {
              display: block !important;
              position: absolute !important;
              inset: 0 !important;
              width: 100% !important;
              background: white !important;
              color: black !important;
              padding: 0 !important;
              margin: 0 !important;
            }

            .print-report-header {
              display: block !important;
              margin-bottom: 18px !important;
            }

            .print-report-header h1 {
              font-size: 20px !important;
              font-weight: 700 !important;
              margin: 0 0 8px !important;
            }

            .print-report-header p {
              font-size: 11px !important;
              margin: 3px 0 !important;
            }

            .print-report-table {
              width: 100% !important;
              border-collapse: collapse !important;
              font-size: 9px !important;
            }

            .print-report-table th,
            .print-report-table td {
              border: 1px solid #999 !important;
              padding: 5px 6px !important;
              text-align: left !important;
              vertical-align: top !important;
            }

            .print-report-table th {
              font-weight: 700 !important;
            }

            .print-report-table tr {
              page-break-inside: avoid !important;
            }
          }
        `}
      </style>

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
          duration: 0.35,
        }}
        className="mx-auto w-full max-w-7xl"
      >
        {/* PAGE HEADER */}
        <div className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <motion.h1
              initial={{
                opacity: 0,
                y: 8,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              transition={{
                duration: 0.4,
              }}
              className="text-2xl font-bold text-slate-900 dark:text-white"
            >
              Audit Log
            </motion.h1>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Monitor and review system activity.
            </p>
          </div>

          {/* ACTION BUTTONS */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrintReport}
              disabled={
                filteredLogs.length === 0
              }
              className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-800 dark:text-slate-100 dark:ring-0 dark:hover:bg-slate-700"
            >
              <Printer className="h-4 w-4" />
              Report
            </button>

            <button
              type="button"
              onClick={handleDownload}
              disabled={
                filteredLogs.length === 0
              }
              className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-800 dark:text-slate-100 dark:ring-0 dark:hover:bg-slate-700"
            >
              <Download className="h-4 w-4" />
              Download
            </button>

            <button
              type="button"
              onClick={() =>
                window.location.reload()
              }
              className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 transition-colors hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-100 dark:ring-0 dark:hover:bg-slate-700"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </button>
          </div>
        </div>

        {/* SEARCH + FILTER TOOLBAR */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
            {/* SEARCH BAR - ALWAYS VISIBLE */}
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />

              <input
                type="text"
                value={searchTerm}
                onChange={(event) =>
                  setSearchTerm(
                    event.target.value,
                  )
                }
                placeholder="Search action, user, or target..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-10 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-slate-500"
              />

              {searchTerm && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* FILTER BUTTON */}
            <button
              type="button"
              onClick={() =>
                setShowFilters(
                  (value) => !value,
                )
              }
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Filter className="h-4 w-4" />

              {showFilters
                ? 'Hide Filter'
                : 'Filter'}

              {hasActiveFilters && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-900 px-1.5 text-[11px] font-bold text-white dark:bg-white dark:text-slate-900">
                  {filterSummary.length}
                </span>
              )}
            </button>
          </div>

          {/* FILTER PANEL */}
          {showFilters && (
            <motion.div
              initial={{
                opacity: 0,
                height: 0,
              }}
              animate={{
                opacity: 1,
                height: 'auto',
              }}
              transition={{
                duration: 0.3,
              }}
              className="overflow-hidden"
            >
              <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {/* CATEGORY */}
                  <div>
                    <label
                      htmlFor="audit-category"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
                    >
                      Category
                    </label>

                    <select
                      id="audit-category"
                      value={categoryFilter}
                      onChange={(event) =>
                        setCategoryFilter(
                          event.target.value,
                        )
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    >
                      {CATEGORY_OPTIONS.map(
                        (category) => (
                          <option
                            key={category}
                            value={category}
                          >
                            {category}
                          </option>
                        ),
                      )}
                    </select>
                  </div>

                  {/* DATE FROM */}
                  <div>
                    <label
                      htmlFor="audit-from-date"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
                    >
                      Date From
                    </label>

                    <div className="relative">
                      <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />

                      <input
                        id="audit-from-date"
                        type="date"
                        value={fromDate}
                        max={
                          toDate ||
                          undefined
                        }
                        onChange={(event) =>
                          setFromDate(
                            event.target.value,
                          )
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* DATE TO */}
                  <div>
                    <label
                      htmlFor="audit-to-date"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
                    >
                      Date To
                    </label>

                    <div className="relative">
                      <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />

                      <input
                        id="audit-to-date"
                        type="date"
                        value={toDate}
                        min={
                          fromDate ||
                          undefined
                        }
                        onChange={(event) =>
                          setToDate(
                            event.target.value,
                          )
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                    </div>
                  </div>
                </div>

                {/* FILTER ACTIONS */}
                <div className="mt-4 flex items-center justify-between gap-3">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {hasActiveFilters
                      ? `${filterSummary.length} active filter${
                          filterSummary.length ===
                          1
                            ? ''
                            : 's'
                        }`
                      : 'No filters applied'}
                  </div>

                  <button
                    type="button"
                    onClick={
                      handleClearFilters
                    }
                    disabled={
                      !hasActiveFilters
                    }
                    className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition disabled:cursor-not-allowed disabled:opacity-40 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <X className="h-4 w-4" />
                    Clear Filters
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </div>

        {/* TABLE CARD */}
        <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          {/* TABLE HEADER */}
          <div className="flex flex-col gap-2 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                System Activity
              </h2>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Showing {showingStart}–
                {showingEnd} of{' '}
                {filteredLogs.length}{' '}
                matching records
              </p>
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400">
              10 records per page
            </div>
          </div>

          {/* TABLE */}
          <div className="overflow-x-auto">
            <table className="min-w-[900px] w-full">
              <thead className="bg-slate-50 dark:bg-slate-950">
                <tr>
                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Action
                  </th>

                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    User
                  </th>

                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Target
                  </th>

                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Timestamp
                  </th>

                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Category
                  </th>
                </tr>
              </thead>

              <tbody>
                {paginatedLogs.map((log) => (
                  <tr
                    key={log.id}
                    className="border-t border-slate-100 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                  >
                    <td className="px-5 py-4 text-sm font-medium text-slate-800 dark:text-slate-100">
                      {log.action}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600 dark:text-slate-300">
                      {log.actor}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600 dark:text-slate-300">
                      {targetFor(log)}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-500 dark:text-slate-400">
                      {formatDateTime(
                        log.timestamp,
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {log.category}
                      </span>
                    </td>
                  </tr>
                ))}

                {paginatedLogs.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-16 text-center"
                    >
                      <div className="text-slate-500 dark:text-slate-400">
                        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                          <Search className="h-5 w-5" />
                        </div>

                        <p className="text-sm font-medium">
                          No audit logs found
                        </p>

                        <p className="mt-1 text-xs">
                          Try changing your search
                          or filter criteria.
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}
          {filteredLogs.length > 0 && (
            <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Page {currentPage} of{' '}
                {totalPages}
              </div>

              <div className="flex items-center gap-1">
                {/* PREVIOUS */}
                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage(
                      (page) =>
                        Math.max(
                          1,
                          page - 1,
                        ),
                    )
                  }
                  disabled={currentPage === 1}
                  className="inline-flex h-9 items-center gap-1 rounded-lg px-3 text-sm font-medium text-slate-600 transition disabled:cursor-not-allowed disabled:opacity-40 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>

                {/* PAGE NUMBERS */}
                <div className="hidden items-center gap-1 sm:flex">
                  {pageNumbers.map(
                    (page, pageIndex) => {
                      if (
                        page ===
                        'ellipsis'
                      ) {
                        return (
                          <span
                            key={`ellipsis-${pageIndex}`}
                            className="px-2 text-slate-400 dark:text-slate-500"
                          >
                            …
                          </span>
                        )
                      }

                      const isCurrent =
                        page ===
                        currentPage

                      return (
                        <button
                          key={page}
                          type="button"
                          onClick={() =>
                            setCurrentPage(
                              page,
                            )
                          }
                          className={`h-9 min-w-9 rounded-lg px-2 text-sm font-medium transition ${
                            isCurrent
                              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                          }`}
                        >
                          {page}
                        </button>
                      )
                    },
                  )}
                </div>

                {/* MOBILE PAGE INDICATOR */}
                <span className="px-3 text-sm text-slate-600 dark:text-slate-300 sm:hidden">
                  {currentPage} /{' '}
                  {totalPages}
                </span>

                {/* NEXT */}
                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage(
                      (page) =>
                        Math.min(
                          totalPages,
                          page + 1,
                        ),
                    )
                  }
                  disabled={
                    currentPage ===
                    totalPages
                  }
                  className="inline-flex h-9 items-center gap-1 rounded-lg px-3 text-sm font-medium text-slate-600 transition disabled:cursor-not-allowed disabled:opacity-40 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </>
  )
}