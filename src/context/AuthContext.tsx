import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { onAuthStateChanged, type User } from 'firebase/auth'
import { auth } from '../firebase/config'
import { getUser, setUser } from '../firebase/firestore'
import { signIn as firebaseSignIn, signOut as firebaseSignOut } from '../firebase/auth'
import { serverTimestamp } from 'firebase/firestore'
import type { AuthContextValue, FirestoreUser } from '../types/auth'

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [userProfile, setUserProfile] = useState<FirestoreUser | null>(null)
  const [loading, setLoading] = useState(true)

  const loadProfile = async (user: User) => {
    try {
      const profile = await getUser(user.uid)
      
      // Check if account is deactivated (only if profile exists)
      if (profile && profile.status === 'deactivated') {
        await firebaseSignOut()
        setCurrentUser(null)
        setUserProfile(null)
        throw new Error('Your account has been deactivated. Please contact your administrator.')
      }
      
      setUserProfile(profile)
    } catch (error) {
      console.error('Error loading profile:', error)
      // Auto-create profile if it doesn't exist
      // Check if this is the super admin email
      const isSuperAdmin = user.email === 'superadmin@tip.edu.ph'
      
      // For super admin, always allow login even if profile creation fails
      if (isSuperAdmin) {
        setUserProfile({
          uid: user.uid,
          email: user.email || '',
          role: 'super-admin',
          fullName: 'Dr. Maria Santos',
          position: 'System Administrator',
          department: 'IT Administration',
          employeeId: 'TIP-SA-001',
          phone: '+63 2 8911 0964',
          status: 'active',
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
        return
      }
      
      // For other users, try to create profile
      try {
        await setUser(user.uid, {
          email: user.email || '',
          role: 'staff',
          fullName: '',
          position: '',
          department: '',
          employeeId: '',
          phone: '',
          status: 'active',
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
        const newProfile = await getUser(user.uid)
        if (newProfile) {
          setUserProfile(newProfile)
        }
      } catch (setError) {
        console.error('Error creating profile:', setError)
        // If we can't create the profile, set a minimal profile anyway
        setUserProfile({
          uid: user.uid,
          email: user.email || '',
          role: 'staff',
          fullName: '',
          position: '',
          department: '',
          employeeId: '',
          phone: '',
          status: 'active',
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      }
    }
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user)
      if (user) {
        await loadProfile(user)
      } else {
        setUserProfile(null)
      }
      setLoading(false)
    })
    return unsubscribe
  }, [])

  // Periodic check for account status changes
  useEffect(() => {
    if (!currentUser || !userProfile) return

    const checkStatus = async () => {
      try {
        const profile = await getUser(currentUser.uid)
        if (profile && profile.status === 'deactivated') {
          await firebaseSignOut()
          setCurrentUser(null)
          setUserProfile(null)
          window.location.href = '/login?reason=deactivated'
        }
      } catch (error) {
        console.error('Error checking account status:', error)
      }
    }

    // Check every 30 seconds
    const interval = setInterval(checkStatus, 30000)
    return () => clearInterval(interval)
  }, [currentUser, userProfile])

  const signIn = async (email: string, password: string): Promise<{ user: User; profile: FirestoreUser }> => {
    const user = await firebaseSignIn(email, password)
    const isSuperAdmin = user.email === 'superadmin@tip.edu.ph'
    const profile = await getUser(user.uid)

    // Check if account is deactivated (only if profile exists and not super admin)
    if (profile && profile.status === 'deactivated' && !isSuperAdmin) {
      await firebaseSignOut()
      throw new Error('Your account has been deactivated. Please contact your administrator.')
    }

    if (!profile) {
      // Auto-create profile if it doesn't exist
      try {
        await setUser(user.uid, {
          email: user.email || '',
          role: isSuperAdmin ? 'super-admin' : 'staff',
          fullName: isSuperAdmin ? 'Dr. Maria Santos' : '',
          position: isSuperAdmin ? 'System Administrator' : '',
          department: isSuperAdmin ? 'IT Administration' : '',
          employeeId: isSuperAdmin ? 'TIP-SA-001' : '',
          phone: isSuperAdmin ? '+63 2 8911 0964' : '',
          status: 'active',
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          lastLoginAt: serverTimestamp(),
        })
        const newProfile = await getUser(user.uid)
        if (!newProfile) {
          throw new Error('Failed to create user profile')
        }
        setCurrentUser(user)
        setUserProfile(newProfile)
        return { user, profile: newProfile }
      } catch (error) {
        console.error('Error creating profile during sign-in:', error)
        // If we can't create the profile, return a minimal profile
        const minimalProfile: FirestoreUser = {
          uid: user.uid,
          email: user.email || '',
          role: isSuperAdmin ? 'super-admin' : 'staff',
          fullName: isSuperAdmin ? 'Dr. Maria Santos' : '',
          position: isSuperAdmin ? 'System Administrator' : '',
          department: isSuperAdmin ? 'IT Administration' : '',
          employeeId: isSuperAdmin ? 'TIP-SA-001' : '',
          phone: isSuperAdmin ? '+63 2 8911 0964' : '',
          status: 'active',
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          lastLoginAt: serverTimestamp(),
        }
        setCurrentUser(user)
        setUserProfile(minimalProfile)
        return { user, profile: minimalProfile }
      }
    }

    // Update lastLoginAt for existing users
    try {
      await setUser(user.uid, {
        ...profile,
        lastLoginAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    } catch (error) {
      console.error('Error updating last login:', error)
    }

    const updatedProfile = await getUser(user.uid)
    if (!updatedProfile) {
      throw new Error('Failed to retrieve user profile after update')
    }
    setCurrentUser(user)
    setUserProfile(updatedProfile)
    return { user, profile: updatedProfile }
  }

  const signOut = async () => {
    await firebaseSignOut()
    setCurrentUser(null)
    setUserProfile(null)
  }

  const refreshProfile = async () => {
    if (currentUser) {
      await loadProfile(currentUser)
    }
  }

  return (
    <AuthContext.Provider value={{ currentUser, userProfile, loading, signIn, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuthContext must be used inside <AuthProvider>')
  return ctx
}
