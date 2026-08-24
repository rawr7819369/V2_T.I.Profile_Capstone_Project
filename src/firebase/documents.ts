import { 
  doc, 
  collection, 
  setDoc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  updateDoc, 
  deleteDoc, 
  serverTimestamp, 
  Timestamp,
  orderBy,
  arrayUnion,
  onSnapshot
} from 'firebase/firestore'
import { ref, deleteObject } from 'firebase/storage'
import { db, storage } from './config'
import { getUsersByRole } from './firestore'

export interface DocumentMetadata {
  title: string
  description?: string
  category: string
  tags: string[]
  department: string
  sourceOffice?: string
  documentType: string
  referenceNumber?: string
  dateIssued?: string
  author?: string
  recipient?: string
  priority?: 'low' | 'medium' | 'high' | 'urgent'
}

export interface DocumentVersion {
  versionId: string
  versionNumber: number
  uploadedAt: any
  uploadedBy: string
  fileUrl: string
  storagePath: string
  fileSize: number
  fileType: string
  changeDescription?: string
}

export interface DocumentTracking {
  status: 'draft' | 'pending_review' | 'ocr_pending' | 'approved' | 'rejected' | 'archived' | 'deleted'
  currentStage: string
  history: Array<{
    action: string
    performedBy: string
    performedAt: any
    details?: string
  }>
  assignedTo?: string[]
  reviewedBy?: string[]
  approvedBy?: string
  approvedAt?: any
  archivedAt?: any
  archivedBy?: string
  retentionExpiry?: any
  ocrApprovedBy?: string
  ocrApprovedAt?: any
}

export interface InstitutionDocument {
  id: string
  fileName: string
  fileType: string
  fileSize: number
  fileUrl: string
  storagePath: string
  extractedText: string
  ocrConfidence: number
  
  // Metadata
  metadata: DocumentMetadata
  
  // Tracking
  tracking: DocumentTracking
  
  // Versioning
  currentVersion: number
  versions: DocumentVersion[]
  
  // Access control
  uploadedBy: string
  uploadedByUid?: string
  uploadedAt: any
  updatedAt: any
  departmentId: string
  isPublic: boolean
  sharedWith: string[]
  
  // OCR processing status
  ocrProcessed: boolean
  ocrProcessedAt?: any

  // Supabase storage copies (separate paths for staff & admin)
  staffFileUrl?: string    // original upload under staff-documents/
  adminFileUrl?: string    // admin copy stored on approval under admin-documents/
}

const DOCUMENTS_COLLECTION = 'documents'

/**
 * Create a new document record
 */
