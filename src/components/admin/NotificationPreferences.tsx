import { motion } from 'framer-motion'
import { useState, useEffect } from 'react'
import { doc, onSnapshot, updateDoc, getDoc, setDoc } from 'firebase/firestore'
import { db } from '../../firebase/config'
import { useAuthContext } from '../../context/AuthContext'

const defaultPreferences = {
  emailNotifications: true,
  ocrCompletionAlerts: true,
  fileSharingNotifications: false,
  approvalNotifications: true,
  securityAlerts: true,
}

const preferenceConfig = [
  { key: 'emailNotifications', label: 'Email Notifications', description: 'Receive important product updates' },
  { key: 'ocrCompletionAlerts', label: 'OCR Completion Alerts', description: 'Notify when OCR jobs finish' },
  { key: 'fileSharingNotifications', label: 'File Sharing Notifications', description: 'Alert for shared documents' },
  { key: 'approvalNotifications', label: 'Approval Notifications', description: 'Stay updated on document approvals' },
  { key: 'securityAlerts', label: 'Security Alerts', description: 'High-priority protection notices' },
]

export default function NotificationPreferences() {
  const { userProfile } = useAuthContext()
  const [preferences, setPreferences] = useState(defaultPreferences)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userProfile?.uid) return

    const userDocRef = doc(db, 'users', userProfile.uid)
    const unsubscribe = onSnapshot(userDocRef, (doc) => {
      if (doc.exists()) {
        const data = doc.data()
        setPreferences({
          emailNotifications: data.emailNotifications ?? defaultPreferences.emailNotifications,
          ocrCompletionAlerts: data.ocrCompletionAlerts ?? defaultPreferences.ocrCompletionAlerts,
          fileSharingNotifications: data.fileSharingNotifications ?? defaultPreferences.fileSharingNotifications,
          approvalNotifications: data.approvalNotifications ?? defaultPreferences.approvalNotifications,
          securityAlerts: data.securityAlerts ?? defaultPreferences.securityAlerts,
        })
      }
      setLoading(false)
    }, (error) => {
      console.error('Error loading notification preferences:', error)
      setLoading(false)
    })

    return () => unsubscribe()
  }, [userProfile?.uid])

  const handleToggle = async (key: string) => {
    if (!userProfile?.uid) return

    const newValue = !preferences[key as keyof typeof preferences]
    setPreferences(prev => ({ ...prev, [key]: newValue }))

    try {
      const userDocRef = doc(db, 'users', userProfile.uid)
      const userDoc = await getDoc(userDocRef)
      
      if (userDoc.exists()) {
        await updateDoc(userDocRef, {
          [key]: newValue
        })
      } else {
        // Create the document if it doesn't exist
        await setDoc(userDocRef, {
          [key]: newValue,
          emailNotifications: defaultPreferences.emailNotifications,
          ocrCompletionAlerts: defaultPreferences.ocrCompletionAlerts,
          fileSharingNotifications: defaultPreferences.fileSharingNotifications,
          approvalNotifications: defaultPreferences.approvalNotifications,
          securityAlerts: defaultPreferences.securityAlerts,
        })
      }
    } catch (error) {
      console.error('Error updating notification preference:', error)
      setPreferences(prev => ({ ...prev, [key]: !newValue }))
    }
  }

  if (loading) {
    return (
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-[32px] border border-slate-200/80 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)] backdrop-blur-xl"
      >
        <div className="animate-pulse space-y-3">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="h-16 bg-slate-200 rounded"></div>
          ))}
        </div>
      </motion.section>
    )
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-[32px] border border-slate-200/80 bg-white/80 p-6 shadow-[0_20px_60px_rgba(15,23,42,0.08)] backdrop-blur-xl"
    >
      <div>
        <h3 className="text-xl font-semibold text-slate-900">Notification Preferences</h3>
        <p className="mt-1 text-sm text-slate-500">Choose how and when you receive updates.</p>
      </div>

      <div className="mt-6 space-y-3">
        {preferenceConfig.map((pref) => (
          <label key={pref.key} className="flex items-center justify-between rounded-[24px] border border-slate-200 bg-slate-50/70 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-slate-800">{pref.label}</p>
              <p className="mt-1 text-sm text-slate-500">{pref.description}</p>
            </div>
            <button 
              type="button" 
              onClick={() => handleToggle(pref.key)}
              aria-label={pref.label}
              className={`relative h-7 w-12 rounded-full transition ${preferences[pref.key as keyof typeof preferences] ? 'bg-yellow-400' : 'bg-slate-300'}`}
            >
              <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${preferences[pref.key as keyof typeof preferences] ? 'left-6' : 'left-1'}`} />
            </button>
          </label>
        ))}
      </div>
    </motion.section>
  )
}
