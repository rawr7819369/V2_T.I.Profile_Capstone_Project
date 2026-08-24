import { useState, useEffect } from 'react'
import AdminLayout from '../../../layouts/AdminLayout'
import OCRSearch from '../../../modules/ocr/OCRSearch'
import { collection, query as firestoreQuery, where, onSnapshot } from 'firebase/firestore'
import { db } from '../../../firebase/config'
import { useAuthContext } from '../../../context/AuthContext'
import type { InstitutionDocument } from '../../../firebase/documents'

interface SearchResult {
  id: string
  name: string
  department: string
  accuracy: number
  keywords: string[]
  previewText: string
  date: string
}

export default function OCRSearchPage() {
  const { userProfile } = useAuthContext()
  const [searchQuery, setSearchQuery] = useState('')
  const [allDocuments, setAllDocuments] = useState<InstitutionDocument[]>([])
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userProfile) return

    const deptId = (userProfile.department || 'general').toLowerCase().trim()
    
    const q = firestoreQuery(
      collection(db, 'documents'),
      where('departmentId', '==', deptId)
    )

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const documents = snapshot.docs.map(doc => doc.data() as InstitutionDocument)
      setAllDocuments(documents)
      setLoading(false)
    }, (error) => {
      console.error('Error loading documents for search:', error)
      setLoading(false)
    })

    return () => unsubscribe()
  }, [userProfile])

  useEffect(() => {
    if (!searchQuery.trim()) {
      setResults([])
      return
    }

    const query = searchQuery.toLowerCase()
    const filtered = allDocuments
      .filter((doc) => doc.ocrProcessed)
      .filter((doc) => {
        const title = (doc.metadata.title || doc.fileName).toLowerCase()
        const extractedText = (doc.extractedText || '').toLowerCase()
        const tags = (doc.metadata.tags || []).join(' ').toLowerCase()
        const department = (doc.metadata.department || '').toLowerCase()
        
        return (
          title.includes(query) ||
          extractedText.includes(query) ||
          tags.includes(query) ||
          department.includes(query)
        )
      })
      .map((doc) => {
        const uploadedAt = doc.uploadedAt?.toDate() || new Date()
        return {
          id: doc.id,
          name: doc.metadata.title || doc.fileName,
          department: doc.metadata.department || 'General',
          accuracy: doc.ocrConfidence || 0,
          keywords: doc.metadata.tags || [],
          previewText: doc.extractedText?.substring(0, 200) || 'No text extracted',
          date: uploadedAt.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
        }
      })

    setResults(filtered)
  }, [searchQuery, allDocuments])

  return (
    <AdminLayout>
      <OCRSearch query={searchQuery} onQueryChange={setSearchQuery} results={results} loading={loading} />
    </AdminLayout>
  )
}
