import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage'
import { storage } from './config'
import {
  collection,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  query,
  where,
  getDocs,
  orderBy,
} from 'firebase/firestore'
import { db } from './config'

export interface OCRDocument {
  id: string
  fileName: string
  fileType: string
  fileSize: number
  fileUrl: string
  storagePath: string
  extractedText: string
  confidence: number
  status: 'processing' | 'completed' | 'failed'
  uploadedBy: string
  uploadedAt: any
  processedAt?: any
  metadata?: {
    title?: string
    sender?: string
    sourceOffice?: string
    documentType?: string
    dateIssued?: string
    referenceNumber?: string
    keywords?: string
  }
}

const OCR_COLLECTION = 'ocr_documents'

/**
 * Upload a file to Firebase Storage
 */
export async function uploadFile(
  file: File,
  path: string
): Promise<string> {
  const storageRef = ref(storage, path)
  const snapshot = await uploadBytes(storageRef, file)
  const downloadUrl = await getDownloadURL(snapshot.ref)
  return downloadUrl
}

/**
 * Create a new OCR document record in Firestore
 */
export async function createOCRDocument(
  data: Omit<OCRDocument, 'id' | 'uploadedAt' | 'status'>
): Promise<string> {
  const docRef = doc(collection(db, OCR_COLLECTION))
  const docId = docRef.id
  
  await setDoc(docRef, {
    ...data,
    id: docId,
    uploadedAt: serverTimestamp(),
    status: 'processing',
  })
  
  return docId
}

/**
 * Update OCR document with processing results
 */
export async function updateOCRDocument(
  docId: string,
  updates: Partial<OCRDocument>
): Promise<void> {
  const docRef = doc(db, OCR_COLLECTION, docId)
  await updateDoc(docRef, {
    ...updates,
    processedAt: serverTimestamp(),
  })
}

/**
 * Get OCR document by ID
 */
export async function getOCRDocument(docId: string): Promise<OCRDocument | null> {
  const docRef = doc(db, OCR_COLLECTION, docId)
  const snapshot = await getDoc(docRef)
  
  if (!snapshot.exists()) return null
  
  return snapshot.data() as OCRDocument
}

/**
 * Get all OCR documents for a user
 */
export async function getUserOCRDocuments(userId: string): Promise<OCRDocument[]> {
  const q = query(
    collection(db, OCR_COLLECTION),
    where('uploadedBy', '==', userId),
    orderBy('uploadedAt', 'desc')
  )
  
  const snapshot = await getDocs(q)
  return snapshot.docs.map((doc) => doc.data() as OCRDocument)
}

/**
 * Get all OCR documents (admin only)
 */
export async function getAllOCRDocuments(): Promise<OCRDocument[]> {
  const q = query(
    collection(db, OCR_COLLECTION),
    orderBy('uploadedAt', 'desc')
  )
  
  const snapshot = await getDocs(q)
  return snapshot.docs.map((doc) => doc.data() as OCRDocument)
}

/**
 * Delete OCR document from Firestore and Storage
 */
export async function deleteOCRDocument(docId: string): Promise<void> {
  const docRef = doc(db, OCR_COLLECTION, docId)
  const snapshot = await getDoc(docRef)
  
  if (snapshot.exists()) {
    const docData = snapshot.data() as OCRDocument
    
    // Delete from Storage
    if (docData.storagePath) {
      const storageRef = ref(storage, docData.storagePath)
      await deleteObject(storageRef)
    }
    
    // Delete from Firestore
    await deleteDoc(docRef)
  }
}

/**
 * Upload OCR file and create document record
 */
export async function uploadOCRDocument(
  file: File,
  userId: string
): Promise<{ docId: string; fileUrl: string }> {
  // Generate unique path
  const timestamp = Date.now()
  const fileName = `${timestamp}_${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`
  const storagePath = `ocr_documents/${userId}/${fileName}`
  
  // Upload file to Storage
  const fileUrl = await uploadFile(file, storagePath)
  
  // Create document record
  const docId = await createOCRDocument({
    fileName: file.name,
    fileType: file.type,
    fileSize: file.size,
    fileUrl,
    storagePath,
    extractedText: '',
    confidence: 0,
    uploadedBy: userId,
  })
  
  return { docId, fileUrl }
}
