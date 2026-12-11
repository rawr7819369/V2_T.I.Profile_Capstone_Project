import { motion } from 'framer-motion'
import {
  History,
  FileText,
  Calendar,
  Building,
  CheckCircle2,
  Clock,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Archive,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import StaffLayout from '../../layouts/StaffLayout'
import {
  subscribeToUserDocuments,
  type InstitutionDocument,
} from '../../supabase/documents'
import { useAuthContext } from '../../context/AuthContext'
import OpenDocumentButton from '../../components/files/OpenDocumentButton'
import { getDisplayName, getSecondaryTitle } from '../../utils/fileNames'

type UploadStatus =
  | 'Pending Verification'
  | 'Verified'
  | 'Returned for Correction'
  | 'Archived'
  | 'draft'
  | 'deleted'
  | string

interface UploadRecord {
  id: string
  fileName: string
  secondaryTitle?: string
  uploadedAt: string
  uploadedAtMs: number
  fileSize: string
  category: string
  detectedType: string
  status: UploadStatus
}

const DOCUMENTS_PER_PAGE = 10

function safeDate(value: Date | string | number | null | undefined): Date | null {
  if (value === null || value === undefined) return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

function firstText(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return ''
}

function getDepartmentAbbreviation(department: string | null | undefined): string {
  const value = (department || '').trim()
  if (!value) return 'DEPTABBR'
  const normalized = value.toLowerCase().replace(/\s+/g, ' ').trim()
  const knownDepartments: Record<string, string> = {
    ccs: 'CCS',
    'college of computer studies': 'CCS',
    cba: 'CBA',
    'college of business administration': 'CBA',
    coe: 'COE',
    'college of engineering': 'COE',
    cea: 'CEA',
    cas: 'CAS',
    shs: 'SHS',
    'senior high school': 'SHS',
    reg: 'REG',
    registrar: 'REG',
    'registrar office': 'REG',
  }
  if (knownDepartments[normalized]) return knownDepartments[normalized]
  const prefix = value.match(/^([a-z]{2,5})\s*[[(]/i)
  if (prefix) return prefix[1].toUpperCase()
  const words = value.replace(/[()[\]]/g, ' ').trim().split(/\s+/).filter(Boolean)
  if (words.length === 1) return words[0].toUpperCase()
  return words.map(word => word[0]).join('').toUpperCase()
}

function getDetectedCategory(
  document: InstitutionDocument,
  staffDepartment: string | null | undefined,
): string {
  const metadata = asRecord(document.metadata)
  const fields = asRecord(metadata.extractedFields)
  const suggestions = asRecord(document.classificationSuggestions)
  const accessLevel = firstText(
    metadata.suggestedAccessLevel,
    metadata.suggested_access_level,
    metadata.accessLevel,
    metadata.access_level,
    fields.suggestedAccessLevel,
    fields.suggested_access_level,
    fields.accessLevel,
    fields.access_level,
    suggestions.suggestedAccessLevel,
    suggestions.suggested_access_level,
    suggestions.accessLevel,
    suggestions.access_level,
  )
  const normalized = accessLevel.toLowerCase().replace(/[_\s]+/g, '-').trim()
  if (
    ['general', 'public', 'general-institution', 'institution-wide',
      'general-departments', 'general-department', 'institution'].includes(normalized)
  ) {
    return 'General Institution'
  }
  return `Department-Specific (${getDepartmentAbbreviation(
    firstText(metadata.department, staffDepartment),
  )})`
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 Bytes'
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), sizes.length - 1)
  return `${Math.round((bytes / Math.pow(1024, index)) * 100) / 100} ${sizes[index]}`
}

function getStatusStyle(status: string) {
  switch (status) {
    case 'Pending Verification':
      return {
        label: 'Pending Verification',
        className: 'bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300',
        Icon: Clock,
      }
    case 'Verified':
      return {
        label: 'Verified',
        className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300',
        Icon: CheckCircle2,
      }
    case 'Returned for Correction':
      return {
        label: 'Returned for Correction',
        className: 'bg-red-100 text-red-800 dark:bg-red-400/15 dark:text-red-300',
        Icon: RotateCcw,
      }
    case 'Archived':
      return {
        label: 'Archived',
        className: 'bg-blue-100 text-blue-800 dark:bg-blue-400/15 dark:text-blue-300',
        Icon: Archive,
      }
    default:
      return {
        label: status || 'Unknown',
        className: 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
        Icon: History,
      }
  }
}

export default function StaffUploadHistory() {
  const { userProfile } = useAuthContext()
  const [documents, setDocuments] = useState<InstitutionDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)

  useEffect(() => {
    if (!userProfile?.uid) {
      setDocuments([])
      setLoading(false)
      return
    }

    setLoading(true)
    setCurrentPage(1)
    const unsubscribe = subscribeToUserDocuments(
      userProfile.uid,
      docs => {
        // Do not reset the page when a realtime status update arrives.
        setDocuments(docs)
        setLoading(false)
      },
      userProfile.department,
    )
    return () => unsubscribe()
  }, [userProfile?.uid, userProfile?.department])

  const uploadRecords = useMemo<UploadRecord[]>(() => {
    return documents
      .filter(doc => doc.status !== 'deleted')
      .map(doc => {
        const uploadedDate = safeDate(doc.uploadedAt)
        return {
          id: doc.id,
          fileName: getDisplayName(doc),
          secondaryTitle: getSecondaryTitle(doc),
          uploadedAt: uploadedDate
            ? uploadedDate.toLocaleString('en-US', {
                year: 'numeric', month: '2-digit', day: '2-digit',
                hour: '2-digit', minute: '2-digit',
              })
            : 'Unknown',
          uploadedAtMs: uploadedDate?.getTime() ?? 0,
          fileSize: formatFileSize(doc.fileSize),
          category: getDetectedCategory(doc, userProfile?.department),
          detectedType: firstText(doc.metadata?.category) || 'Uncategorized',
          // Display the actual persisted status; never silently turn a rejection into Pending.
          status: doc.status || 'Unknown',
        }
      })
      .sort((a, b) => b.uploadedAtMs - a.uploadedAtMs)
  }, [documents, userProfile?.department])

  const totalPages = Math.max(1, Math.ceil(uploadRecords.length / DOCUMENTS_PER_PAGE))
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages)
  const startIndex = (safeCurrentPage - 1) * DOCUMENTS_PER_PAGE
  const paginatedRecords = uploadRecords.slice(startIndex, startIndex + DOCUMENTS_PER_PAGE)

  const pageNumbers = useMemo(() => {
    const start = Math.max(1, Math.min(safeCurrentPage - 2, totalPages - 4))
    return Array.from({ length: Math.min(5, totalPages) }, (_, i) => start + i)
  }, [safeCurrentPage, totalPages])

  const goToPage = (page: number) => {
    if (page < 1 || page > totalPages) return
    setCurrentPage(page)
  }

  return (
    <StaffLayout>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Upload History</h1>
            <p className="mt-1 text-slate-600 dark:text-slate-300">
              Audit log of all physical documents scanned and files uploaded by your staff account.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white/70 px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-200">
            Total Uploads:{' '}
            <span className="font-bold text-yellow-600 dark:text-yellow-400">{uploadRecords.length}</span>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12 text-slate-500 dark:text-slate-400">
            Loading upload history...
          </div>
        ) : uploadRecords.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white/80 py-12 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
            <FileText className="h-12 w-12 text-slate-300" />
            <p className="mt-4 text-slate-500">No upload history found</p>
          </div>
        ) : (
          <>
            <div className="overflow-hidden rounded-[28px] border border-slate-200/80 bg-white/70 shadow-sm backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/70">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600 dark:text-slate-300">
                  <thead className="border-b border-slate-200/80 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-400">
                    <tr>
                      <th className="px-6 py-4">Document Name</th>
                      <th className="px-6 py-4">Upload Date</th>
                      <th className="px-6 py-4">Detected Category</th>
                      <th className="px-6 py-4">File Size</th>
                      <th className="px-6 py-4">Current Status</th>
                      <th className="px-6 py-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80 dark:divide-slate-700/70">
                    {paginatedRecords.map(record => {
                      const status = getStatusStyle(record.status)
                      const StatusIcon = status.Icon
                      return (
                        <tr key={record.id} className="transition hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="rounded-xl bg-yellow-400/15 p-2 text-yellow-600 dark:text-yellow-300">
                                <FileText className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-900 dark:text-white">{record.fileName}</p>
                                {record.secondaryTitle && (
                                  <p className="mt-1 text-xs text-slate-500">
                                    OCR title: {record.secondaryTitle}
                                  </p>
                                )}
                                <p className="text-xs text-slate-500 dark:text-slate-400">{record.detectedType}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-xs font-medium text-slate-700 dark:text-slate-300">
                            <Calendar className="mr-1 inline h-3.5 w-3.5" />{record.uploadedAt}
                          </td>
                          <td className="px-6 py-4 text-xs font-medium text-slate-700 dark:text-slate-300">
                            <Building className="mr-1 inline h-3.5 w-3.5" />{record.category}
                          </td>
                          <td className="px-6 py-4 text-xs font-medium text-slate-500 dark:text-slate-400">
                            {record.fileSize}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${status.className}`}>
                              <StatusIcon className="h-3 w-3" />{status.label}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <OpenDocumentButton
                              documentId={record.id}
                              label="View"
                              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                            />
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Showing <span className="font-semibold text-slate-700 dark:text-slate-200">{startIndex + 1}</span> to{' '}
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {Math.min(startIndex + DOCUMENTS_PER_PAGE, uploadRecords.length)}
                </span>{' '}of{' '}
                <span className="font-semibold text-slate-700 dark:text-slate-200">{uploadRecords.length}</span> uploads
              </div>
              {totalPages > 1 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => goToPage(safeCurrentPage - 1)}
                    disabled={safeCurrentPage === 1}
                    className="flex h-10 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <ChevronLeft className="h-4 w-4" /><span className="hidden sm:inline">Previous</span>
                  </button>
                  <div className="flex items-center gap-1">
                    {pageNumbers.map(page => (
                      <button
                        key={page}
                        type="button"
                        onClick={() => goToPage(page)}
                        aria-current={safeCurrentPage === page ? 'page' : undefined}
                        className={`h-10 min-w-10 rounded-xl px-3 text-sm font-semibold transition ${
                          safeCurrentPage === page
                            ? 'bg-yellow-400 text-slate-950 shadow-sm hover:bg-yellow-300'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                        }`}
                      >
                        {page}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => goToPage(safeCurrentPage + 1)}
                    disabled={safeCurrentPage === totalPages}
                    className="flex h-10 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <span className="hidden sm:inline">Next</span><ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </motion.div>
    </StaffLayout>
  )
}
