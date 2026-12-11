import { useState } from 'react'
import { Eye } from 'lucide-react'
import { openStoredDocument } from '../../utils/openStoredDocument'

interface OpenDocumentButtonProps {
  documentId: string
  label?: string
  className?: string
}

export default function OpenDocumentButton({
  documentId,
  label = 'View original',
  className = 'inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800',
}: OpenDocumentButtonProps) {
  const [opening, setOpening] = useState(false)
  const [error, setError] = useState('')

  const open = async () => {
    setOpening(true)
    setError('')

    try {
      await openStoredDocument(documentId)
    } catch (cause) {
      console.error('[OpenDocumentButton] Document view failed:', cause)
      setError(
        cause instanceof Error
          ? cause.message
          : 'Unable to open this document. Please try again.',
      )
    } finally {
      setOpening(false)
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={() => void open()}
        disabled={opening}
        className={className}
      >
        <Eye className="h-4 w-4" />
        {opening ? 'Opening…' : label}
      </button>
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-2 text-xs text-red-600 dark:text-red-400"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void open()}
            disabled={opening}
            className="font-semibold underline disabled:opacity-50"
          >
            Retry
          </button>
        </div>
      )}
    </div>
  )
}