export async function createDocument(
  data: Omit<InstitutionDocument, 'id' | 'uploadedAt' | 'updatedAt' | 'currentVersion' | 'versions' | 'tracking'>
): Promise<string> {
  const docRef = doc(collection(db, DOCUMENTS_COLLECTION))
  const docId = docRef.id
  
  const now = serverTimestamp()
  const timestampNow = Timestamp.now()

  // Normalize departmentId to lowercase for consistent matching
  const normalizedDeptId = data.departmentId.toLowerCase()
  
  // Auto-assign to department admins (case-insensitive department match)
  let assignedTo: string[] = []
  try {
    const admins = await getUsersByRole('admin')
    console.log(`Found ${admins.length} admin(s) total, looking for dept: "${normalizedDeptId}"`)
    const departmentAdmins = admins.filter((admin) => {
      const adminDept = (admin.department || '').toLowerCase().trim()
      const targetDept = normalizedDeptId.trim()
      console.log(`  Admin ${admin.uid} dept: "${adminDept}" === "${targetDept}": ${adminDept === targetDept}`)
      return adminDept === targetDept
    })
    assignedTo = departmentAdmins.map((admin) => admin.uid)
    console.log(`Assigned to ${assignedTo.length} admin(s):`, assignedTo)
  } catch (error) {
    console.error('Error fetching department admins:', error)
  }
  
  await setDoc(docRef, {
    ...data,
    // Always store departmentId as lowercase for consistent querying
    departmentId: normalizedDeptId,
    id: docId,
    uploadedAt: now,
    updatedAt: now,
    currentVersion: 1,
    // Store both name and UID for proper display and filtering
    uploadedBy: data.uploadedBy, // This is now the full name
    uploadedByUid: data.uploadedByUid || data.uploadedBy, // UID for filtering
    versions: [{
      versionId: docId,
      versionNumber: 1,
      uploadedAt: timestampNow,
      uploadedBy: data.uploadedBy,
      fileUrl: data.fileUrl,
      storagePath: data.storagePath,
      fileSize: data.fileSize,
      fileType: data.fileType,
      changeDescription: 'Initial version',
    }],
    tracking: {
      status: 'pending_review',
      currentStage: 'awaiting_admin_confirmation',
      assignedTo,
      history: [{
        action: 'submitted',
        performedBy: data.uploadedBy,
        performedAt: timestampNow,
        details: 'Document submitted for review',
      }],
    },
  })

  // Log document submission to audit
  try {
    const auditRef = doc(collection(db, 'audit_logs'))
    await setDoc(auditRef, {
      action: 'Document Submitted',
      actor: data.uploadedBy,
      target: data.metadata.title || data.fileName || 'Unknown Document',
      category: 'Document Submission',
      documentId: docId,
      documentName: data.metadata.title || data.fileName,
      submittedBy: data.uploadedBy,
      submittedByName: data.uploadedBy,
      submissionTime: serverTimestamp(),
      timestamp: serverTimestamp(),
    })
  } catch (error) {
    console.error('Error logging document submission to audit:', error)
  }

  return docId
}

/**
 * Get document by ID
 */
export async function getDocument(docId: string): Promise<InstitutionDocument | null> {
  const docRef = doc(db, DOCUMENTS_COLLECTION, docId)
  const snapshot = await getDoc(docRef)
  
  if (!snapshot.exists()) return null
  
  return snapshot.data() as InstitutionDocument
}

/**
 * Get all documents for a department (admin view - includes all documents in department)
 */
export async function getDepartmentDocuments(departmentId: string): Promise<InstitutionDocument[]> {
  // Always normalize to lowercase for consistent matching
  const normalizedDeptId = departmentId.toLowerCase().trim()
  try {
    const q = query(
      collection(db, DOCUMENTS_COLLECTION),
      where('departmentId', '==', normalizedDeptId),
      orderBy('uploadedAt', 'desc')
    )
    const snapshot = await getDocs(q)
    return snapshot.docs.map((doc) => doc.data() as InstitutionDocument)
  } catch (error: any) {
    // Fallback: fetch without orderBy if composite index is missing
    if (error.code === 'failed-precondition') {
      console.warn('Composite index missing, using client-side sort fallback')
      const q = query(
        collection(db, DOCUMENTS_COLLECTION),
        where('departmentId', '==', normalizedDeptId)
      )
      const snapshot = await getDocs(q)
      const docs = snapshot.docs.map((doc) => doc.data() as InstitutionDocument)
      return docs.sort((a, b) => {
        const aTime = a.uploadedAt?.toMillis ? a.uploadedAt.toMillis() : 0
        const bTime = b.uploadedAt?.toMillis ? b.uploadedAt.toMillis() : 0
        return bTime - aTime
      })
    }
    throw error
  }
}

/**
 * Get documents uploaded by a user (staff view - only their own documents)
 */
