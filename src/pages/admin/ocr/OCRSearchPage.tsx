import { useState, useEffect } from 'react'
import AdminLayout from '../../../layouts/AdminLayout'
import OCRSearch from '../../../modules/ocr/OCRSearch'
import { supabase } from '../../../supabase/config'
import { useAuthContext } from '../../../context/AuthContext'
import { getDisplayName } from '../../../utils/fileNames'

interface SearchDocument {
  id: string
  fileName: string
  uploadedAt: string | null
  ocrProcessed: boolean
  ocrConfidence: number
  extractedText: string
  title: string
  tags: string[]
  department: string
}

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
  const [allDocuments, setAllDocuments] = useState<SearchDocument[]>([])
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userProfile) {
      setAllDocuments([])
      setLoading(false)
      return
    }

    const deptId = (
      userProfile.department || 'general'
    )
      .toLowerCase()
      .trim()

    const loadDocuments = async () => {
      try {
        const { data, error } = await supabase
          .from('documents')
          .select(
            `
              id,
              file_name,
              uploaded_at,
              ocr_processed,
              ocr_confidence,
              extracted_text,
              metadata
            `
          )
          .eq('department_id', deptId)
          .order('uploaded_at', {
            ascending: false,
          })

        if (error) {
          throw error
        }

        const documents: SearchDocument[] = (
          data || []
        ).map(row => {
          const metadata =
            (row.metadata as Record<string, unknown> | null) ||
            {}

          const tags = Array.isArray(metadata.tags)
            ? metadata.tags.filter(
                (tag): tag is string =>
                  typeof tag === 'string'
              )
            : []

          const title =
            typeof metadata.title === 'string'
              ? metadata.title
              : ''

          const department =
            typeof metadata.department === 'string'
              ? metadata.department
              : deptId || 'General'

          const ocrConfidence =
            row.ocr_confidence !== null &&
            row.ocr_confidence !== undefined
              ? Number(row.ocr_confidence)
              : 0

          return {
            id: String(row.id),
            fileName: String(
              row.file_name || 'Untitled Document'
            ),
            uploadedAt: row.uploaded_at
              ? String(row.uploaded_at)
              : null,
            ocrProcessed: Boolean(
              row.ocr_processed
            ),
            ocrConfidence: Number.isFinite(
              ocrConfidence
            )
              ? ocrConfidence
              : 0,
            extractedText: String(
              row.extracted_text || ''
            ),
            title,
            tags,
            department,
          }
        })

        setAllDocuments(documents)
      } catch (error) {
        console.error(
          'Error loading documents for search:',
          error
        )
        setAllDocuments([])
      } finally {
        setLoading(false)
      }
    }

    void loadDocuments()

    const channel = supabase
      .channel(`ocr-search-${userProfile.uid}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'documents',
          filter: `department_id=eq.${deptId}`,
        },
        () => {
          void loadDocuments()
        }
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [userProfile])

  useEffect(() => {
    if (!searchQuery.trim()) {
      setResults([])
      return
    }

    const query = searchQuery
      .trim()
      .toLowerCase()

    const filtered = allDocuments
      .filter(document => document.ocrProcessed)
      .filter(document => {
        const title = document.title.toLowerCase()
        const fileName = getDisplayName({
          fileName: document.fileName,
        }).toLowerCase()

        const extractedText =
          document.extractedText.toLowerCase()

        const tags = document.tags
          .join(' ')
          .toLowerCase()

        const department =
          document.department.toLowerCase()

        return (
          title.includes(query) ||
          fileName.includes(query) ||
          extractedText.includes(query) ||
          tags.includes(query) ||
          department.includes(query)
        )
      })
      .map(document => {
        const uploadedAt = document.uploadedAt
          ? new Date(document.uploadedAt)
          : new Date()

        return {
          id: document.id,
          name: getDisplayName({
            fileName: document.fileName,
          }),
          department:
            document.department ||
            'General',
          accuracy: document.ocrConfidence,
          keywords: document.tags,
          previewText:
            document.extractedText.substring(
              0,
              200
            ) || 'No text extracted',
          date: uploadedAt.toLocaleDateString(
            'en-US',
            {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
            }
          ),
        }
      })

    setResults(filtered)
  }, [searchQuery, allDocuments])

  return (
    <AdminLayout>
      <OCRSearch
        query={searchQuery}
        onQueryChange={setSearchQuery}
        results={results}
        loading={loading}
      />
    </AdminLayout>
  )
}

