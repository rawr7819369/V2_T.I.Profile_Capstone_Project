import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import { collection, query, where, onSnapshot, orderBy, addDoc, serverTimestamp, getDocs } from 'firebase/firestore'
import { db } from '../firebase/config'
import { useAuthContext } from './AuthContext'

export interface AuditLog {
  id: string
  userId: string
  userName: string
  userRole: 'admin' | 'staff' | 'super-admin' | 'Department Admin'
  department: string
  action: string
  details: string
  timestamp: any
  category: 'document' | 'user' | 'system' | 'security'
  documentId?: string
  documentName?: string
  targetUserId?: string
  targetUserName?: string
}

interface AuditLogContextType {
  auditLogs: AuditLog[]
  loading: boolean
  logAction: (action: string, details: string, category: AuditLog['category'], additionalData?: Partial<AuditLog>) => Promise<void>
  getDepartmentLogs: (department: string) => AuditLog[]
  getActiveStaffCount: (department: string) => number
  getTotalStaffCount: (department: string) => Promise<number>
}

const AuditLogContext = createContext<AuditLogContextType | undefined>(undefined)

export function AuditLogProvider({ children }: { children: ReactNode }) {
  const authContext = useAuthContext()
  const userProfile = authContext?.userProfile || null
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!authContext || !userProfile) {
      setAuditLogs([])
      setLoading(false)
      return
    }

    const deptId = (userProfile.department || 'general').toLowerCase().trim()
    console.log('AuditLogContext: Loading logs for department:', deptId)
    setLoading(true)

    // Listen to audit logs for the admin's department
    let q = query(
      collection(db, 'audit_logs'),
      where('department', '==', deptId)
    )

    // Try to add orderBy, fall back if index is missing
    try {
      q = query(
        collection(db, 'audit_logs'),
        where('department', '==', deptId),
        orderBy('timestamp', 'desc')
      )
    } catch (error) {
      console.warn('Composite index missing for audit_logs, using client-side sort')
    }

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        console.log('AuditLogContext: Received snapshot with', snapshot.docs.length, 'logs')
        const logs = snapshot.docs.map(doc => {
          const data = doc.data()
          return {
            id: doc.id,
            userId: data.userId || '',
            userName: data.userName || '',
            userRole: data.userRole || 'staff',
            department: data.department || '',
            action: data.action || '',
            details: data.details || '',
            timestamp: data.timestamp,
            category: data.category || 'system',
            documentId: data.documentId,
            documentName: data.documentName,
            targetUserId: data.targetUserId,
            targetUserName: data.targetUserName,
          } as AuditLog
        })
        // Sort by timestamp desc if index is missing
        const sortedLogs = logs.sort((a, b) => {
          const aTime = a.timestamp?.toMillis ? a.timestamp.toMillis() : 0
          const bTime = b.timestamp?.toMillis ? b.timestamp.toMillis() : 0
          return bTime - aTime
        })
        console.log('AuditLogContext: Set', sortedLogs.length, 'logs')
        setAuditLogs(sortedLogs)
        setLoading(false)
      },
      (error) => {
        console.error('AuditLogContext: Error loading audit logs:', error)
        console.error('AuditLogContext: Error code:', error.code)
        console.error('AuditLogContext: Error message:', error.message)
        setLoading(false)
      }
    )

    return () => unsub()
  }, [authContext])

  const logAction = async (
    action: string,
    details: string,
    category: AuditLog['category'],
    additionalData?: Partial<AuditLog>
  ) => {
    if (!userProfile) {
      console.warn('Attempted to log action without user profile')
      return
    }

    const deptId = (userProfile.department || 'general').toLowerCase().trim()

    const logData: any = {
      userId: userProfile.uid,
      userName: userProfile.fullName || userProfile.email || 'Unknown',
      userRole: (userProfile.role as string) === 'super-admin' ? 'super-admin' : (userProfile.role as string) === 'Department Admin' || (userProfile.role as string) === 'admin' ? 'admin' : 'staff',
      department: deptId,
      action,
      details,
      category,
      timestamp: serverTimestamp(),
      ...additionalData,
    }

    try {
      await addDoc(collection(db, 'audit_logs'), logData)
    } catch (error) {
      console.error('Error logging action:', error)
    }
  }

  const getDepartmentLogs = (department: string) => {
    const deptId = department.toLowerCase().trim()
    return auditLogs.filter(log => log.department === deptId)
  }

  const getActiveStaffCount = (department: string) => {
    const deptId = department.toLowerCase().trim()
    // Count unique staff users in the department
    const staffUsers = new Set(
      auditLogs
        .filter(log => log.department === deptId && log.userRole === 'staff')
        .map(log => log.userId)
    )
    return staffUsers.size
  }

  const getTotalStaffCount = async (department: string) => {
    const deptId = department.toLowerCase().trim()
    console.log('Getting total staff count for department:', deptId)
    try {
      // Fetch all staff first to see what departments exist
      const snapshot = await getDocs(collection(db, 'staff'))
      console.log('Total staff in database:', snapshot.size)
      
      // Log all department values for debugging
      const allStaff = snapshot.docs.map(d => ({ uid: d.id, ...d.data() } as any))
      const departments = allStaff.map((s: any) => s.department)
      console.log('All departments in staff collection:', departments)
      
      // Filter by department on client side with case-insensitive comparison
      const matchingStaff = allStaff.filter((staff: any) => {
        const staffDept = (staff.department || '').toLowerCase().trim()
        return staffDept === deptId || staffDept.includes(deptId) || deptId.includes(staffDept)
      })
      
      console.log('Matching staff count:', matchingStaff.length)
      return matchingStaff.length
    } catch (error) {
      console.error('Error getting total staff count:', error)
      return 0
    }
  }

  return (
    <AuditLogContext.Provider value={{
      auditLogs,
      loading,
      logAction,
      getDepartmentLogs,
      getActiveStaffCount,
      getTotalStaffCount,
    }}>
      {children}
    </AuditLogContext.Provider>
  )
}

export function useAuditLog() {
  const context = useContext(AuditLogContext)
  if (context === undefined) {
    throw new Error('useAuditLog must be used within an AuditLogProvider')
  }
  return context
}
