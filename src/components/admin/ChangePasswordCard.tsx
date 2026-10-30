import { motion } from 'framer-motion'
import {
  Eye,
  EyeOff,
  LockKeyhole,
  Check,
  AlertCircle,
} from 'lucide-react'
import { useState } from 'react'
import { supabase } from '../../supabase/config'

export default function ChangePasswordCard() {
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const [currentPassword, setCurrentPassword] =
    useState('')
  const [newPassword, setNewPassword] =
    useState('')
  const [confirmPassword, setConfirmPassword] =
    useState('')

  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  const getPasswordStrength = (
    password: string
  ) => {
    if (!password) {
      return {
        strength: 'Weak',
        color: 'text-rose-600',
        bg: 'bg-rose-50',
        border: 'border-rose-200',
      }
    }

    let strength = 0

    if (password.length >= 8) strength++
    if (/[A-Z]/.test(password)) strength++
    if (/[0-9]/.test(password)) strength++
    if (/[^A-Za-z0-9]/.test(password)) strength++

    if (strength <= 1) {
      return {
        strength: 'Weak',
        color: 'text-rose-600',
        bg: 'bg-rose-50',
        border: 'border-rose-200',
      }
    }

    if (strength <= 2) {
      return {
        strength: 'Medium',
        color: 'text-yellow-600',
        bg: 'bg-yellow-50',
        border: 'border-yellow-200',
      }
    }

    return {
      strength: 'Strong',
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
      border: 'border-emerald-200',
    }
  }

  const strength =
    getPasswordStrength(newPassword)

  const handleSubmit = async (
    e: React.FormEvent
  ) => {
    e.preventDefault()

    setError('')
    setSuccess(false)

    if (
      !currentPassword ||
      !newPassword ||
      !confirmPassword
    ) {
      setError('All fields are required')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match')
      return
    }

    if (newPassword.length < 6) {
      setError(
        'Password must be at least 6 characters'
      )
      return
    }

    setLoading(true)

    try {
      const {
        data: userData,
        error: userError,
      } = await supabase.auth.getUser()

      if (userError) {
        throw userError
      }

      const user = userData.user

      if (!user || !user.email) {
        throw new Error(
          'No authenticated user found'
        )
      }

      /*
       * Re-authenticate the user using their
       * current password before changing it.
       *
       * Signing in with the current credentials
       * verifies that the supplied password is correct.
       */
      const {
        error: reauthError,
      } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      })

      if (reauthError) {
        const message =
          reauthError.message.toLowerCase()

        if (
          message.includes('invalid login credentials') ||
          message.includes('invalid credentials')
        ) {
          throw new Error(
            'CURRENT_PASSWORD_INCORRECT'
          )
        }

        if (
          message.includes('too many') ||
          message.includes('rate limit')
        ) {
          throw new Error(
            'TOO_MANY_ATTEMPTS'
          )
        }

        throw reauthError
      }

      const {
        error: updateError,
      } = await supabase.auth.updateUser({
        password: newPassword,
      })

      if (updateError) {
        throw updateError
      }

      setSuccess(true)

      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')

      setTimeout(() => {
        setSuccess(false)
      }, 3000)
    } catch (err) {
      console.error(
        'ChangePasswordCard: password update failed',
        err
      )

      if (
        err instanceof Error &&
        err.message ===
          'CURRENT_PASSWORD_INCORRECT'
      ) {
        setError(
          'Current password is incorrect'
        )
      } else if (
        err instanceof Error &&
        err.message ===
          'TOO_MANY_ATTEMPTS'
      ) {
        setError(
          'Too many attempts. Please try again later'
        )
      } else {
        setError(
          'Failed to update password. Please try again'
        )
      }
    } finally {
      setLoading(false)
    }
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
      <div className="flex items-center gap-3">
        <div className="rounded-2xl bg-yellow-400/15 p-2 text-yellow-600">
          <LockKeyhole className="h-5 w-5" />
        </div>

        <div>
          <h3 className="text-xl font-semibold text-slate-900">
            Change Password
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Update your credentials securely.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-4"
      >
        <label className="block text-sm font-medium text-slate-700">
          <span className="mb-2 block">
            Current Password
          </span>

          <div className="flex items-center rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <input
              type={
                showCurrent
                  ? 'text'
                  : 'password'
              }
              value={currentPassword}
              onChange={(e) =>
                setCurrentPassword(
                  e.target.value
                )
              }
              className="w-full bg-transparent outline-none"
              placeholder="Enter current password"
            />

            <button
              type="button"
              aria-label="Toggle current password visibility"
              onClick={() =>
                setShowCurrent(
                  (value) => !value
                )
              }
            >
              {showCurrent ? (
                <EyeOff className="h-4 w-4 text-slate-500" />
              ) : (
                <Eye className="h-4 w-4 text-slate-500" />
              )}
            </button>
          </div>
        </label>

        <label className="block text-sm font-medium text-slate-700">
          <span className="mb-2 block">
            New Password
          </span>

          <div className="flex items-center rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <input
              type={
                showNew
                  ? 'text'
                  : 'password'
              }
              value={newPassword}
              onChange={(e) =>
                setNewPassword(
                  e.target.value
                )
              }
              className="w-full bg-transparent outline-none"
              placeholder="Enter new password"
            />

            <button
              type="button"
              aria-label="Toggle new password visibility"
              onClick={() =>
                setShowNew(
                  (value) => !value
                )
              }
            >
              {showNew ? (
                <EyeOff className="h-4 w-4 text-slate-500" />
              ) : (
                <Eye className="h-4 w-4 text-slate-500" />
              )}
            </button>
          </div>
        </label>

        <label className="block text-sm font-medium text-slate-700">
          <span className="mb-2 block">
            Confirm Password
          </span>

          <div className="flex items-center rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <input
              type={
                showConfirm
                  ? 'text'
                  : 'password'
              }
              value={confirmPassword}
              onChange={(e) =>
                setConfirmPassword(
                  e.target.value
                )
              }
              className="w-full bg-transparent outline-none"
              placeholder="Confirm new password"
            />

            <button
              type="button"
              aria-label="Toggle confirm password visibility"
              onClick={() =>
                setShowConfirm(
                  (value) => !value
                )
              }
            >
              {showConfirm ? (
                <EyeOff className="h-4 w-4 text-slate-500" />
              ) : (
                <Eye className="h-4 w-4 text-slate-500" />
              )}
            </button>
          </div>
        </label>

        {error && (
          <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            <AlertCircle className="h-4 w-4" />
            {error}
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
            <Check className="h-4 w-4" />
            Password updated successfully!
          </div>
        )}

        {newPassword && (
          <div
            className={`rounded-2xl border ${strength.border} ${strength.bg} p-3 text-sm text-slate-700`}
          >
            Password strength:{' '}
            <span
              className={`font-semibold ${strength.color}`}
            >
              {strength.strength}
            </span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-3 text-sm font-semibold text-slate-900 transition hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-70"
        >
          {loading
            ? 'Updating...'
            : 'Update Password'}
        </button>
      </form>
    </motion.section>
  )
}