export async function getUserDocuments(userId: string, departmentId?: string): Promise<InstitutionDocument[]> {
  const safeSort = (docs: InstitutionDocument[]) =>
    docs.sort((a, b) => {
      const aTime = a.uploadedAt?.toMillis ? a.uploadedAt.toMillis() : 0
      const bTime = b.uploadedAt?.toMillis ? b.uploadedAt.toMillis() : 0
      return bTime - aTime
    })

  let docs: InstitutionDocument[] = []
  try {
    const q = query(
      collection(db, DOCUMENTS_COLLECTION),
      where('uploadedByUid', '==', userId),
      orderBy('uploadedAt', 'desc')
    )
    const snapshot = await getDocs(q)
    docs = snapshot.docs.map((d) => d.data() as InstitutionDocument)
  } catch (error: any) {
    if (error.code === 'failed-precondition') {
      console.warn('Composite index missing for getUserDocuments, using client-side sort')
      const q = query(collection(db, DOCUMENTS_COLLECTION), where('uploadedByUid', '==', userId))
      const snapshot = await getDocs(q)
      docs = safeSort(snapshot.docs.map((d) => d.data() as InstitutionDocument))
    } else {
      throw error
    }
  }

  // Filter by department if provided
  if (departmentId) {
    return docs.filter((doc) => doc.departmentId.toLowerCase() === departmentId.toLowerCase())
  }

  return docs
}

/**
 * Get documents assigned to a specific user (for admin confirmation workflow)
 */
export async function getAssignedDocuments(userId: string): Promise<InstitutionDocument[]> {
  const safeSort = (docs: InstitutionDocument[]) =>
    docs.sort((a, b) => {
      const aTime = a.uploadedAt?.toMillis ? a.uploadedAt.toMillis() : 0
      const bTime = b.uploadedAt?.toMillis ? b.uploadedAt.toMillis() : 0
      return bTime - aTime
    })

  try {
    const q = query(
      collection(db, DOCUMENTS_COLLECTION),
      where('tracking.assignedTo', 'array-contains', userId),
      orderBy('uploadedAt', 'desc')
    )
    const snapshot = await getDocs(q)
    return snapshot.docs.map((doc) => doc.data() as InstitutionDocument)
  } catch (error: any) {
    // Fallback: drop orderBy if composite index is missing
    if (error.code === 'failed-precondition' || error.message?.includes('index')) {
      console.warn('Index missing for getAssignedDocuments, using client-side sort fallback')
      try {
        const q = query(
          collection(db, DOCUMENTS_COLLECTION),
          where('tracking.assignedTo', 'array-contains', userId)
        )
        const snapshot = await getDocs(q)
        return safeSort(snapshot.docs.map((doc) => doc.data() as InstitutionDocument))
      } catch (innerError) {
        console.error('getAssignedDocuments fallback also failed:', innerError)
        return []
      }
    }
    console.error('getAssignedDocuments error:', error)
    return []
  }
}

/**
 * Get documents by status
 */
export async function getDocumentsByStatus(status: DocumentTracking['status']): Promise<InstitutionDocument[]> {
  const q = query(
    collection(db, DOCUMENTS_COLLECTION),
    where('tracking.status', '==', status),
    orderBy('uploadedAt', 'desc')
  )
  
  const snapshot = await getDocs(q)
  return snapshot.docs.map((doc) => doc.data() as InstitutionDocument)
}

/**
 * Get documents by category
 */
export async function getDocumentsByCategory(category: string): Promise<InstitutionDocument[]> {
  const q = query(
    collection(db, DOCUMENTS_COLLECTION),
    where('metadata.category', '==', category),
    orderBy('uploadedAt', 'desc')
  )
  
  const snapshot = await getDocs(q)
  return snapshot.docs.map((doc) => doc.data() as InstitutionDocument)
}

/**
 * Search documents by text content (full-text search on extracted text)
 */
export async function searchDocuments(searchQuery: string): Promise<InstitutionDocument[]> {
  const q = query(
    collection(db, DOCUMENTS_COLLECTION),
    orderBy('uploadedAt', 'desc')
  )
  
  const snapshot = await getDocs(q)
  const allDocs = snapshot.docs.map((doc) => doc.data() as InstitutionDocument)
  
  // Client-side search on extracted text and metadata
  const queryLower = searchQuery.toLowerCase()
  return allDocs.filter((doc) => 
    doc.extractedText.toLowerCase().includes(queryLower) ||
    doc.metadata.title.toLowerCase().includes(queryLower) ||
    doc.metadata.description?.toLowerCase().includes(queryLower) ||
    doc.metadata.tags.some((tag) => tag.toLowerCase().includes(queryLower)) ||
    doc.metadata.referenceNumber?.toLowerCase().includes(queryLower)
  )
}

