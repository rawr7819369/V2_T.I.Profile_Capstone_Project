import { motion } from 'framer-motion'
import { useState, useEffect } from 'react'
import { supabase } from '../../supabase/config'
import { useAuthContext } from '../../context/AuthContext'

const defaultPreferences = {
  emailNotifications: true,
  ocrCompletionAlerts: true,
  fileSharingNotifications: false,
  approvalNotifications: true,
  securityAlerts: true,
}

type NotificationPreferences = typeof defaultPreferences

const preferenceConfig: {
  key: keyof NotificationPreferences
  label: string
  description: string
}[] = [
  {
    key: 'emailNotifications',
    label: 'Email Notifications',
    description: 'Receive important product updates',
  },
  {
    key: 'ocrCompletionAlerts',
    label: 'OCR Completion Alerts',
    description: 'Notify when OCR jobs finish',
  },
  {
    key: 'fileSharingNotifications',
    label: 'File Sharing Notifications',
    description: 'Alert for shared documents',
  },
  {
    key: 'approvalNotifications',
    label: 'Approval Notifications',
    description: 'Stay updated on document approvals',
  },
  {
    key: 'securityAlerts',
    label: 'Security Alerts',
    description: 'High-priority protection notices',
  },
]

export default function NotificationPreferences() {
  const { userProfile } = useAuthContext()

  const [preferences, setPreferences] =
    useState<NotificationPreferences>(
      defaultPreferences
    )

  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userProfile?.uid) {
      setLoading(false)
      return
    }

    let cancelled = false

    const loadPreferences = async () => {
      try {
        const {
          data,
          error,
        } = await supabase.auth.getUser()

        if (error) {
          throw error
        }

        if (cancelled) return

        const storedPreferences =
          data.user?.user_metadata
            ?.notification_preferences

        if (
          storedPreferences &&
          typeof storedPreferences === 'object'
        ) {
          setPreferences({
            ...defaultPreferences,
            ...storedPreferences,
          })
        } else {
          setPreferences(
            defaultPreferences
          )
        }
      } catch (error) {
        if (cancelled) return

        console.error(
          'Error loading notification preferences:',
          error
        )

        setPreferences(
          defaultPreferences
        )
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadPreferences()

    return () => {
      cancelled = true
    }
  }, [userProfile?.uid])

  const handleToggle = async (
    key: keyof NotificationPreferences
  ) => {
    if (!userProfile?.uid) return

    const newValue = !preferences[key]

    const previousPreferences = preferences

    const nextPreferences: NotificationPreferences = {
      ...preferences,
      [key]: newValue,
    }

    setPreferences(nextPreferences)

    try {
      const {
        data,
        error: userError,
      } = await supabase.auth.getUser()

      if (userError) {
        throw userError
      }

      if (!data.user) {
        throw new Error(
          'No authenticated user found.'
        )
      }

      const {
        error: updateError,
      } = await supabase.auth.updateUser({
        data: {
          ...data.user.user_metadata,
          notification_preferences:
            nextPreferences,
        },
      })

      if (updateError) {
        throw updateError
      }
    } catch (error) {
      console.error(
        'Error updating notification preference:',
        error
      )

      setPreferences(
        previousPreferences
      )
    }
  }

  if (loading) {
    return (
      <motion.section
        initial={{
          opacity: 0,
          y: 18,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        className="rounded-[32px] border border-slate-200/80 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)] backdrop-blur-xl"
      >
        <div className="animate-pulse space-y-3">
          {[1, 2, 3, 4, 5].map(
            (item) => (
              <div
                key={item}
                className="h-16 rounded bg-slate-200"
              />
            )
          )}
        </div>
      </motion.section>
    )
  }

  return (
    <motion.section
      initial={{
        opacity: 0,
        y: 18,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      className="rounded-[32px] border border-slate-200/80 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)] backdrop-blur-xl"
    >
      <div>
        <h3 className="text-xl font-semibold text-slate-900">
          Notification Preferences
        </h3>

        <p className="mt-1 text-sm text-slate-500">
          Choose how and when you receive updates.
        </p>
      </div>

      <div className="mt-6 space-y-3">
        {preferenceConfig.map(
          (pref) => (
            <label
              key={pref.key}
              className="flex items-center justify-between rounded-[24px] border border-slate-200 bg-slate-50/70 px-4 py-3"
            >
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  {pref.label}
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  {pref.description}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  void handleToggle(
                    pref.key
                  )
                }
                aria-label={pref.label}
                aria-pressed={
                  preferences[pref.key]
                }
                className={`relative h-7 w-12 rounded-full transition ${
                  preferences[pref.key]
                    ? 'bg-yellow-400'
                    : 'bg-slate-300'
                }`}
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${
                    preferences[pref.key]
                      ? 'left-6'
                      : 'left-1'
                  }`}
                />
              </button>
            </label>
          )
        )}
      </div>
    </motion.section>
  )
}