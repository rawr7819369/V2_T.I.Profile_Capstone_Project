/**
 * ─────────────────────────────────────────────────────────────────────────────
 * SEED SUPER ADMIN — Creates or repairs the Super Admin account
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Default credentials:
 *   Email:    superadmin@tip.edu.ph
 *   Password: SuperAdmin@2025!
 *
 * In development, ensureSuperAdmin() runs automatically on app startup.
 * You can also call window.ensureSuperAdmin() from the browser console.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { FirebaseError } from 'firebase/app'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'
import { Timestamp } from 'firebase/firestore'
import { auth } from './config'
import { getUser, setUser } from './firestore'
import { doc, setDoc, getFirestore } from 'firebase/firestore'

const db = getFirestore()

const DEFAULT_EMAIL = 'superadmin@tip.edu.ph'
const DEFAULT_PASSWORD = '123123123'
const DEFAULT_NAME = 'Mr. Anonymouse'

function buildProfile(email: string, fullName: string, uid: string) {
  return {
    email,
    role: 'super-admin' as const,
    fullName,
    position: 'System Administrator',
    department: 'IT Administration',
    employeeId: 'TIP-SA-001',
    phone: '+63 2 8911 0964',
    status: 'active' as const,
    createdBy: uid,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    institution: 'Technological Institute of the Philippines – Quezon City',
  }
}

/** Create the super admin account (fails if email already exists). */
export async function seedSuperAdmin(
  email = DEFAULT_EMAIL,
  password = DEFAULT_PASSWORD,
  fullName = DEFAULT_NAME
): Promise<void> {
  console.log('[Seed] Creating Super Admin Firebase Auth account...')

  const credential = await createUserWithEmailAndPassword(auth, email, password)
  const uid = credential.user.uid

  // Directly write to super-admins collection to ensure it's in the right place
  await setDoc(doc(db, 'super-admins', uid), buildProfile(email, fullName, uid))

  console.log('[Seed] Super Admin seeded successfully!')
  console.log('[Seed] Email:', email)
  console.log('[Seed] Password:', password)
}

/**
 * Idempotent setup: creates auth + Firestore profile if missing,
 * or repairs a Firestore profile when the auth account already exists.
 */
export async function ensureSuperAdmin(
  email = DEFAULT_EMAIL,
  password = DEFAULT_PASSWORD,
  fullName = DEFAULT_NAME
): Promise<void> {
  try {
    const credential = await createUserWithEmailAndPassword(auth, email, password)
    await setUser(credential.user.uid, buildProfile(email, fullName, credential.user.uid))
    await signOut(auth)
    console.log('[Seed] Super Admin account created.')
    return
  } catch (err) {
    if (!(err instanceof FirebaseError)) {
      throw err
    }
    // Handle various auth errors gracefully
    if (err.code === 'auth/email-already-in-use') {
      // Account exists, try to sign in and repair profile
    } else if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found') {
      console.warn('[Seed] Super admin account does not exist or credentials are invalid.')
      console.warn('[Seed] Please create the super admin account manually in Firebase Console.')
      console.warn('[Seed] Email:', email)
      console.warn('[Seed] Password:', password)
      return
    } else {
      throw err
    }
  }

  // Auth account exists — sign in to get UID and ensure Firestore profile
  try {
    const credential = await signInWithEmailAndPassword(auth, email, password)
    const uid = credential.user.uid
    const existing = await getUser(uid)

    if (!existing) {
      // Directly write to super-admins collection
      await setDoc(doc(db, 'super-admins', uid), buildProfile(email, fullName, uid))
      console.log('[Seed] Repaired missing Firestore profile for Super Admin.')
    } else if (existing.role !== 'super-admin') {
      // Update role to super-admin by writing to super-admins collection
      await setDoc(doc(db, 'super-admins', uid), { ...buildProfile(email, fullName, uid), createdAt: existing.createdAt })
      console.log('[Seed] Updated role to super-admin for existing account.')
    }

    await signOut(auth)
  } catch (err) {
    if (err instanceof FirebaseError && (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password')) {
      console.warn('[Seed] Cannot sign in with provided credentials. Account may have a different password.')
      console.warn('[Seed] Please reset the password in Firebase Console or update the credentials in seedSuperAdmin.ts')
      return
    }
    throw err
  }
}