/**
 * Update document metadata
 */
export async function updateDocumentMetadata(
  docId: string,
  metadata: Partial<DocumentMetadata>,
  userId: string,
  userName?: string
): Promise<void> {
  const docRef = doc(db, DOCUMENTS_COLLECTION, docId)
  
  await updateDoc(docRef, {
    metadata: metadata,
    updatedAt: serverTimestamp(),
    'tracking.history': arrayUnion({
      action: 'metadata_updated',
      performedBy: userName || userId,
      performedAt: Timestamp.now(),
      details: 'Document metadata updated',
    }),
  })
}

/**
 * Update document status
 */
export async function updateDocumentStatus(
  docId: string,
  status: DocumentTracking['status'],
  stage: string,
  userId: string,
  userName?: string,
  details?: string
): Promise<void> {
  const docRef = doc(db, DOCUMENTS_COLLECTION, docId)
  
  // Get document details for audit logging
  const docSnap = await getDoc(docRef)
  const docData = docSnap.exists() ? docSnap.data() as InstitutionDocument : null
  
  const updateData: any = {
    'tracking.status': status,
    'tracking.currentStage': stage,
    'tracking.history': arrayUnion({
      action: `status_changed_to_${status}`,
      performedBy: userName || userId, // Store userName if available, otherwise userId
      performedAt: Timestamp.now(),
      details: details || `Status changed to ${status}`,
    }),
    updatedAt: serverTimestamp(),
  }
  
  if (status === 'approved') {
    updateData['tracking.approvedBy'] = userId
    updateData['tracking.approvedAt'] = serverTimestamp()
  }
  
  if (status === 'archived') {
    updateData['tracking.archivedBy'] = userId
    updateData['tracking.archivedAt'] = serverTimestamp()
  }
  
  await updateDoc(docRef, updateData)
  
  // Log to audit collection for document approval/rejection
  if (docData && (status === 'approved' || status === 'rejected')) {
    try {
      const auditRef = doc(collection(db, 'audit_logs'))
      await setDoc(auditRef, {
        action: status === 'approved' ? 'Document Approved' : 'Document Rejected',
        actor: userName || userId,
        target: docData.metadata.title || docData.fileName || 'Unknown Document',
        category: status === 'approved' ? 'Document Approval' : 'Document Rejection',
        documentId: docId,
        documentName: docData.metadata.title || docData.fileName,
        submittedBy: docData.uploadedBy,
        approvedBy: userId,
        approvedByName: userName,
        approvalTime: serverTimestamp(),
        timestamp: serverTimestamp(),
      })
    } catch (error) {
      console.error('Error logging to audit:', error)
    }
  }
}

/**
 * Approve OCR classification (for admin verification)
 */
export async function approveOCRClassification(
  docId: string,
  userId: string,
  userName?: string
): Promise<void> {
  const docRef = doc(db, DOCUMENTS_COLLECTION, docId)
  
  await updateDoc(docRef, {
    'tracking.status': 'pending_review',
    'tracking.ocrApprovedBy': userId,
    'tracking.ocrApprovedAt': serverTimestamp(),
    'tracking.history': arrayUnion({
      action: 'ocr_classification_approved',
      performedBy: userName || userId,
      performedAt: Timestamp.now(),
      details: 'OCR classification approved by admin',
    }),
    updatedAt: serverTimestamp(),
  })
}

/**
 * Reject OCR classification (for admin verification)
 */
export async function rejectOCRClassification(
  docId: string,
  userId: string,
  userName?: string,
  reason?: string
): Promise<void> {
  const docRef = doc(db, DOCUMENTS_COLLECTION, docId)
  
  await updateDoc(docRef, {
    'tracking.status': 'draft',
    'tracking.history': arrayUnion({
      action: 'ocr_classification_rejected',
      performedBy: userName || userId,
      performedAt: Timestamp.now(),
      details: reason || 'OCR classification rejected by admin',
    }),
    updatedAt: serverTimestamp(),
  })
}

