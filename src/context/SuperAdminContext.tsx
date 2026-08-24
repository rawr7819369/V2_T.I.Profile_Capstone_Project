import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore'
import { initializeApp, deleteApp } from 'firebase/app'
import { createUserWithEmailAndPassword, getAuth, sendPasswordResetEmail } from 'firebase/auth'
import { db } from '../firebase/config'
import { getAllUsers } from '../firebase/firestore'

export interface User {
  id: string
  name: string
  email: string
  role: 'Department Admin' | 'Staff'
  department: string
  status: 'Active' | 'Inactive' | 'Deactivated'
  lastLogin: string
  employeeId?: string
  phone?: string
  position?: string
  createdAt?: string
  createdBy?: string
  updatedAt?: string
}

export interface DepartmentAssignment {
  id: string
  departmentName: string
  departmentCode: string
  assignedAdmin: string
  adminEmail: string
  officeLocation: string
  status: 'Active' | 'Inactive'
}

interface AuditLogEntry {
  id: string
  action: string
  actor: string
  target: string
  timestamp: string
  category: 'Account Creation' | 'Account Deactivation' | 'Credential Reset' | 'Department Assignment' | 'System Settings' | 'Document Submission' | 'Document Approval' | 'Document Rejection'
  documentId?: string
  documentName?: string
  submittedBy?: string
  approvedBy?: string
  submissionTime?: string
  approvalTime?: string
}

interface SystemSettings {
  fileTypeLimits: {
    allowedTypes: string
    maxSize: string
  }
  departments: string
  notifications: {
    emailAlerts: boolean
    systemAlerts: boolean
    auditNotifications: boolean
  }
  backupSettings: {
    autoBackup: boolean
    backupFrequency: string
    retentionDays: string
  }
}

interface SuperAdminContextType {
  users: User[]
  addUser: (user: Omit<User, 'id' | 'lastLogin' | 'createdAt' | 'createdBy' | 'updatedAt'>, password: string, creatorId?: string) => Promise<void>
  updateUser: (id: string, updates: Partial<User>) => Promise<void>
  deleteUser: (id: string) => Promise<void>
  resetCredentials: (id: string) => Promise<void>
  
  departmentAssignments: DepartmentAssignment[]
  addDepartmentAssignment: (assignment: Omit<DepartmentAssignment, 'id'>) => Promise<void>
  updateDepartmentAssignment: (id: string, updates: Partial<DepartmentAssignment>) => Promise<void>
  deleteDepartmentAssignment: (id: string) => Promise<void>
  
