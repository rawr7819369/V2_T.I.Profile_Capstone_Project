import { useState } from 'react'
import { supabase } from '../../supabase/config'
import OpenDocumentButton from '../files/OpenDocumentButton'
import {
  updateDocumentMetadata,
  updateDocumentStatus,
  type DocumentStatusLabel,
  type InstitutionDocument,
} from '../../supabase/documents'
import { useAuthContext } from '../../context/AuthContext'
import { getDisplayName, getSecondaryTitle } from '../../utils/fileNames'

export interface AdminClassificationReviewProps {
  document: InstitutionDocument
  classification: {
    suggestedDepartment: string
    suggestedAccessLevel: 'Department-only' | 'General/Institution-wide'
    suggestedCategory: string
    matchedKeywords: string[]
  }
  onCompleted?: () => void
}

const accessLevelOptions = [
  'Department-only',
  'General/Institution-wide',
] as const

const finalStatusOptions = ['Verified', 'Archived'] as const

export default function AdminClassificationReview({
  document,
  classification,
  onCompleted,
}: AdminClassificationReviewProps) {
  const { userProfile } = useAuthContext()

  const [form, setForm] = useState({
    title: document.metadata.title || '',
    department:
      document.metadata.department ||
      classification.suggestedDepartment ||
      '',
    category:
      document.metadata.category ||
      classification.suggestedCategory ||
      '',
    accessLevel:
      classification.suggestedAccessLevel ||
      'Department-only',
    documentType: document.metadata.documentType || '',
    referenceNumber: document.metadata.referenceNumber || '',
    tags: (document.metadata.tags || []).join(', '),
    adminComment: '',
    finalStatus:
      'Verified' as (typeof finalStatusOptions)[number],
  })

  const [submitting, setSubmitting] = useState(false)

  const updateField = <
    K extends keyof typeof form
  >(
    field: K,
    value: (typeof form)[K]
  ) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  const buildUpdatedMetadata = () => {
    const tags = form.tags
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean)

    return {
      ...document.metadata,
      title:
        form.title.trim() ||
        document.metadata.title ||
        'Untitled document',
      department:
        form.department.trim() ||
        document.metadata.department ||
        classification.suggestedDepartment,
      category:
        form.category.trim() ||
        document.metadata.category ||
        classification.suggestedCategory,
      documentType:
        form.documentType.trim() ||
        document.metadata.documentType ||
        'Document',
      referenceNumber:
        form.referenceNumber.trim() ||
        document.metadata.referenceNumber ||
        '',
      tags,
      sourceOffice:
        document.metadata.sourceOffice ||
        document.metadata.department ||
        form.department.trim(),
    }
  }

  const logAuditAction = async (
    action: string,
    details: string
  ) => {
    if (!userProfile) return

    const { error } = await supabase
      .from('audit_logs')
      .insert({
        actor:
          userProfile.fullName ||
          userProfile.email ||
          'Admin User',
        action,
        target: getDisplayName(document),
        category: 'document',
        document_id: document.id,
        document_name: getDisplayName(document),
        department:
          (userProfile.department || '')
            .toLowerCase()
            .trim(),
        timestamp: new Date().toISOString(),
        metadata: {
          userId: userProfile.uid,
          userName:
            userProfile.fullName ||
            userProfile.email ||
            'Admin User',
          userRole:
            userProfile.role || 'admin',
          details,
        },
      })

    if (error) {
      throw error
    }
  }

  const handleAction = async (
    action: 'verify' | 'return' | 'reject',
    status: DocumentStatusLabel,
    actionLabel: string,
    stage: string,
    details: string
  ) => {
    if (!userProfile) {
      console.warn(
        'AdminClassificationReview: admin user not available'
      )
      return
    }

    setSubmitting(true)

    try {
      const updatedMetadata =
        buildUpdatedMetadata()

      await updateDocumentMetadata(
        document.id,
        updatedMetadata,
        userProfile.uid,
        userProfile.fullName ||
          userProfile.email
      )

      await updateDocumentStatus(
        document.id,
        status,
        stage,
        userProfile.uid,
        userProfile.fullName ||
          userProfile.email,
        details
      )

      await logAuditAction(
        actionLabel,
        details
      )

      onCompleted?.()
    } catch (error) {
      console.error(
        `AdminClassificationReview: ${action} failed`,
        error
      )
    } finally {
      setSubmitting(false)
    }
  }

  const canSubmit = !!userProfile

  return (
    <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div className="mb-6 flex flex-col gap-3 border-b border-slate-200 pb-5 dark:border-slate-700">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-600 dark:text-amber-300">
              Pending Verification
            </p>

            <h3 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
              {getDisplayName(document)}
            </h3>
            {getSecondaryTitle(document) && (
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {getSecondaryTitle(document)}
              </p>
            )}
          </div>

          <div className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-200">
            Staff confirmation review
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs text-slate-600 dark:text-slate-300">
          {classification.matchedKeywords.length >
          0 ? (
            classification.matchedKeywords.map(
              (keyword) => (
                <span
                  key={keyword}
                  className="rounded-full bg-slate-100 px-2.5 py-1 dark:bg-slate-800"
                >
                  {keyword}
                </span>
              )
            )
          ) : (
            <span className="rounded-full bg-slate-100 px-2.5 py-1 dark:bg-slate-800">
              No direct keyword matches
            </span>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
              Title
            </span>

            <input
              value={form.title}
              onChange={(event) =>
                updateField(
                  'title',
                  event.target.value
                )
              }
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-amber-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
              Department
            </span>

            <input
              value={form.department}
              onChange={(event) =>
                updateField(
                  'department',
                  event.target.value
                )
              }
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-amber-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
              Category
            </span>

            <input
              value={form.category}
              onChange={(event) =>
                updateField(
                  'category',
                  event.target.value
                )
              }
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-amber-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
              Document type
            </span>

            <input
              value={form.documentType}
              onChange={(event) =>
                updateField(
                  'documentType',
                  event.target.value
                )
              }
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-amber-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            />
          </label>
        </div>

        <div className="space-y-4">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
              Access level
            </span>

            <select
              value={form.accessLevel}
              onChange={(event) =>
                updateField(
                  'accessLevel',
                  event.target.value as typeof form.accessLevel
                )
              }
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-amber-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            >
              {accessLevelOptions.map(
                (level) => (
                  <option
                    key={level}
                    value={level}
                  >
                    {level}
                  </option>
                )
              )}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
              Reference number
            </span>

            <input
              value={form.referenceNumber}
              onChange={(event) =>
                updateField(
                  'referenceNumber',
                  event.target.value
                )
              }
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-amber-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-200">
              Keywords
            </span>

            <input
              value={form.tags}
              onChange={(event) =>
                updateField(
                  'tags',
                  event.target.value
                )
              }
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-amber-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            />
          </label>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500 dark:text-slate-400">
              Classification suggestion
            </p>

            <div className="mt-3 space-y-2 text-sm text-slate-700 dark:text-slate-200">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">
                  Suggested department
                </span>

                <strong>
                  {classification.suggestedDepartment}
                </strong>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">
                  Suggested category
                </span>

                <strong>
                  {classification.suggestedCategory}
                </strong>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">
                  Suggested access
                </span>

                <strong>
                  {classification.suggestedAccessLevel}
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">
            Admin comment
          </span>

          <textarea
            rows={3}
            value={form.adminComment}
            onChange={(event) =>
              updateField(
                'adminComment',
                event.target.value
              )
            }
            placeholder="Optional note for staff correction or rejection"
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-amber-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
          />
        </label>
      </div>

      <div className="mt-6 flex flex-col gap-3 border-t border-slate-200 pt-5 dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
            Final status
          </label>

          <select
            value={form.finalStatus}
            onChange={(event) =>
              updateField(
                'finalStatus',
                event.target.value as (typeof finalStatusOptions)[number]
              )
            }
            className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
          >
            {finalStatusOptions.map(
              (status) => (
                <option
                  key={status}
                  value={status}
                >
                  {status}
                </option>
              )
            )}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <OpenDocumentButton documentId={document.id} />

          <button
            type="button"
            onClick={() => {
              if (!canSubmit) return

              const comment =
                form.adminComment.trim()

              const finalStatus =
                form.finalStatus

              void handleAction(
                'verify',
                finalStatus,
                'Document verified by admin',
                'admin_classification_verified',
                comment ||
                  `Document verified by admin and final status set to ${finalStatus}.`
              )
            }}
            disabled={!canSubmit || submitting}
            className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting
              ? 'Saving...'
              : 'Verify'}
          </button>

          <button
            type="button"
            onClick={() => {
              if (!canSubmit) return

              const comment =
                form.adminComment.trim()

              void handleAction(
                'return',
                'Returned for Correction',
                'Document returned for correction',
                'admin_classification_returned',
                comment ||
                  'This document was returned for correction. Please review all fields.'
              )
            }}
            disabled={!canSubmit || submitting}
            className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Return for Correction
          </button>

          <button
            type="button"
            onClick={() => {
              if (!canSubmit) return

              const comment =
                form.adminComment.trim()

              if (!comment) {
                window.alert(
                  'Please provide a clear reason before rejecting this document.'
                )
                return
              }

              void handleAction(
                'reject',
                'Returned for Correction',
                'Document rejected by admin',
                'admin_classification_rejected',
                comment
              )
            }}
            disabled={!canSubmit || submitting}
            className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Reject
          </button>
        </div>
      </div>
    </div>
  )
}