/**
 * Update document with verified OCR metadata
 */
export async function updateDocumentWithOCRMetadata(
  docId: string,
  metadata: any,
  userId: string,
  userName?: string
): Promise<void> {
  const docRef = doc(db, DOCUMENTS_COLLECTION, docId)
  
  await updateDoc(docRef, {
    metadata: metadata,
    'tracking.history': arrayUnion({
      action: 'ocr_metadata_updated',
      performedBy: userName || userId,
      performedAt: Timestamp.now(),
      details: 'Document metadata updated from OCR classification',
    }),
    updatedAt: serverTimestamp(),
  })
}

/**
 * Assign document to users
 */
export async function assignDocument(
  docId: string,
  userIds: string[],
  assignedBy: string,
  assignedByName?: string
): Promise<void> {
  const docRef = doc(db, DOCUMENTS_COLLECTION, docId)
  
  await updateDoc(docRef, {
    'tracking.assignedTo': arrayUnion(...userIds),
    'tracking.history': arrayUnion({
      action: 'document_assigned',
      performedBy: assignedByName || assignedBy,
      performedAt: Timestamp.now(),
      details: `Document assigned to ${userIds.length} user(s)`,
    }),
    updatedAt: serverTimestamp(),
  })
}

/**
 * Share document with users
 */
export async function shareDocument(
  docId: string,
  userIds: string[],
  sharedBy: string,
  sharedByName?: string
): Promise<void> {
  const docRef = doc(db, DOCUMENTS_COLLECTION, docId)
  
  await updateDoc(docRef, {
    sharedWith: arrayUnion(...userIds),
    'tracking.history': arrayUnion({
      action: 'document_shared',
      performedBy: sharedByName || sharedBy,
      performedAt: Timestamp.now(),
      details: `Document shared with ${userIds.length} user(s)`,
    }),
    updatedAt: serverTimestamp(),
  })
}

/**
 * Create new version of document
 */
export async function createDocumentVersion(
  docId: string,
  file: File,
  fileUrl: string,
  storagePath: string,
  uploadedBy: string,
  uploadedByName?: string,
  changeDescription?: string
): Promise<void> {
  const docRef = doc(db, DOCUMENTS_COLLECTION, docId)
  const snapshot = await getDoc(docRef)
  
  if (!snapshot.exists()) {
    throw new Error('Document not found')
  }
  
  const docData = snapshot.data() as InstitutionDocument
  const newVersionNumber = docData.currentVersion + 1
  
  const newVersion: DocumentVersion = {
    versionId: `${docId}_v${newVersionNumber}`,
    versionNumber: newVersionNumber,
    uploadedAt: Timestamp.now(),
    uploadedBy: uploadedByName || uploadedBy,
    fileUrl,
    storagePath,
    fileSize: file.size,
    fileType: file.type,
    changeDescription: changeDescription || `Version ${newVersionNumber}`,
  }
  
  await updateDoc(docRef, {
    currentVersion: newVersionNumber,
    versions: arrayUnion(newVersion),
    fileUrl,
    storagePath,
    fileSize: file.size,
    fileType: file.type,
    updatedAt: serverTimestamp(),
    'tracking.history': arrayUnion({
      action: 'version_created',
      performedBy: uploadedByName || uploadedBy,
      performedAt: Timestamp.now(),
      details: `Created version ${newVersionNumber}: ${changeDescription}`,
    }),
  })
}

/**
 * Archive document
 */