  auditLogs: AuditLogEntry[]
  addAuditLog: (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => Promise<void>
  logDocumentSubmission: (documentId: string, documentName: string, submittedBy: string, submittedByName: string) => Promise<void>
  logDocumentApproval: (documentId: string, documentName: string, submittedBy: string, approvedBy: string, approvedByName: string) => Promise<void>
  logDocumentRejection: (documentId: string, documentName: string, submittedBy: string, rejectedBy: string, rejectedByName: string) => Promise<void>
  
  systemSettings: SystemSettings
  updateSystemSettings: (settings: Partial<SystemSettings>) => Promise<void>
  
  refreshData: () => Promise<void>
  loading: boolean
}

const SuperAdminContext = createContext<SuperAdminContextType | undefined>(undefined)

const DEPARTMENT_ASSIGNMENTS_COLLECTION = 'department_assignments'
const AUDIT_LOGS_COLLECTION = 'audit_logs'
const SYSTEM_SETTINGS_COLLECTION = 'system_settings'
const SYSTEM_SETTINGS_DOC_ID = 'default'

// Convert Firestore user to our User interface
function convertFirestoreUser(firestoreUser: any): User {
  let status: 'Active' | 'Inactive' | 'Deactivated' = 'Active'
  if (firestoreUser.status === 'deactivated') {
    status = 'Deactivated'
  } else if (firestoreUser.status === 'inactive') {
    status = 'Inactive'
  } else {
    status = 'Active'
  }

  return {
    id: firestoreUser.uid,
    name: firestoreUser.fullName || '',
    email: firestoreUser.email || '',
    role: firestoreUser.role === 'admin' ? 'Department Admin' : 'Staff',
    department: firestoreUser.department || '',
    status,
    lastLogin: firestoreUser.lastLoginAt ? 
      (firestoreUser.lastLoginAt instanceof Timestamp ? firestoreUser.lastLoginAt.toDate().toISOString() : firestoreUser.lastLoginAt) 
      : new Date().toISOString(),
    employeeId: firestoreUser.employeeId || '',
    phone: firestoreUser.phone || '',
    position: firestoreUser.position || '',
    createdAt: firestoreUser.createdAt ? 
      (firestoreUser.createdAt instanceof Timestamp ? firestoreUser.createdAt.toDate().toISOString() : firestoreUser.createdAt) 
      : undefined,
    createdBy: firestoreUser.createdBy || '',
    updatedAt: firestoreUser.updatedAt ? 
      (firestoreUser.updatedAt instanceof Timestamp ? firestoreUser.updatedAt.toDate().toISOString() : firestoreUser.updatedAt) 
      : undefined
  }
}

// Convert our User to Firestore format
function convertToFirestoreUser(user: Partial<User>): any {
  const result: any = {}
  
  if (user.name !== undefined) result.fullName = user.name
  if (user.email !== undefined) result.email = user.email
  if (user.role !== undefined) result.role = user.role === 'Department Admin' ? 'admin' : 'staff'
  if (user.department !== undefined) result.department = user.department
  if (user.status !== undefined) {
    if (user.status === 'Deactivated') {
      result.status = 'deactivated'
    } else if (user.status === 'Inactive') {
      result.status = 'inactive'
    } else {
      result.status = 'active'
    }
  }
  if (user.lastLogin !== undefined) result.lastLoginAt = user.lastLogin ? Timestamp.fromDate(new Date(user.lastLogin)) : null
  if (user.employeeId !== undefined) result.employeeId = user.employeeId
  if (user.phone !== undefined) result.phone = user.phone
  if (user.position !== undefined) result.position = user.position
  if (user.createdAt !== undefined) result.createdAt = user.createdAt ? Timestamp.fromDate(new Date(user.createdAt)) : serverTimestamp()
  if (user.createdBy !== undefined) result.createdBy = user.createdBy
  
  return result
}

export function SuperAdminProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<User[]>([])
  const [departmentAssignments, setDepartmentAssignments] = useState<DepartmentAssignment[]>([])
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([])
  const [systemSettings, setSystemSettings] = useState<SystemSettings>({
    fileTypeLimits: {
      allowedTypes: 'PDF, DOC, DOCX, XLS, XLSX, JPG, PNG',
      maxSize: '50MB'
    },
    departments: 'Computer Engineering, Office of the Registrar, Research & Innovation Center, Student Affairs Office',
    notifications: {
      emailAlerts: true,
      systemAlerts: true,
      auditNotifications: true
    },
    backupSettings: {
      autoBackup: true,
      backupFrequency: 'daily',
      retentionDays: '30'
    }
  })
  const [loading, setLoading] = useState(true)

  // Real-time listener for users
  useEffect(() => {
    setLoading(true)
    const unsubscribe = onSnapshot(collection(db, 'admins'), (snapshot) => {
      const adminUsers = snapshot.docs.map(doc => convertFirestoreUser({ uid: doc.id, ...doc.data() }))
      
      // Also fetch staff users
      onSnapshot(collection(db, 'staff'), (staffSnapshot) => {
        const staffUsers = staffSnapshot.docs.map(doc => convertFirestoreUser({ uid: doc.id, ...doc.data() }))
        setUsers([...adminUsers, ...staffUsers])
        setLoading(false)
      })
    })

    return () => unsubscribe()
  }, [])

