import { useEffect, useState } from 'react'
import type { FilterOption, LibraryFile } from '../../types/library'
import LibraryModule from './LibraryModule'
import { useAuthContext } from '../../context/AuthContext'
import { collection, query, where, onSnapshot } from 'firebase/firestore'
import { db } from '../../firebase/config'
import type { InstitutionDocument } from '../../firebase/documents'

export default function StarredFiles() {
  const { userProfile } = useAuthContext()
  const [starredFiles, setStarredFiles] = useState<LibraryFile[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userProfile) return

    const deptId = (userProfile.department || 'general').toLowerCase().trim()
    
    // Query documents with starred status (assuming there's a starred field or tags contain 'starred')
    const q = query(
      collection(db, 'documents'),
      where('departmentId', '==', deptId),
      where('metadata.tags', 'array-contains', 'starred')
    )

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const files: LibraryFile[] = snapshot.docs.map(doc => {
        const data = doc.data() as InstitutionDocument
        const now = Date.now()
        const uploadedAt = data.uploadedAt?.toMillis() || now
        const starDate = new Date(uploadedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

        return {
          id: doc.id,
          name: data.metadata.title || data.fileName,
          owner: data.uploadedBy,
          department: data.metadata.department,
          type: data.fileType.toUpperCase() as any,
          tags: data.metadata.tags,
          previewLabel: 'Pinned for fast review',
          description: data.metadata.description || '',
          size: formatFileSize(data.fileSize),
          folder: data.metadata.category || 'General',
          ocrStatus: data.ocrProcessed ? 'Ready' : 'Needs Review',
          ocrText: data.extractedText || '',
          starDate: starDate,
          lastOpened: 'Recently',
          isStarred: true,
          versions: [`v${data.currentVersion}`],
          metadata: [
            { label: 'Starred', value: starDate },
            { label: 'Department', value: data.metadata.department },
            { label: 'Owner', value: data.uploadedBy }
          ],
        }
      })
      setStarredFiles(files)
      setLoading(false)
    }, (error) => {
      console.error('Error loading starred files:', error)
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
        title="Starred"
        subtitle="Keep your priority documents within easy reach with a quick-access collection."
        files={[]}
        filterGroups={filterGroups}
        stats={[{ label: 'Loading...', value: '—' }]}
        emptyTitle="Loading starred files"
        emptyDescription="Please wait while we load your starred documents."
      />
    )
  }

  return (
    <LibraryModule
      eyebrow="Library Workspace"
      title="Starred"
      subtitle="Keep your priority documents within easy reach with a quick-access collection."
      files={starredFiles}
      filterGroups={filterGroups}
      stats={[{ label: 'Starred Files', value: starredFiles.length.toString() }]}
      emptyTitle="No starred files"
      emptyDescription="Mark important documents with a star to create a curated workspace for your team."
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
