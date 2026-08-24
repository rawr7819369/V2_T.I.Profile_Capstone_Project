import { motion, AnimatePresence } from 'framer-motion'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { X, UserPlus, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react'
import { createUser } from '../../firebase/firestore'
import { useAuth } from '../../hooks/useAuth'
import type { CreateUserPayload, UserRole } from '../../types/auth'

interface CreateUserModalProps {
  open: boolean
  onClose: () => void
  onCreated?: () => void
}

interface FormValues {
  fullName: string
  email: string
  password: string
  confirmPassword: string
  role: UserRole
  department: string
  position: string
  employeeId: string
  phone: string
}

const DEPARTMENTS = [
  'IT', 'HR', 'Finance', 'Library', 'Admissions', 'Registrar',
  'Academic Affairs', 'Research', 'Student Services', 'Facilities',
]

export default function CreateUserModal({ open, onClose, onCreated }: CreateUserModalProps) {
  const { userProfile, currentUser } = useAuth()
  const [successMsg, setSuccessMsg] = useState('')

  // Role options depend on caller's role
  const roleOptions: { value: UserRole; label: string }[] =
    userProfile?.role === 'super-admin'
      ? [
          { value: 'admin', label: 'Admin' },
          { value: 'staff', label: 'Staff' },
        ]
      : [{ value: 'staff', label: 'Staff' }]

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
    reset,
  } = useForm<FormValues>({
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      role: roleOptions[0].value,
      department: '',
      position: '',
      employeeId: '',
      phone: '',
    },
  })

  const handleClose = () => {
    reset()
    setSuccessMsg('')
    onClose()
  }

  const onSubmit = async (data: FormValues) => {
    if (data.password !== data.confirmPassword) {
      setError('confirmPassword', { message: 'Passwords do not match' })
      return
    }

    try {
      const payload: CreateUserPayload = {
        email: data.email,
        password: data.password,
        role: data.role,
        fullName: data.fullName,
        position: data.position,
        department: data.department,
        employeeId: userProfile?.role === 'super-admin' ? data.employeeId : undefined,
        phone: data.phone || undefined,
      }
      await createUser(payload, currentUser!.uid)
      setSuccessMsg(`User "${data.fullName}" created successfully as ${data.role}.`)
      reset()
      onCreated?.()
      window.setTimeout(() => {
        handleClose()
      }, 1800)
    } catch (err: unknown) {
      const message =
        err instanceof Error && err.message.includes('email-already-in-use')
          ? 'This email is already registered.'
          : err instanceof Error
          ? err.message
          : 'Failed to create user. Please try again.'
      setError('root', { message })
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={handleClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.22 }}
            className="w-full max-w-2xl overflow-hidden rounded-[32px] border border-slate-200/80 bg-white shadow-[0_40px_100px_-20px_rgba(15,23,42,0.4)] dark:border-slate-700/70 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-200/70 p-6 dark:border-slate-700/70">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-gradient-to-br from-amber-400 to-yellow-500 p-2.5 shadow-sm">
                  <UserPlus className="h-5 w-5 text-slate-900" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-600 dark:text-amber-400">
                    {userProfile?.role === 'super-admin' ? 'Super Admin' : 'Admin'} · User Creation
                  </p>
                  <h2 className="mt-0.5 text-xl font-semibold text-slate-900 dark:text-slate-100">
                    Create New User
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="rounded-full border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Role capability notice */}
            <div className="mx-6 mt-4 rounded-2xl border border-amber-200/70 bg-amber-50/70 px-4 py-3 text-sm text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-300">
              {userProfile?.role === 'super-admin'
                ? '🛡️ As Super Admin, you can create Admin or Staff accounts.'
                : '👤 As Admin, you can only create Staff accounts.'}
            </div>

            {successMsg ? (
              <div className="m-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm font-medium text-emerald-700">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                {successMsg}
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="p-6 pt-4">
                <div className="grid gap-4 md:grid-cols-2">
                  {/* Full Name */}
                  <div className="md:col-span-2">
                    <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      {...register('fullName', { required: 'Full name is required' })}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      placeholder="e.g. Juan Dela Cruz"
                    />
                    {errors.fullName && <p className="mt-1 text-xs text-red-500">{errors.fullName.message}</p>}
                  </div>

                  {/* Email */}
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                      Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      {...register('email', { required: 'Email is required' })}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      placeholder="name@tip.edu.ph"
                    />
                    {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>}
                  </div>

                  {/* Role */}
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                      Role <span className="text-red-500">*</span>
                    </label>
                    <select
                      {...register('role', { required: 'Role is required' })}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      {roleOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                    {errors.role && <p className="mt-1 text-xs text-red-500">{errors.role.message}</p>}
                  </div>

                  {/* Password */}
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                      Password <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="password"
                      {...register('password', { required: 'Password is required', minLength: { value: 8, message: 'Min 8 characters' } })}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      placeholder="Minimum 8 characters"
                    />
                    {errors.password && <p className="mt-1 text-xs text-red-500">{errors.password.message}</p>}
                  </div>

                  {/* Confirm Password */}
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                      Confirm Password <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="password"
                      {...register('confirmPassword', { required: 'Please confirm the password' })}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      placeholder="Repeat password"
                    />
                    {errors.confirmPassword && <p className="mt-1 text-xs text-red-500">{errors.confirmPassword.message}</p>}
                  </div>

                  {/* Department */}
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                      Department <span className="text-red-500">*</span>
                    </label>
                    <select
                      {...register('department', { required: 'Department is required' })}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <option value="">Select department</option>
                      {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                    {errors.department && <p className="mt-1 text-xs text-red-500">{errors.department.message}</p>}
                  </div>

                  {/* Position */}
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                      Position / Title <span className="text-red-500">*</span>
                    </label>
                    <input
                      {...register('position', { required: 'Position is required' })}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      placeholder="e.g. Registrar Officer"
                    />
                    {errors.position && <p className="mt-1 text-xs text-red-500">{errors.position.message}</p>}
                  </div>

                  {/* Employee ID - Only Super Admin can set this */}
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">
                      Employee ID {userProfile?.role === 'super-admin' && <span className="text-red-500">*</span>}
                    </label>
                    {userProfile?.role === 'super-admin' ? (
                      <input
                        {...register('employeeId', { required: 'Employee ID is required' })}
                        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        placeholder="e.g. TIP-2025-001"
                      />
                    ) : (
                      <>
                        <input
                          type="text"
                          value="Assigned by Super Admin"
                          disabled
                          className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-500 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
                        />
                        <input type="hidden" {...register('employeeId')} />
                      </>
                    )}
                    {errors.employeeId && <p className="mt-1 text-xs text-red-500">{errors.employeeId.message}</p>}
                    {userProfile?.role !== 'super-admin' && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Only Super Admin can assign Employee ID</p>
                    )}
                  </div>

                  {/* Phone */}
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">Phone Number</label>
                    <input
                      {...register('phone')}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      placeholder="+63 9XX XXX XXXX"
                    />
                  </div>
                </div>

                {errors.root && (
                  <div className="mt-4 flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {errors.root.message}
                  </div>
                )}

                <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-slate-200/70 pt-4 dark:border-slate-700/70">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="rounded-2xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 px-5 py-2.5 text-sm font-semibold text-slate-900 transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {isSubmitting ? (
                      <><Loader2 className="h-4 w-4 animate-spin" /> Creating user...</>
                    ) : (
                      <><UserPlus className="h-4 w-4" /> Create User</>
                    )}
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
