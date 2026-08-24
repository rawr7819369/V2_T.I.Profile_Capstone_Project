import { useEffect, useState } from 'react'
import type { FilterOption, LibraryFile } from '../../types/library'
import LibraryModule from './LibraryModule'
import { useAuthContext } from '../../context/AuthContext'
import { collection, query, where, onSnapshot } from 'firebase/firestore'
import { db } from '../../firebase/config'
import type { InstitutionDocument } from '../../firebase/documents'

export default function SharedFiles() {
  const { userProfile } = useAuthContext()
  const [sharedFiles, setSharedFiles] = useState<LibraryFile[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userProfile) return

    // Query documents shared with the current user
    const q = query(
      collection(db, 'documents'),
      where('sharedWith', 'array-contains', userProfile.uid)
    )

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const files: LibraryFile[] = snapshot.docs.map(doc => {
        const data = doc.data() as InstitutionDocument
        return {
          id: doc.id,
          name: data.metadata.title || data.fileName,
          owner: data.uploadedBy,
          department: data.metadata.department,
          type: data.fileType.toUpperCase() as any,
          tags: data.metadata.tags,
          previewLabel: `Shared by ${data.uploadedBy}`,
          description: data.metadata.description || '',
          size: formatFileSize(data.fileSize),
          folder: 'Shared Documents',
          permission: 'View',
          ocrStatus: data.ocrProcessed ? 'Ready' : 'Needs Review',
          ocrText: data.extractedText || '',
          sharedDate: new Date(data.uploadedAt?.toMillis() || Date.now()).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          lastModified: new Date(data.updatedAt?.toMillis() || Date.now()).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          isShared: true,
          versions: [`v${data.currentVersion}`],
          activity: [],
          metadata: [
            { label: 'Owner', value: data.uploadedBy },
            { label: 'Department', value: data.metadata.department },
            { label: 'Status', value: data.tracking.status }
          ],
        }
      })
      setSharedFiles(files)
      setLoading(false)
    }, (error) => {
      console.error('Error loading shared files:', error)
      setLoading(false)
    })

    return () => unsubscribe()
  }, [userProfile])

  const filterGroups: FilterOption[] = [
    { key: 'fileType', title: 'File Type', values: ['PDF', 'DOCX', 'PPTX', 'XLSX'] },
  ]

  if (loading) {
    return (
      <LibraryModule
        eyebrow="Library Workspace"
        title="Shared with Me"
        subtitle="Review documents intentionally shared by departmental teams and external stakeholders."
        files={[]}
        filterGroups={filterGroups}
        stats={[{ label: 'Loading...', value: '—' }]}
        emptyTitle="Loading shared files"
        emptyDescription="Please wait while we load your shared documents."
      />
    )
  }

  return (
    <LibraryModule
      eyebrow="Library Workspace"
      title="Shared with Me"
      subtitle="Review documents intentionally shared by departmental teams and external stakeholders."
      files={sharedFiles}
      filterGroups={filterGroups}
      stats={[{ label: 'Shared Files', value: sharedFiles.length.toString() }]}
      emptyTitle="No shared files"
      emptyDescription="When colleagues share documents with you, they will appear here with full context and metadata."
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