export async function archiveDocument(
  docId: string,
  retentionYears: number,
  archivedBy: string,
  archivedByName?: string
): Promise<void> {
  const docRef = doc(db, DOCUMENTS_COLLECTION, docId)
  
  const retentionExpiry = new Date()
  retentionExpiry.setFullYear(retentionExpiry.getFullYear() + retentionYears)
  
  await updateDoc(docRef, {
    'tracking.status': 'archived',
    'tracking.archivedBy': archivedByName || archivedBy,
    'tracking.archivedAt': serverTimestamp(),
    'tracking.retentionExpiry': retentionExpiry.getTime(),
    'tracking.history': arrayUnion({
      action: 'document_archived',
      performedBy: archivedByName || archivedBy,
      performedAt: Timestamp.now(),
      details: `Document archived with ${retentionYears} year retention`,
    }),
    updatedAt: serverTimestamp(),
  })
}

/**
 * Delete document (soft delete)
 */
export async function deleteDocument(
  docId: string,
  deletedBy: string,
  deletedByName?: string
): Promise<void> {
  const docRef = doc(db, DOCUMENTS_COLLECTION, docId)
  
  await updateDoc(docRef, {
    'tracking.status': 'deleted',
    'tracking.history': arrayUnion({
      action: 'document_deleted',
      performedBy: deletedByName || deletedBy,
      performedAt: Timestamp.now(),
      details: 'Document marked as deleted',
    }),
    updatedAt: serverTimestamp(),
  })
}

/**
 * Permanently delete document (hard delete)
 */
export async function permanentlyDeleteDocument(docId: string): Promise<void> {
  const docRef = doc(db, DOCUMENTS_COLLECTION, docId)
  const snapshot = await getDoc(docRef)
  
  if (snapshot.exists()) {
    const docData = snapshot.data() as InstitutionDocument
    
    // Delete from Storage
    if (docData.storagePath) {
      const storageRef = ref(storage, docData.storagePath)
      await deleteObject(storageRef)
    }
    
    // Delete all versions from Storage
    for (const version of docData.versions) {
      if (version.storagePath) {
        const storageRef = ref(storage, version.storagePath)
        await deleteObject(storageRef)
      }
    }
    
    // Delete from Firestore
    await deleteDoc(docRef)
  }
}

/**
 * Restore archived document
 */
export async function restoreDocument(
  docId: string,
  restoredBy: string,
  restoredByName?: string
): Promise<void> {
  const docRef = doc(db, DOCUMENTS_COLLECTION, docId)
  
  await updateDoc(docRef, {
    'tracking.status': 'approved',
    'tracking.archivedAt': null,
    'tracking.archivedBy': null,
    'tracking.retentionExpiry': null,
    'tracking.history': arrayUnion({
      action: 'document_restored',
      performedBy: restoredByName || restoredBy,
      performedAt: Timestamp.now(),
      details: 'Document restored from archive',
    }),
    updatedAt: serverTimestamp(),
  })
}

/**
 * Get document statistics
 */
export async function getDocumentStats(departmentId?: string) {
  // Normalize to lowercase for consistent matching
  const normalizedDeptId = departmentId ? departmentId.toLowerCase().trim() : undefined
  const baseQuery = normalizedDeptId
    ? query(collection(db, DOCUMENTS_COLLECTION), where('departmentId', '==', normalizedDeptId))
    : query(collection(db, DOCUMENTS_COLLECTION))
  
  const snapshot = await getDocs(baseQuery)
  const documents = snapshot.docs.map((doc) => doc.data() as InstitutionDocument)
  
  return {
    total: documents.length,
    byStatus: {
      draft: documents.filter((d) => d.tracking.status === 'draft').length,
      pending_review: documents.filter((d) => d.tracking.status === 'pending_review').length,
      approved: documents.filter((d) => d.tracking.status === 'approved').length,
      rejected: documents.filter((d) => d.tracking.status === 'rejected').length,
      archived: documents.filter((d) => d.tracking.status === 'archived').length,
    },
    byCategory: documents.reduce((acc, doc) => {
      acc[doc.metadata.category] = (acc[doc.metadata.category] || 0) + 1
      return acc
    }, {} as Record<string, number>),
    totalStorage: documents.reduce((acc, doc) => acc + doc.fileSize, 0),
  }
}

/**
 * Real-time listener for user documents
 * Returns an unsubscribe function to stop listening
 */
