import { useState } from 'react'
import { CheckCircle2, AlertTriangle, FileText, Tag, Shield, Archive, Calendar, DollarSign, User, Hash, BookOpen } from 'lucide-react'
import type { ClassificationResult } from '../../lib/documentClassifier'

interface OCRVerificationPanelProps {
  classification: ClassificationResult
  fileName: string
  onAccept: () => void
  onEdit: (editedData: any) => void
  onReject: () => void
  isAdmin?: boolean
}

export default function OCRVerificationPanel({ 
  classification, 
  fileName, 
  onAccept, 
  onEdit, 
  onReject,
  isAdmin = false 
}: OCRVerificationPanelProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editedData, setEditedData] = useState(classification.metadata)

  const handleSaveEdit = () => {
    onEdit(editedData)
    setIsEditing(false)
  }

  const handleCancelEdit = () => {
    setEditedData(classification.metadata)
    setIsEditing(false)
  }

  const getAccessLevelColor = (level: string) => {
    switch (level) {
      case 'public': return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
      case 'department': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300'
      case 'private': return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
      case 'confidential': return 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
      default: return 'bg-slate-100 text-slate-700'
    }
  }

  const getArchiveCategoryColor = (category: string) => {
    switch (category) {
      case 'permanent': return 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300'
      case '10-year': return 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300'
      case '5-year': return 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300'
      case 'temporary': return 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
      default: return 'bg-slate-100 text-slate-700'
    }
  }

  return (
    <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-gradient-to-br from-amber-400 to-yellow-500 p-2.5">
            <FileText className="h-5 w-5 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">OCR Analysis Results</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">{fileName}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
            classification.confidence >= 85 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' :
            classification.confidence >= 65 ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' :
            'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
          }`}>
            {classification.confidence.toFixed(0)}% Confidence
          </span>
        </div>
      </div>

      {/* Classification Reasoning */}
      {classification.reasoning.length > 0 && (
        <div className="mb-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            <span className="text-sm font-semibold text-slate-900 dark:text-white">Classification Reasoning</span>
          </div>
          <ul className="space-y-1">
            {classification.reasoning.map((reason, idx) => (
              <li key={idx} className="text-sm text-slate-600 dark:text-slate-400">• {reason}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Metadata Grid */}
      <div className="grid gap-4 sm:grid-cols-2 mb-6">
        {/* Title */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center gap-2 mb-2">
            <FileText className="h-4 w-4 text-slate-500" />
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Document Title</span>
          </div>
          {isEditing ? (
            <input
              type="text"
              value={editedData.title}
              onChange={(e) => setEditedData({ ...editedData, title: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
            />
          ) : (
            <p className="text-sm font-medium text-slate-900 dark:text-white">{editedData.title}</p>
          )}
        </div>

        {/* Category */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center gap-2 mb-2">
            <Tag className="h-4 w-4 text-slate-500" />
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Category</span>
          </div>
          {isEditing ? (
            <input
              type="text"
              value={editedData.category}
              onChange={(e) => setEditedData({ ...editedData, category: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
            />
          ) : (
            <p className="text-sm font-medium text-slate-900 dark:text-white">{editedData.category}</p>
          )}
        </div>

        {/* Department */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center gap-2 mb-2">
            <Shield className="h-4 w-4 text-slate-500" />
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Department</span>
          </div>
          {isEditing ? (
            <input
              type="text"
              value={editedData.department}
              onChange={(e) => setEditedData({ ...editedData, department: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
            />
          ) : (
            <p className="text-sm font-medium text-slate-900 dark:text-white">{editedData.department}</p>
          )}
        </div>

        {/* Access Level */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center gap-2 mb-2">
            <Shield className="h-4 w-4 text-slate-500" />
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Suggested Access Level</span>
          </div>
          {isEditing ? (
            <select
              value={editedData.suggestedAccessLevel}
              onChange={(e) => setEditedData({ ...editedData, suggestedAccessLevel: e.target.value as any })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
            >
              <option value="public">Public</option>
              <option value="department">Department</option>
              <option value="private">Private</option>
              <option value="confidential">Confidential</option>
            </select>
          ) : (
            <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getAccessLevelColor(editedData.suggestedAccessLevel)}`}>
              {editedData.suggestedAccessLevel}
            </span>
          )}
        </div>

        {/* Archive Category */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center gap-2 mb-2">
            <Archive className="h-4 w-4 text-slate-500" />
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Suggested Archive Category</span>
          </div>
          {isEditing ? (
            <select
              value={editedData.suggestedArchiveCategory}
              onChange={(e) => setEditedData({ ...editedData, suggestedArchiveCategory: e.target.value as any })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
            >
              <option value="permanent">Permanent</option>
              <option value="10-year">10-Year</option>
              <option value="5-year">5-Year</option>
              <option value="temporary">Temporary</option>
            </select>
          ) : (
            <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getArchiveCategoryColor(editedData.suggestedArchiveCategory)}`}>
              {editedData.suggestedArchiveCategory}
            </span>
          )}
        </div>

        {/* Tags */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800 sm:col-span-2">
          <div className="flex items-center gap-2 mb-2">
            <Tag className="h-4 w-4 text-slate-500" />
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Suggested Tags</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {editedData.tags.map((tag, idx) => (
              <span key={idx} className="rounded-full bg-slate-200 px-3 py-1 text-xs text-slate-700 dark:bg-slate-700 dark:text-slate-300">
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Extracted Fields */}
      {editedData.extractedFields && (
        <div className="mb-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
          <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">Extracted Information</h4>
          <div className="grid gap-3 sm:grid-cols-2">
            {editedData.extractedFields.dates && editedData.extractedFields.dates.length > 0 && (
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-slate-500" />
                <div>
                  <span className="text-xs text-slate-600 dark:text-slate-400">Dates:</span>
                  <p className="text-sm text-slate-900 dark:text-white">{editedData.extractedFields.dates.join(', ')}</p>
                </div>
              </div>
            )}
            {editedData.extractedFields.amounts && editedData.extractedFields.amounts.length > 0 && (
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-slate-500" />
                <div>
                  <span className="text-xs text-slate-600 dark:text-slate-400">Amounts:</span>
                  <p className="text-sm text-slate-900 dark:text-white">{editedData.extractedFields.amounts.join(', ')}</p>
                </div>
              </div>
            )}
            {editedData.extractedFields.names && editedData.extractedFields.names.length > 0 && (
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-slate-500" />
                <div>
                  <span className="text-xs text-slate-600 dark:text-slate-400">Names:</span>
                  <p className="text-sm text-slate-900 dark:text-white">{editedData.extractedFields.names.join(', ')}</p>
                </div>
              </div>
            )}
            {editedData.extractedFields.referenceNumbers && editedData.extractedFields.referenceNumbers.length > 0 && (
              <div className="flex items-center gap-2">
                <Hash className="h-4 w-4 text-slate-500" />
                <div>
                  <span className="text-xs text-slate-600 dark:text-slate-400">References:</span>
                  <p className="text-sm text-slate-900 dark:text-white">{editedData.extractedFields.referenceNumbers.join(', ')}</p>
                </div>
              </div>
            )}
            {editedData.extractedFields.author && (
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-slate-500" />
                <div>
                  <span className="text-xs text-slate-600 dark:text-slate-400">Author:</span>
                  <p className="text-sm text-slate-900 dark:text-white">{editedData.extractedFields.author}</p>
                </div>
              </div>
            )}
            {editedData.extractedFields.publicationDate && (
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-slate-500" />
                <div>
                  <span className="text-xs text-slate-600 dark:text-slate-400">Publication Date:</span>
                  <p className="text-sm text-slate-900 dark:text-white">{editedData.extractedFields.publicationDate}</p>
                </div>
              </div>
            )}
          </div>
          {editedData.extractedFields.documentSummary && (
            <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-2 mb-2">
                <BookOpen className="h-4 w-4 text-slate-500" />
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Document Summary</span>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300 italic">{editedData.extractedFields.documentSummary}</p>
            </div>
          )}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-3">
        {isEditing ? (
          <>
            <button
              onClick={handleSaveEdit}
              className="flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600"
            >
              <CheckCircle2 className="h-4 w-4" />
              Save Changes
            </button>
            <button
              onClick={handleCancelEdit}
              className="flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => setIsEditing(true)}
              className="flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Edit
            </button>
            <button
              onClick={onAccept}
              className="flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600"
            >
              <CheckCircle2 className="h-4 w-4" />
              {isAdmin ? 'Process Document' : 'Submit for Approval'}
            </button>
            {!isAdmin && (
              <button
                onClick={onReject}
                className="flex items-center gap-2 rounded-full border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 dark:border-rose-600 dark:text-rose-300 dark:hover:bg-rose-900/20"
              >
                <AlertTriangle className="h-4 w-4" />
                Reject
              </button>
            )}
          </>
        )}
      </div>
    </div>
  )
}
