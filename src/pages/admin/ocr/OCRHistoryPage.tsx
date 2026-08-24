import { useState, useEffect } from 'react'
import AdminLayout from '../../../layouts/AdminLayout'
import OCRHistory from '../../../modules/ocr/OCRHistory'
import { collection, query, where, onSnapshot } from 'firebase/firestore'
import { db } from '../../../firebase/config'
import { useAuthContext } from '../../../context/AuthContext'
import type { InstitutionDocument } from '../../../firebase/documents'
import { downloadFileWithFallback } from '../../../utils/download'

export default function OCRHistoryPage() {
  const { userProfile } = useAuthContext()
  const [historyItems, setHistoryItems] = useState<Array<{
    id: string
    queueItemId: string
    document: string
    user: string
    date: string
    accuracy: string
    status: 'Completed' | 'Needs Review'
    fileUrl?: string
  }>>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userProfile) return

    const deptId = (userProfile.department || 'general').toLowerCase().trim()
    
    const q = query(
      collection(db, 'documents'),
      where('departmentId', '==', deptId)
    )

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const documents = snapshot.docs.map(doc => doc.data() as InstitutionDocument)
      
      const history = documents
        .filter((doc) => doc.ocrProcessed)
        .map((doc) => {
          const uploadedAt = doc.uploadedAt?.toDate() || new Date()
          return {
            id: doc.id,
            queueItemId: doc.id,
            document: doc.metadata.title || doc.fileName,
            user: doc.uploadedBy,
            date: uploadedAt.toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' }),
            accuracy: doc.ocrConfidence ? `${doc.ocrConfidence.toFixed(1)}%` : 'N/A',
            status: (doc.tracking.status === 'approved' ? 'Completed' : 'Needs Review') as 'Completed' | 'Needs Review',
            fileUrl: doc.fileUrl,
          }
        })

      setHistoryItems(history)
      setLoading(false)
    }, (error) => {
      console.error('Error loading OCR history:', error)
      setLoading(false)
    })

    return () => unsubscribe()
  }, [userProfile])

  const handleDownload = async (id: string) => {
    const item = historyItems.find(item => item.id === id)
    if (item?.fileUrl) {
      try {
        await downloadFileWithFallback(item.fileUrl, item.document)
      } catch (error) {
        console.error('Download error:', error)
      }
    }
  }

  return (
    <AdminLayout>
      <OCRHistory
        historyItems={historyItems}
        onPreviewItem={() => undefined}
        onDeleteItem={(id) => setHistoryItems((prev) => prev.filter((item) => item.id !== id))}
        onDownloadItem={handleDownload}
        loading={loading}
      />
    </AdminLayout>
  )
}
