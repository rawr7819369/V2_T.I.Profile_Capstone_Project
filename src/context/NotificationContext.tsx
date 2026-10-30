
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'

import { supabase } from '../supabase/config'
import { useAuthContext } from './AuthContext'

export type NotificationType =
  | 'pending_document'
  | 'submitted'
  | 'document_submitted'
  | 'staff_login'
  | 'login'
  | 'resubmitted'
  | 'document_resubmitted'
  | 'approved'
  | 'verified'
  | 'rejected'
  | 'returned'
  | 'returned_for_correction'
  | 'system'
  | 'ocr_correction_pending'
  | 'ocr_correction_approved'
  | 'ocr_correction_rejected'

export interface Notification {
  id: string
  type: NotificationType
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
  markAsRead: (id: string) => Promise<void>
  markAllAsRead: () => Promise<void>
  loading: boolean
  refreshNotifications: () => Promise<void>
}

interface NotificationRow {
  id: string
  type: string
  title: string
  message: string
  document_id: string | null
  document_title: string | null
  read: boolean
  created_at: string
}

const NotificationContext =
  createContext<NotificationContextType | undefined>(
    undefined,
  )

const ALLOWED_NOTIFICATION_TYPES: NotificationType[] = [
  'pending_document',
  'submitted',
  'document_submitted',
  'staff_login',
  'login',
  'resubmitted',
  'document_resubmitted',
  'approved',
  'verified',
  'rejected',
  'returned',
  'returned_for_correction',
  'system',
  'ocr_correction_pending',
  'ocr_correction_approved',
  'ocr_correction_rejected',
]

function normalizeNotificationType(
  value: string,
): NotificationType {
  const normalized = value.trim().toLowerCase()

  if (
    ALLOWED_NOTIFICATION_TYPES.includes(
      normalized as NotificationType,
    )
  ) {
    return normalized as NotificationType
  }

  return 'system'
}

function mapNotification(
  row: NotificationRow,
): Notification {
  return {
    id: row.id,
    type: normalizeNotificationType(row.type),
    title: row.title,
    message: row.message,
    documentId: row.document_id ?? undefined,
    documentTitle: row.document_title ?? undefined,
    timestamp: new Date(row.created_at),
    read: row.read,
  }
}

export function NotificationProvider({
  children,
}: {
  children: ReactNode
}) {
  const { userProfile } = useAuthContext()

  const userId = userProfile?.uid

  const [notifications, setNotifications] =
    useState<Notification[]>([])

  const [loading, setLoading] = useState(true)

  const loadNotifications = useCallback(async () => {
    if (!userId) {
      setNotifications([])
      setLoading(false)
      return
    }

    try {
      const { data, error } = await supabase
        .from('notifications')
        .select(
          `
            id,
            type,
            title,
            message,
            document_id,
            document_title,
            read,
            created_at
          `,
        )
        .eq('user_id', userId)
        .order('created_at', {
          ascending: false,
        })

      if (error) {
        throw error
      }

      const mapped = (data ?? []).map(
        (row) => mapNotification(row as NotificationRow),
      )

      setNotifications(mapped)
    } catch (error) {
      console.error(
        '[NotificationContext] Failed to load notifications:',
        error,
      )
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    if (!userId) {
      setNotifications([])
      setLoading(false)
      return
    }

    let active = true

    setNotifications([])
    setLoading(true)

    void loadNotifications()

    const channel = supabase
      .channel(`notifications-${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          if (active) {
            void loadNotifications()
          }
        },
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.info(
            '[NotificationContext] Realtime connected',
          )
        }

        if (status === 'CHANNEL_ERROR') {
          console.error(
            '[NotificationContext] Realtime channel error',
          )
        }
      })

    return () => {
      active = false
      void supabase.removeChannel(channel)
    }
  }, [userId, loadNotifications])

  const markAsRead = async (id: string) => {
    if (!userId) {
      return
    }

    const previousNotifications = notifications

    setNotifications((previous) =>
      previous.map((notification) =>
        notification.id === id
          ? {
              ...notification,
              read: true,
            }
          : notification,
      ),
    )

    const { error } = await supabase
      .from('notifications')
      .update({
        read: true,
      })
      .eq('id', id)
      .eq('user_id', userId)

    if (error) {
      console.error(
        '[NotificationContext] Failed to mark notification as read:',
        error,
      )

      setNotifications(previousNotifications)
    }
  }

  const markAllAsRead = async () => {
    if (!userId) {
      return
    }

    const previousNotifications = notifications

    setNotifications((previous) =>
      previous.map((notification) => ({
        ...notification,
        read: true,
      })),
    )

    const { error } = await supabase
      .from('notifications')
      .update({
        read: true,
      })
      .eq('user_id', userId)
      .eq('read', false)

    if (error) {
      console.error(
        '[NotificationContext] Failed to mark all notifications as read:',
        error,
      )

      setNotifications(previousNotifications)
    }
  }

  const refreshNotifications = async () => {
    setLoading(true)
    await loadNotifications()
  }

  const unreadCount = notifications.filter(
    (notification) => !notification.read,
  ).length

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        loading,
        refreshNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  )
}

export function useNotifications() {
  const context = useContext(NotificationContext)

  if (context === undefined) {
    throw new Error(
      'useNotifications must be used within a NotificationProvider',
    )
  }

  return context
}