export function subscribeToUserDocuments(
  userId: string,
  onUpdate: (documents: InstitutionDocument[]) => void,
  departmentId?: string
): () => void {
  const safeSort = (docs: InstitutionDocument[]) =>
    docs.sort((a, b) => {
      const aTime = a.uploadedAt?.toMillis ? a.uploadedAt.toMillis() : 0
      const bTime = b.uploadedAt?.toMillis ? b.uploadedAt.toMillis() : 0
      return bTime - aTime
    })

  // Try with orderBy first, fall back to simple query if it fails
  let q = query(
    collection(db, DOCUMENTS_COLLECTION),
    where('uploadedByUid', '==', userId),
    orderBy('uploadedAt', 'desc')
  )

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      console.log('User documents snapshot received:', snapshot.docs.length, 'documents')
      const docs = snapshot.docs.map((d) => d.data() as InstitutionDocument)
      onUpdate(safeSort(docs))
    },
    (error) => {
      console.error('Error in user documents subscription with orderBy:', error)
      
      // Fallback to simple query without orderBy
      console.log('Trying fallback query without orderBy...')
      const fallbackQ = query(
        collection(db, DOCUMENTS_COLLECTION),
        where('uploadedByUid', '==', userId)
      )
      
      const fallbackUnsubscribe = onSnapshot(
        fallbackQ,
        (snapshot) => {
          console.log('Fallback snapshot received:', snapshot.docs.length, 'documents')
          const docs = snapshot.docs.map((d) => d.data() as InstitutionDocument)
          onUpdate(safeSort(docs))
        },
        (fallbackError) => {
          console.error('Fallback query also failed:', fallbackError)
          console.error('Fallback error code:', fallbackError.code)
          console.error('Fallback error message:', fallbackError.message)
          // Final fallback - return empty array
          onUpdate([])
        }
      )
      
      // Return the fallback unsubscribe function
      return fallbackUnsubscribe
    }
  )

  return unsubscribe
}

/**
 * Real-time listener for department documents
 * Returns an unsubscribe function to stop listening
 */
export function subscribeToDepartmentDocuments(
  departmentId: string,
  onUpdate: (documents: InstitutionDocument[]) => void
): () => void {
  const normalizedDeptId = departmentId.toLowerCase().trim()
  const safeSort = (docs: InstitutionDocument[]) =>
    docs.sort((a, b) => {
      const aTime = a.uploadedAt?.toMillis ? a.uploadedAt.toMillis() : 0
      const bTime = b.uploadedAt?.toMillis ? b.uploadedAt.toMillis() : 0
      return bTime - aTime
    })

  let q = query(
    collection(db, DOCUMENTS_COLLECTION),
    where('departmentId', '==', normalizedDeptId)
  )

  try {
    q = query(
      collection(db, DOCUMENTS_COLLECTION),
      where('departmentId', '==', normalizedDeptId),
      orderBy('uploadedAt', 'desc')
    )
  } catch (error) {
    console.warn('Composite index missing for subscribeToDepartmentDocuments, using client-side sort')
  }

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      const docs = snapshot.docs.map((doc) => doc.data() as InstitutionDocument)
      onUpdate(safeSort(docs))
    },
    (error) => {
      console.error('Error in department documents subscription:', error)
      onUpdate([])
    }
  )

  return unsubscribe
}

/**
 * Real-time listener for a single document
 * Returns an unsubscribe function to stop listening
 */
export function subscribeToDocument(
  docId: string,
  onUpdate: (document: InstitutionDocument | null) => void
): () => void {
  const docRef = doc(db, DOCUMENTS_COLLECTION, docId)

  const unsubscribe = onSnapshot(
    docRef,
    (snapshot) => {
      if (snapshot.exists()) {
        onUpdate(snapshot.data() as InstitutionDocument)
      } else {
        onUpdate(null)
      }
    },
    (error) => {
      console.error('Error in document subscription:', error)
      onUpdate(null)
    }
  )

  return unsubscribe
}
