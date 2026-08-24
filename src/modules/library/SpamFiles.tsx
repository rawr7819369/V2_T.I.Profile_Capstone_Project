import { useEffect, useState } from 'react'
import type { FilterOption, LibraryFile } from '../../types/library'
import LibraryModule from './LibraryModule'
import { useAuthContext } from '../../context/AuthContext'
import { collection, query, where, onSnapshot } from 'firebase/firestore'
import { db } from '../../firebase/config'
import type { InstitutionDocument } from '../../firebase/documents'

export default function SpamFiles() {
  const { userProfile } = useAuthContext()
  const [spamFiles, setSpamFiles] = useState<LibraryFile[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userProfile) return

    const deptId = (userProfile.department || 'general').toLowerCase().trim()
    
    // Query documents with spam status or flagged tags
    const q = query(
      collection(db, 'documents'),
      where('departmentId', '==', deptId),
      where('metadata.tags', 'array-contains', 'spam')
    )

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const files: LibraryFile[] = snapshot.docs.map(doc => {
        const data = doc.data() as InstitutionDocument
        const now = Date.now()
        const uploadedAt = data.uploadedAt?.toMillis() || now
        const flaggedDate = new Date(uploadedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

        return {
          id: doc.id,
          name: data.metadata.title || data.fileName,
          owner: data.uploadedBy,
          department: data.metadata.department,
          type: data.fileType.toUpperCase() as any,
          tags: data.metadata.tags,
          previewLabel: 'Flagged for review',
          description: data.metadata.description || '',
          size: formatFileSize(data.fileSize),
          folder: 'Quarantine',
          ocrStatus: data.ocrProcessed ? 'Ready' : 'Needs Review',
          ocrText: data.extractedText || '',
          flaggedDate: flaggedDate,
          riskLevel: 'Medium',
          status: 'Flagged',
          source: data.uploadedBy,
          versions: [`v${data.currentVersion}`],
          metadata: [
            { label: 'Risk', value: 'Medium' },
            { label: 'Reason', value: 'Flagged content' },
            { label: 'Flagged', value: flaggedDate }
          ],
        }
      })
      setSpamFiles(files)
      setLoading(false)
    }, (error) => {
      console.error('Error loading spam files:', error)
      setLoading(false)
    })

    return () => unsubscribe()
  }, [userProfile])

  const filterGroups: FilterOption[] = [
    { key: 'fileType', title: 'File Type', values: ['PDF', 'ZIP', 'DOCX', 'PNG'] },
  ]

  if (loading) {
    return (
      <LibraryModule
        eyebrow="Security Review"
        title="Spam"
        subtitle="Inspect flagged uploads, suspicious archives, and duplicate notices before they affect the document library."
        files={[]}
        filterGroups={filterGroups}
        stats={[{ label: 'Loading...', value: '—' }]}
        emptyTitle="Loading flagged files"
        emptyDescription="Please wait while we load flagged documents."
      />
    )
  }

  return (
    <LibraryModule
      eyebrow="Security Review"
      title="Spam"
      subtitle="Inspect flagged uploads, suspicious archives, and duplicate notices before they affect the document library."
      files={spamFiles}
      filterGroups={filterGroups}
      stats={[{ label: 'Flagged Files', value: spamFiles.length.toString() }]}
      emptyTitle="No flagged files"
      emptyDescription="When suspicious uploads are detected, they will appear here with risk context and review actions."
    />
  )
}

function formatFileSize(bytes: number): string {
  if (!bytes) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return (bytes / Math.pow(k, i)).toFixed(1) + ' ' + sizes[i]
}
