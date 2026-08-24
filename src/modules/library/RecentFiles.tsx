import { useEffect, useState } from 'react'
import type { FilterOption, LibraryFile } from '../../types/library'
import LibraryModule from './LibraryModule'
import { useAuthContext } from '../../context/AuthContext'
import { collection, query, where, onSnapshot, orderBy, limit } from 'firebase/firestore'
import { db } from '../../firebase/config'
import type { InstitutionDocument } from '../../firebase/documents'

export default function RecentFiles() {
  const { userProfile } = useAuthContext()
  const [recentFiles, setRecentFiles] = useState<LibraryFile[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userProfile) return

    const deptId = (userProfile.department || 'general').toLowerCase().trim()
    
    // Query recent documents from the department, sorted by updatedAt
    const q = query(
      collection(db, 'documents'),
      where('departmentId', '==', deptId),
      orderBy('updatedAt', 'desc'),
      limit(20)
    )

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const files: LibraryFile[] = snapshot.docs.map(doc => {
        const data = doc.data() as InstitutionDocument
        const now = Date.now()
        const updatedAt = data.updatedAt?.toMillis() || now
        const timeDiff = now - updatedAt
        const hoursAgo = Math.floor(timeDiff / (1000 * 60 * 60))
        const timeAgo = hoursAgo < 1 ? 'Just now' : hoursAgo < 24 ? `${hoursAgo}h ago` : `${Math.floor(hoursAgo / 24)}d ago`

        return {
          id: doc.id,
          name: data.metadata.title || data.fileName,
          owner: data.uploadedBy,
          department: data.metadata.department,
          type: data.fileType.toUpperCase() as any,
          tags: data.metadata.tags,
          previewLabel: `Updated ${timeAgo}`,
          description: data.metadata.description || '',
          size: formatFileSize(data.fileSize),
          folder: data.metadata.category || 'General',
          ocrStatus: data.ocrProcessed ? 'Ready' : 'Needs Review',
          ocrText: data.extractedText || '',
          lastOpened: timeAgo,
          lastModified: new Date(updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          openedCount: 0,
          versions: [`v${data.currentVersion}`],
          metadata: [
            { label: 'Owner', value: data.uploadedBy },
            { label: 'Department', value: data.metadata.department },
            { label: 'Last Modified', value: timeAgo }
          ],
        }
      })
      setRecentFiles(files)
      setLoading(false)
    }, (error) => {
      console.error('Error loading recent files:', error)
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
        title="Recent"
        subtitle="Track files that were recently opened, modified, or reviewed by your team."
        files={[]}
        filterGroups={filterGroups}
        stats={[{ label: 'Loading...', value: '—' }]}
        emptyTitle="Loading recent files"
        emptyDescription="Please wait while we load your recent documents."
      />
    )
  }

  return (
    <LibraryModule
      eyebrow="Library Workspace"
      title="Recent"
      subtitle="Track files that were recently opened, modified, or reviewed by your team."
      files={recentFiles}
      filterGroups={filterGroups}
      stats={[{ label: 'Recent Files', value: recentFiles.length.toString() }]}
      emptyTitle="No recent files"
      emptyDescription="As you browse the library, your recent activity will appear in a concise dashboard here."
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
