import AdminLayout from '../../../layouts/AdminLayout'
import OCRQueue from '../../../modules/ocr/OCRQueue'
import OCRViewer from '../../../modules/ocr/OCRViewer'
import { useMemo, useState, useEffect } from 'react'
import { supabase } from '../../../supabase/config'
import { useAuthContext } from '../../../context/AuthContext'
import { updateDocumentStatus } from '../../../supabase/documents'

type QueueItemStatus =
  | 'Processing'
  | 'Waiting'
  | 'Completed'
  | 'Failed'
  | 'Pending Review'
  | 'Approved'
  | 'Rejected'

interface QueueItem {
  id: string
  name: string
  date: string
  status: QueueItemStatus
  progress: number
  eta: string
  user: string
  previewText: string
  fullText: string
  fileUrl?: string
  keywords: string[]
  accuracy: number
  department: string
}

export default function OCRQueuePage() {
  const { userProfile } = useAuthContext()

  const [selectedItemId, setSelectedItemId] =
    useState<string | null>(null)

  const [items, setItems] = useState<QueueItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userProfile) {
      setItems([])
      setSelectedItemId(null)
      setLoading(false)
      return
    }

    const deptId = (
      userProfile.department || 'general'
    )
      .toLowerCase()
      .trim()

    const loadQueue = async () => {
      try {
        const { data, error } = await supabase
          .from('documents')
          .select(
            `
              id,
              file_name,
              file_url,
              uploaded_by,
              uploaded_at,
              extracted_text,
              ocr_confidence,
              ocr_processed,
              status,
              metadata,
              department_id
            `
          )
          .eq('department_id', deptId)
          .order('uploaded_at', {
            ascending: false,
          })

        if (error) {
          throw error
        }

        const queueItems: QueueItem[] = (
          data || []
        ).map(row => {
          const metadata =
            (row.metadata as Record<string, unknown> | null) ||
            {}

          const uploadedAt = row.uploaded_at
            ? new Date(String(row.uploaded_at))
            : new Date()

          const title =
            typeof metadata.title === 'string'
              ? metadata.title
              : ''

          const fileName =
            String(row.file_name || 'Untitled Document')

          const extractedText =
            String(row.extracted_text || '')

          const tags = Array.isArray(metadata.tags)
            ? metadata.tags.filter(
                (tag): tag is string =>
                  typeof tag === 'string'
              )
            : []

          const ocrProcessed =
            Boolean(row.ocr_processed)

          const statusValue = String(
            row.status || 'draft'
          )

          let status: QueueItemStatus = 'Waiting'

          if (!ocrProcessed) {
            status = 'Waiting'
          } else if (
            statusValue === 'Pending Verification'
          ) {
            status = 'Pending Review'
          } else if (
            statusValue === 'Verified'
          ) {
            status = 'Approved'
          } else if (
            statusValue === 'Returned for Correction'
          ) {
            status = 'Rejected'
          } else if (statusValue === 'draft') {
            status = 'Completed'
          } else if (statusValue === 'Archived') {
            status = 'Completed'
          }

          const accuracy =
            row.ocr_confidence !== null &&
            row.ocr_confidence !== undefined
              ? Number(row.ocr_confidence)
              : 0

          return {
            id: String(row.id),
            name: title || fileName,
            date: uploadedAt.toLocaleDateString(
              'en-US',
              {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
              }
            ),
            status,
            progress: ocrProcessed ? 100 : 0,
            eta: ocrProcessed
              ? 'Done'
              : 'Processing',
            user: String(row.uploaded_by || ''),
            previewText:
              extractedText.substring(0, 150) ||
              'No text extracted',
            fullText: extractedText,
            fileUrl: row.file_url
              ? String(row.file_url)
              : undefined,
            keywords: tags,
            accuracy: Number.isFinite(accuracy)
              ? accuracy
              : 0,
            department: String(
              metadata.department ||
                row.department_id ||
                'General'
            ),
          }
        })

        setItems(queueItems)

        setSelectedItemId(currentSelectedId => {
          if (
            currentSelectedId &&
            queueItems.some(
              item => item.id === currentSelectedId
            )
          ) {
            return currentSelectedId
          }

          return queueItems[0]?.id || null
        })
      } catch (error) {
        console.error(
          'Error loading OCR queue:',
          error
        )
        setItems([])
        setSelectedItemId(null)
      } finally {
        setLoading(false)
      }
    }

    void loadQueue()

    const channel = supabase
      .channel(`ocr-queue-${userProfile.uid}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'documents',
          filter: `department_id=eq.${deptId}`,
        },
        () => {
          void loadQueue()
        }
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [userProfile])

  const selectedDocument = useMemo(
    () =>
      items.find(
        item => item.id === selectedItemId
      ) ??
      items[0] ??
      null,
    [selectedItemId, items]
  )

  const handleApprove = async (id: string) => {
    if (!userProfile) return

    try {
      await updateDocumentStatus(
        id,
        'Verified',
        'admin_review',
        userProfile.uid,
        userProfile.fullName,
        'Document approved by admin'
      )
    } catch (error) {
      console.error(
        'Error approving document:',
        error
      )
    }
  }

  const handleReject = async (id: string) => {
    if (!userProfile) return

    try {
      await updateDocumentStatus(
        id,
        'Returned for Correction',
        'admin_review',
        userProfile.uid,
        userProfile.fullName,
        'Document rejected by admin'
      )
    } catch (error) {
      console.error(
        'Error rejecting document:',
        error
      )
    }
  }

  if (loading) {
    return (
      <AdminLayout>
        <div className="p-8">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-slate-200 rounded w-1/4"></div>

            <div className="h-4 bg-slate-200 rounded w-1/2"></div>

            <div className="space-y-2 mt-8">
              {[1, 2, 3].map(i => (
                <div
                  key={i}
                  className="h-16 bg-slate-200 rounded"
                ></div>
              ))}
            </div>
          </div>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <OCRQueue
          queueItems={items}
          selectedItemId={selectedItemId || ''}
          onSelectItem={setSelectedItemId}
          onApprove={handleApprove}
          onReject={handleReject}
        />

        <OCRViewer document={selectedDocument} />
      </div>
    </AdminLayout>
  )
}
