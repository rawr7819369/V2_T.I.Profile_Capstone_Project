import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import { collection, query, where, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase/config'
import { useAuthContext } from './AuthContext'

interface Notification {
  id: string
  type: 'pending_document' | 'approved' | 'rejected' | 'system'
  title: string
  message: string
  documentId?: string
  documentTitle?: string
  timestamp: Date
  read: boolean
}

interface NotificationContextType {
  notifications: Notification[]
  unreadCount: number
  markAsRead: (id: string) => void
  markAllAsRead: () => void
  loading: boolean
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined)

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { userProfile } = useAuthContext()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userProfile) {
      setNotifications([])
      setLoading(false)
      return
    }

    const deptId = (userProfile.department || 'general').toLowerCase().trim()
    setLoading(true)

    // Listen for pending documents in the admin's department
    const q = query(
      collection(db, 'documents'),
      where('departmentId', '==', deptId),
      where('tracking.status', '==', 'pending_review')
    )

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs.map(doc => {
          const data = doc.data()
          const uploadedAt = data.uploadedAt?.toDate() || new Date()
          
          return {
            id: doc.id,
            type: 'pending_document' as const,
            title: 'New Document Submitted',
            message: `${data.uploadedBy || 'Staff'} submitted "${data.metadata?.title || data.fileName || 'Untitled'}" for review`,
            documentId: doc.id,
            documentTitle: data.metadata?.title || data.fileName || 'Untitled',
            timestamp: uploadedAt,
            read: false
          }
        })

        // Sort by timestamp (newest first)
        docs.sort((a, b) => b.timestamp.getTime () - a.timestamp.getTime())

        setNotifications(docs)
        setLoading(false)
      },
      (error) => {
        console.error('Error listening for notifications:', error)
        setLoading(false)
      }
    )

    return () => {
      unsub()
    }
  }, [userProfile])

  const markAsRead = (id: string) => {
    setNotifications(prev => 
      prev.map(notif => 
        notif.id === id ? { ...notif, read: true } : notif
      )
    )
  }

  const markAllAsRead = () => {
    setNotifications(prev => 
      prev.map(notif => ({ ...notif, read: true }))
    )
  }

  const unreadCount = notifications.filter(n => !n.read).length

  return (
    <NotificationContext.Provider value={{
      notifications,
      unreadCount,
      markAsRead,
      markAllAsRead,
      loading
    }}>
      {children}
    </NotificationContext.Provider>
  )
}

export function useNotifications() {
  const context = useContext(NotificationContext)
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationProvider')
  }
  return context
}
