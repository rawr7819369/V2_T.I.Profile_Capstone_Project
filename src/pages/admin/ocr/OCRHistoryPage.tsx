import { useState, useEffect } from 'react'
import AdminLayout from '../../../layouts/AdminLayout'
import OCRHistory from '../../../modules/ocr/OCRHistory'
import { supabase } from '../../../supabase/config'
import { useAuthContext } from '../../../context/AuthContext'
import { downloadFileWithFallback } from '../../../utils/download'

interface OCRHistoryItem {
  id: string
  queueItemId: string
  document: string
  user: string
  date: string
  accuracy: string
  status: 'Completed' | 'Needs Review'
  fileUrl?: string
}

export default function OCRHistoryPage() {
  const { userProfile } = useAuthContext()

  const [historyItems, setHistoryItems] = useState<
    OCRHistoryItem[]
  >([])

  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userProfile) {
      setHistoryItems([])
      setLoading(false)
      return
    }

    const deptId = (
      userProfile.department || 'general'
    )
      .toLowerCase()
      .trim()

    const loadHistory = async () => {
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
              ocr_processed,
              ocr_confidence,
              status,
              metadata
            `
          )
          .eq('department_id', deptId)
          .eq('ocr_processed', true)
          .order('uploaded_at', {
            ascending: false,
          })

        if (error) {
          throw error
        }

        const history: OCRHistoryItem[] = (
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

          const ocrConfidence =
            row.ocr_confidence !== null &&
            row.ocr_confidence !== undefined
              ? Number(row.ocr_confidence)
              : null

          const status =
            row.status === 'Verified'
              ? 'Completed'
              : 'Needs Review'

          return {
            id: String(row.id),
            queueItemId: String(row.id),
            document: title || fileName,
            user: String(row.uploaded_by || ''),
            date: uploadedAt.toLocaleDateString(
              'en-US',
              {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
              }
            ),
            accuracy:
              ocrConfidence !== null &&
              Number.isFinite(ocrConfidence)
                ? `${ocrConfidence.toFixed(1)}%`
                : 'N/A',
            status,
            fileUrl: row.file_url
              ? String(row.file_url)
              : undefined,
          }
        })

        setHistoryItems(history)
      } catch (error) {
        console.error(
          'Error loading OCR history:',
          error
        )
        setHistoryItems([])
      } finally {
        setLoading(false)
      }
    }

    void loadHistory()

    const channel = supabase
      .channel(`ocr-history-${userProfile.uid}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'documents',
          filter: `department_id=eq.${deptId}`,
        },
        () => {
          void loadHistory()
        }
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [userProfile])

  const handleDownload = async (id: string) => {
    const item = historyItems.find(
      historyItem => historyItem.id === id
    )

    if (!item?.fileUrl) {
      return
    }

    try {
      await downloadFileWithFallback(
        item.fileUrl,
        item.document
      )
    } catch (error) {
      console.error('Download error:', error)
    }
  }

  return (
    <AdminLayout>
      <OCRHistory
        historyItems={historyItems}
        onPreviewItem={() => undefined}
        onDeleteItem={id =>
          setHistoryItems(prev =>
            prev.filter(item => item.id !== id)
          )
        }
        onDownloadItem={handleDownload}
        loading={loading}
      />
    </AdminLayout>
  )
}