import AdminLayout from '../../../layouts/AdminLayout'
import OCRQueue from '../../../modules/ocr/OCRQueue'
import OCRViewer from '../../../modules/ocr/OCRViewer'
import { useMemo, useState, useEffect } from 'react'
import { collection, query, where, onSnapshot } from 'firebase/firestore'
import { db } from '../../../firebase/config'
import { useAuthContext } from '../../../context/AuthContext'
import { updateDocumentStatus } from '../../../firebase/documents'
import type { InstitutionDocument } from '../../../firebase/documents'

type QueueItemStatus = 'Processing' | 'Waiting' | 'Completed' | 'Failed' | 'Pending Review' | 'Approved' | 'Rejected'

interface QueueItem {
  id: string
  name: string
  date: string
  status: QueueItemStatus
  progress: number
  eta: string
  user: string
  previewText: string
  keywords: string[]
  accuracy: number
  department: string
}

export default function OCRQueuePage() {
  const { userProfile } = useAuthContext()
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null)
  const [items, setItems] = useState<QueueItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userProfile) return

    const deptId = (userProfile.department || 'general').toLowerCase().trim()
    
    const q = query(
      collection(db, 'documents'),
      where('departmentId', '==', deptId)
    )

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const queueItems: QueueItem[] = snapshot.docs.map(doc => {
        const data = doc.data() as InstitutionDocument
        const uploadedAt = data.uploadedAt?.toDate() || new Date()
        
        let status: QueueItemStatus = 'Waiting'
        if (!data.ocrProcessed) {
          status = 'Waiting'
        } else if (data.tracking.status === 'pending_review') {
          status = 'Pending Review'
        } else if (data.tracking.status === 'approved') {
          status = 'Approved'
        } else if (data.tracking.status === 'rejected') {
          status = 'Rejected'
        } else if (data.tracking.status === 'draft') {
          status = 'Completed'
        }

        return {
          id: doc.id,
          name: data.metadata.title || data.fileName,
          date: uploadedAt.toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' }),
          status,
          progress: data.ocrProcessed ? 100 : 0,
          eta: data.ocrProcessed ? 'Done' : 'Processing',
          user: data.uploadedBy,
          previewText: data.extractedText?.substring(0, 150) || 'No text extracted',
          fullText: data.extractedText || '',
          fileUrl: data.fileUrl,
          keywords: data.metadata.tags || [],
          accuracy: data.ocrConfidence || 0,
          department: data.metadata.department || 'General',
        }
      })

      setItems(queueItems)
      if (queueItems.length > 0 && !selectedItemId) {
        setSelectedItemId(queueItems[0].id)
      }
      setLoading(false)
    }, (error) => {
      console.error('Error loading OCR queue:', error)
      setLoading(false)
    })

    return () => unsubscribe()
  }, [userProfile, selectedItemId])

  const selectedDocument = useMemo(() => items.find((item) => item.id === selectedItemId) ?? items[0] ?? null, [selectedItemId, items])

  const handleApprove = async (id: string) => {
    if (!userProfile) return
    try {
      await updateDocumentStatus(id, 'approved', 'admin_review', userProfile.uid, userProfile.fullName, 'Document approved by admin')
    } catch (error) {
      console.error('Error approving document:', error)
    }
  }

  const handleReject = async (id: string) => {
    if (!userProfile) return
    try {
      await updateDocumentStatus(id, 'rejected', 'admin_review', userProfile.uid, userProfile.fullName, 'Document rejected by admin')
    } catch (error) {
      console.error('Error rejecting document:', error)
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
                <div key={i} className="h-16 bg-slate-200 rounded"></div>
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
