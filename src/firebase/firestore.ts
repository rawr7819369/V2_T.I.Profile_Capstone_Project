import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp,
  type DocumentData,
} from 'firebase/firestore'
import {
  createUserWithEmailAndPassword,
  fetchSignInMethodsForEmail,
  getAuth,
} from 'firebase/auth'
import { db } from './config'
import type { FirestoreUser, CreateUserPayload } from '../types/auth'

const SUPER_ADMINS_COLLECTION = 'super-admins'
const ADMINS_COLLECTION = 'admins'
const STAFF_COLLECTION = 'staff'
const LEGACY_USERS_COLLECTION = 'users'

/** Get the appropriate collection name based on role */
function getCollectionForRole(role: FirestoreUser['role']): string {
  if (role === 'super-admin') return SUPER_ADMINS_COLLECTION
  return role === 'staff' ? STAFF_COLLECTION : ADMINS_COLLECTION
}

/** Check if an email already exists in Firebase Auth */
export async function checkEmailExists(email: string): Promise<boolean> {
  const auth = getAuth()
  const methods = await fetchSignInMethodsForEmail(auth, email)
  return methods.length > 0
}

/** Fetch a single user profile by UID (checks all collections + legacy) */
export async function getUser(uid: string): Promise<FirestoreUser | null> {
  // Try super-admins collection first
  const superAdminSnap = await getDoc(doc(db, SUPER_ADMINS_COLLECTION, uid))
  if (superAdminSnap.exists()) {
    return { uid: superAdminSnap.id, ...superAdminSnap.data() } as FirestoreUser
  }
  
  // Try admins collection
  const adminSnap = await getDoc(doc(db, ADMINS_COLLECTION, uid))
  if (adminSnap.exists()) {
    return { uid: adminSnap.id, ...adminSnap.data() } as FirestoreUser
  }
  
  // Try staff collection
  const staffSnap = await getDoc(doc(db, STAFF_COLLECTION, uid))
  if (staffSnap.exists()) {
    return { uid: staffSnap.id, ...staffSnap.data() } as FirestoreUser
  }
  
  // Fallback to legacy users collection for existing users
  const legacySnap = await getDoc(doc(db, LEGACY_USERS_COLLECTION, uid))
  if (legacySnap.exists()) {
    return { uid: legacySnap.id, ...legacySnap.data() } as FirestoreUser
  }
  
  return null
}

/** Fetch all users (super-admin only) - from all collections */
export async function getAllUsers(): Promise<FirestoreUser[]> {
  const results: FirestoreUser[] = []
  
  // Fetch from super-admins collection
  const superAdminSnap = await getDocs(collection(db, SUPER_ADMINS_COLLECTION))
  results.push(...superAdminSnap.docs.map((d) => ({ uid: d.id, ...d.data() } as FirestoreUser)))
  
  // Fetch from admins collection
  const adminSnap = await getDocs(collection(db, ADMINS_COLLECTION))
  results.push(...adminSnap.docs.map((d) => ({ uid: d.id, ...d.data() } as FirestoreUser)))
  
  // Fetch from staff collection
  const staffSnap = await getDocs(collection(db, STAFF_COLLECTION))
  results.push(...staffSnap.docs.map((d) => ({ uid: d.id, ...d.data() } as FirestoreUser)))
  
  return results
}

/** Fetch users filtered by role */
export async function getUsersByRole(role: FirestoreUser['role']): Promise<FirestoreUser[]> {
  const collectionName = getCollectionForRole(role)
  const q = query(collection(db, collectionName), where('role', '==', role))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ uid: d.id, ...d.data() } as FirestoreUser))
}

/** Fetch users with role in a list (e.g. admin + staff + super-admin) */
export async function getUsersByRoles(roles: FirestoreUser['role'][]): Promise<FirestoreUser[]> {
  const results: FirestoreUser[] = []
  for (const role of roles) {
    const users = await getUsersByRole(role)
    results.push(...users)
  }
  return results
}

/** Create a new user in Firebase Auth + Firestore */
export async function createUser(payload: CreateUserPayload, creatorUid: string): Promise<FirestoreUser> {
  // Check if email already exists in Firebase Auth
  const emailExists = await checkEmailExists(payload.email)
  if (emailExists) {
    throw new Error('auth/email-already-in-use')
  }

  // We need a secondary auth instance so we don't lose the current session
  const secondaryApp = (await import('firebase/app')).initializeApp(
    {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
    },
    `secondary-${Date.now()}`
  )
  const secondaryAuth = getAuth(secondaryApp)

  const credential = await createUserWithEmailAndPassword(
    secondaryAuth,
    payload.email,
    payload.password
  )
  const newUid = credential.user.uid
  await secondaryAuth.signOut()

  const userData: Omit<FirestoreUser, 'uid'> = {
    email: payload.email,
    role: payload.role,
    fullName: payload.fullName,
    position: payload.position ?? '',
    department: payload.department ?? '',
    employeeId: payload.employeeId ?? '',
    phone: payload.phone ?? '',
    status: 'active',
    createdBy: creatorUid,
    createdAt: serverTimestamp() as DocumentData,
    updatedAt: serverTimestamp() as DocumentData,
  }

  // Write user data to the appropriate collection based on role
  const collectionName = getCollectionForRole(payload.role)
  await setDoc(doc(db, collectionName, newUid), userData)

  return { uid: newUid, ...userData } as FirestoreUser
}

/** Update an existing user profile in Firestore */
export async function updateUser(uid: string, data: Partial<FirestoreUser>): Promise<void> {
  // First, get the user to determine which collection they're in
  const user = await getUser(uid)
  if (!user) {
    throw new Error('User not found')
  }
  
  // If role is being changed, we need to move the document to the new collection
  if (data.role && data.role !== user.role) {
    const oldCollectionName = getCollectionForRole(user.role)
    const newCollectionName = getCollectionForRole(data.role)
    
    // Get the current document data
    const oldDocRef = doc(db, oldCollectionName, uid)
    const oldDocSnap = await getDoc(oldDocRef)
    if (!oldDocSnap.exists()) {
      throw new Error('User document not found')
    }
    
    const oldData = oldDocSnap.data()
    
    // Write to new collection with updated data
    const newDocRef = doc(db, newCollectionName, uid)
    await setDoc(newDocRef, {
      ...oldData,
      ...data,
      updatedAt: serverTimestamp(),
    })
    
    // Delete from old collection
    await deleteDoc(oldDocRef)
  } else {
    // Update in the same collection
    const collectionName = getCollectionForRole(user.role)
    await updateDoc(doc(db, collectionName, uid), {
      ...data,
      updatedAt: serverTimestamp(),
    })
  }
}

/** Write a user profile (used for seeding) */
export async function setUser(uid: string, data: Omit<FirestoreUser, 'uid'>): Promise<void> {
  const collectionName = getCollectionForRole(data.role)
  await setDoc(doc(db, collectionName, uid), data)
}