  // Real-time listener for department assignments
  useEffect(() => {
    const unsubscribe = onSnapshot(
      query(collection(db, DEPARTMENT_ASSIGNMENTS_COLLECTION), orderBy('createdAt', 'desc')),
      (snapshot) => {
        const assignments = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        } as DepartmentAssignment))
        setDepartmentAssignments(assignments)
      }
    )

    return () => unsubscribe()
  }, [])

  // Real-time listener for audit logs
  useEffect(() => {
    const unsubscribe = onSnapshot(
      query(collection(db, AUDIT_LOGS_COLLECTION), orderBy('timestamp', 'desc')),
      (snapshot) => {
        const logs = snapshot.docs.map(doc => {
          const data = doc.data()
          return {
            id: doc.id,
            action: data.action,
            actor: data.actor,
            target: data.target,
            timestamp: data.timestamp instanceof Timestamp ? data.timestamp.toDate().toISOString() : data.timestamp,
            category: data.category
          } as AuditLogEntry
        })
        setAuditLogs(logs)
      }
    )

    return () => unsubscribe()
  }, [])

  // Real-time listener for system settings
  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, SYSTEM_SETTINGS_COLLECTION, SYSTEM_SETTINGS_DOC_ID), (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data()
        setSystemSettings(data as SystemSettings)
      }
    })

    return () => unsubscribe()
  }, [])

  const addUser = async (user: Omit<User, 'id' | 'lastLogin' | 'createdAt' | 'createdBy' | 'updatedAt'>, password: string, creatorId?: string) => {
    try {
      // Check if user already exists in Firestore
      const collectionName = user.role === 'Department Admin' ? 'admins' : 'staff'
      const existingUserQuery = query(collection(db, collectionName), where('email', '==', user.email))
      const existingUserSnapshot = await getDocs(existingUserQuery)
      
      if (!existingUserSnapshot.empty) {
        throw new Error('A user with this email already exists in the system.')
      }
      
      // Create a secondary Firebase app instance to avoid affecting the current session
      const firebaseConfig = {
        apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
        authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
        projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
        storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
        messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
        appId: import.meta.env.VITE_FIREBASE_APP_ID,
      }
      
      const secondaryApp = initializeApp(firebaseConfig, `secondary-${Date.now()}`)
      const secondaryAuth = getAuth(secondaryApp)
      
      try {
        // Create user in Firebase Auth using secondary instance
        const userCredential = await createUserWithEmailAndPassword(secondaryAuth, user.email, password)
        const uid = userCredential.user.uid
        
        // Sign out from the secondary auth instance
        await secondaryAuth.signOut()
        
        // Create user document in Firestore
        const firestoreUser = convertToFirestoreUser({
          ...user,
          createdBy: creatorId || 'Super Admin',
          createdAt: new Date().toISOString()
        })
        
        await setDoc(doc(db, collectionName, uid), {
          ...firestoreUser,
          createdAt: serverTimestamp(),
          lastLoginAt: null
        })

        // Add audit log
        await addAuditLog({
          action: 'Account Creation',
          actor: 'Super Admin',
          target: `${user.name} (${user.role})`,
          category: 'Account Creation'
        })
      } finally {
        // Always delete the secondary app
        await deleteApp(secondaryApp)
      }
    } catch (error: any) {
      console.error('Error adding user:', error)
      
      // Handle specific Firebase Auth errors
      if (error.code === 'auth/email-already-in-use') {
        throw new Error('This email address is already registered. Please use a different email or check if the user already exists.')
      } else if (error.code === 'auth/invalid-email') {
        throw new Error('The email address is invalid. Please enter a valid email address.')
      } else if (error.code === 'auth/weak-password') {
        throw new Error('The password is too weak. Please use a stronger password.')
      }
      
      throw error
    }
  }

  const updateUser = async (id: string, updates: Partial<User>) => {
    try {
      // Find which collection the user is in
      const user = users.find(u => u.id === id)
      if (!user) throw new Error('User not found')

      const oldCollectionName = user.role === 'Department Admin' ? 'admins' : 'staff'
      const newRole = updates.role || user.role
      const newCollectionName = newRole === 'Department Admin' ? 'admins' : 'staff'
      const firestoreUpdates = convertToFirestoreUser(updates)
      
      // Check if status is being changed
      const statusChanged = updates.status && updates.status !== user.status
      
      // If role changed, move user to different collection
      if (oldCollectionName !== newCollectionName) {
        // Get current user data
        const oldDocRef = doc(db, oldCollectionName, id)
        const oldDoc = await getDoc(oldDocRef)
        if (!oldDoc.exists()) throw new Error('User document not found')
        
        const userData = oldDoc.data()
        
        // Create in new collection
        await setDoc(doc(db, newCollectionName, id), {
          ...userData,
          ...firestoreUpdates,
          updatedAt: serverTimestamp()
        })
        
        // Delete from old collection
        await deleteDoc(oldDocRef)
        
        // Add audit log for role change
        await addAuditLog({
          action: 'Role Change',
          actor: 'Super Admin',
          target: `${user.name}: ${user.role} → ${newRole}`,
          category: 'Account Creation'
        })
      } else {
        // Just update in same collection
        await updateDoc(doc(db, oldCollectionName, id), {
          ...firestoreUpdates,
          updatedAt: serverTimestamp()
        })
        
        // Add audit log for status change
        if (statusChanged) {
          const action = updates.status === 'Deactivated' ? 'Account Deactivated' : 'Account Activated'
          const category = updates.status === 'Deactivated' ? 'Account Deactivation' : 'Account Creation'
          await addAuditLog({
            action: action,
            actor: 'Super Admin',
            target: `${user.name}: ${user.status} → ${updates.status}`,
            category: category
          })
        }
      }
    } catch (error) {
      console.error('Error updating user:', error)
      throw error
    }
  }

  const deleteUser = async (id: string) => {
    try {
      const user = users.find(u => u.id === id)
      if (!user) throw new Error('User not found')

      const collectionName = user.role === 'Department Admin' ? 'admins' : 'staff'
      
      // Delete Firestore document
      await deleteDoc(doc(db, collectionName, id))

      // Attempt to delete Firebase Auth user
      // Note: This requires Firebase Admin SDK or Cloud Functions for proper implementation
      // For client-side, we can only delete the currently authenticated user
      // This is a placeholder for proper server-side deletion
      try {
        // In production, this should be handled by a Cloud Function
        // For now, we'll just log that Firebase Auth deletion needs server-side implementation
        console.log('Firebase Auth user deletion requires server-side implementation (Cloud Functions or Admin SDK)')
      } catch (authError) {
        console.warn('Firebase Auth deletion not available on client-side:', authError)
      }

      // Add audit log
      await addAuditLog({
        action: 'Account Deletion',
        actor: 'Super Admin',
        target: `${user.name} (${user.role})`,
        category: 'Account Deactivation'
      })
    } catch (error) {
      console.error('Error deleting user:', error)
      throw error
    }
  }

  const resetCredentials = async (id: string) => {
    try {
      const user = users.find(u => u.id === id)
      if (!user) throw new Error('User not found')

      // Send password reset email via Firebase Auth
      const auth = getAuth()
      await sendPasswordResetEmail(auth, user.email)

      // Add audit log
      await addAuditLog({
        action: 'Credential Reset',
        actor: 'Super Admin',
        target: `${user.name} (${user.role})`,
        category: 'Credential Reset'
      })
    } catch (error) {
      console.error('Error resetting credentials:', error)
      throw error
    }
  }

  const addDepartmentAssignment = async (assignment: Omit<DepartmentAssignment, 'id'>) => {
    try {
      const docRef = doc(collection(db, DEPARTMENT_ASSIGNMENTS_COLLECTION))
      await setDoc(docRef, {
        ...assignment,
        createdAt: serverTimestamp()
      })

      // Add audit log
      await addAuditLog({
        action: 'Department Assignment',
        actor: 'Super Admin',
        target: `${assignment.assignedAdmin} → ${assignment.departmentName}`,
        category: 'Department Assignment'
      })
    } catch (error) {
      console.error('Error adding department assignment:', error)
      throw error
    }
  }

  const updateDepartmentAssignment = async (id: string, updates: Partial<DepartmentAssignment>) => {
    try {
      await updateDoc(doc(db, DEPARTMENT_ASSIGNMENTS_COLLECTION, id), {
        ...updates,
        updatedAt: serverTimestamp()
      })
    } catch (error) {
      console.error('Error updating department assignment:', error)
      throw error
    }
  }

  const deleteDepartmentAssignment = async (id: string) => {
    try {
      await deleteDoc(doc(db, DEPARTMENT_ASSIGNMENTS_COLLECTION, id))
    } catch (error) {
      console.error('Error deleting department assignment:', error)
      throw error
    }
  }

  const addAuditLog = async (log: Omit<AuditLogEntry, 'id' | 'timestamp'>) => {
    try {
      const docRef = doc(collection(db, AUDIT_LOGS_COLLECTION))
      await setDoc(docRef, {
        ...log,
        timestamp: serverTimestamp()
      })
    } catch (error) {
      console.error('Error adding audit log:', error)
      throw error
    }
  }

  const logDocumentSubmission = async (documentId: string, documentName: string, submittedBy: string, submittedByName: string) => {
    try {
      await addAuditLog({
        action: 'Document Submitted',
        actor: submittedByName,
        target: documentName,
        category: 'Document Submission',
        documentId,
        documentName,
        submittedBy,
        submissionTime: new Date().toISOString()
      })
    } catch (error) {
      console.error('Error logging document submission:', error)
    }
  }

  const logDocumentApproval = async (documentId: string, documentName: string, submittedBy: string, approvedBy: string, approvedByName: string) => {
    try {
      await addAuditLog({
        action: 'Document Approved',
        actor: approvedByName,
        target: documentName,
        category: 'Document Approval',
        documentId,
        documentName,
        submittedBy,
        approvedBy,
        approvalTime: new Date().toISOString()
      })
    } catch (error) {
      console.error('Error logging document approval:', error)
    }
  }

  const logDocumentRejection = async (documentId: string, documentName: string, submittedBy: string, rejectedBy: string, rejectedByName: string) => {
    try {
      await addAuditLog({
        action: 'Document Rejected',
        actor: rejectedByName,
        target: documentName,
        category: 'Document Rejection',
        documentId,
        documentName,
        submittedBy,
        approvedBy: rejectedBy,
        approvalTime: new Date().toISOString()
      })
    } catch (error) {
      console.error('Error logging document rejection:', error)
    }
  }

  const updateSystemSettings = async (settings: Partial<SystemSettings>) => {
    try {
      await setDoc(doc(db, SYSTEM_SETTINGS_COLLECTION, SYSTEM_SETTINGS_DOC_ID), {
        ...systemSettings,
        ...settings,
        updatedAt: serverTimestamp()
      }, { merge: true })

      // Add audit log
      await addAuditLog({
        action: 'System Settings',
        actor: 'Super Admin',
        target: 'System configuration updated',
        category: 'System Settings'
      })
    } catch (error) {
      console.error('Error updating system settings:', error)
      throw error
    }
  }

  const refreshData = async () => {
    setLoading(true)
    try {
      // Force refresh by re-fetching all data
      const allUsers = await getAllUsers()
      setUsers(allUsers.map(convertFirestoreUser))
      setLoading(false)
    } catch (error) {
      console.error('Error refreshing data:', error)
      setLoading(false)
    }
  }

  return (
    <SuperAdminContext.Provider value={{
      users,
      addUser,
      updateUser,
      deleteUser,
      resetCredentials,
      departmentAssignments,
      addDepartmentAssignment,
      updateDepartmentAssignment,
      deleteDepartmentAssignment,
      auditLogs,
      addAuditLog,
      logDocumentSubmission,
      logDocumentApproval,
      logDocumentRejection,
      systemSettings,
      updateSystemSettings,
      refreshData,
      loading
    }}>
      {children}
    </SuperAdminContext.Provider>
  )
}

export function useSuperAdmin() {
  const context = useContext(SuperAdminContext)
  if (context === undefined) {
    throw new Error('useSuperAdmin must be used within a SuperAdminProvider')
  }
  return context
}
