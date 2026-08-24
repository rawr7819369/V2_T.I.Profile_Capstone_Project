/**
 * useAdminDocuments – shared real-time Firestore hook for admin pages
 * Provides live document data for the admin's department via onSnapshot.
 */
import { useState, useEffect, useRef } from 'react'
import { collection, query, where, onSnapshot, type Unsubscribe } from 'firebase/firestore'
import { db } from '../firebase/config'
import { useAuthContext } from '../context/AuthContext'
import type { InstitutionDocument } from '../firebase/documents'

export interface AdminDocStats {
  total: number
  pending: number
  approved: number
  rejected: number
  archived: number
  draft: number
  ocrProcessed: number
  totalSizeBytes: number
}

function computeStats(docs: InstitutionDocument[]): AdminDocStats {
  return {
    total:        docs.length,
    pending:      docs.filter(d => d.tracking.status === 'pending_review').length,
    approved:     docs.filter(d => d.tracking.status === 'approved').length,
    rejected:     docs.filter(d => d.tracking.status === 'rejected').length,
    archived:     docs.filter(d => d.tracking.status === 'archived').length,
    draft:        docs.filter(d => d.tracking.status === 'draft').length,
    ocrProcessed: docs.filter(d => d.ocrProcessed).length,
    totalSizeBytes: docs.reduce((sum, d) => sum + (d.fileSize || 0), 0),
  }
}

export function useAdminDocuments() {
  const { userProfile } = useAuthContext()
  const [docs, setDocs]         = useState<InstitutionDocument[]>([])
  const [stats, setStats]       = useState<AdminDocStats>(computeStats([]))
  const [loading, setLoading]   = useState(true)
  const [connected, setConnected] = useState(false)
  const [error, setError]       = useState<string | null>(null)
  const unsub = useRef<Unsubscribe | null>(null)

  useEffect(() => {
    if (!userProfile) return
    const deptId = (userProfile.department || 'general').toLowerCase().trim()

    setLoading(true)
    setError(null)

    const q = query(
      collection(db, 'documents'),
      where('departmentId', '==', deptId)
    )

    unsub.current = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as InstitutionDocument))
        // client-side sort newest first
        list.sort((a, b) => {
          const ta = a.uploadedAt?.toMillis?.() ?? 0
          const tb = b.uploadedAt?.toMillis?.() ?? 0
          return tb - ta
        })
        setDocs(list)
        setStats(computeStats(list))
        setLoading(false)
        setConnected(true)
        setError(null)
      },
      (err) => {
        console.error('useAdminDocuments snapshot error:', err)
        setLoading(false)
        setConnected(false)
        setError(err.message)
      }
    )

    return () => { unsub.current?.() }
  }, [userProfile])

  return { docs, stats, loading, connected, error }
}
