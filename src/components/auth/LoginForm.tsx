import { motion } from 'framer-motion'
import { AlertCircle, CheckCircle2, Loader2, Mail } from 'lucide-react'
import { FirebaseError } from 'firebase/app'
import { useForm } from 'react-hook-form'
import { useState } from 'react'
import AuthFooter from './AuthFooter'
import AuthHeader from './AuthHeader'
import PasswordField from './PasswordField'
import RememberMe from './RememberMe'
import SecurityBadge from './SecurityBadge'
import { useAuth } from '../../hooks/useAuth'

interface LoginFormValues {
  email: string
  password: string
  rememberMe: boolean
}

interface LoginFormProps {
  onSuccess?: (result: { user: any; profile: any }) => void
}

function getSignInErrorMessage(err: unknown): string {
  if (err instanceof FirebaseError) {
    console.error('Firebase Auth Error:', err.code, err.message)
    switch (err.code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'The email or password you entered is incorrect.'
      case 'auth/too-many-requests':
        return 'Too many failed attempts. Please try again later.'
      case 'auth/user-disabled':
        return 'This account has been disabled.'
      case 'auth/invalid-email':
        return 'The email address is invalid.'
      case 'auth/configuration-not-found':
        return 'Firebase configuration error. Please check your environment variables.'
      default:
        return `Sign-in failed: ${err.code} - ${err.message}`
    }
  }

  // Check for custom error messages (like deactivated account)
  if (err instanceof Error) {
    if (err.message.includes('deactivated')) {
      return err.message
    }
    console.error('Error:', err.message)
    return err.message
  }

  console.error('Unknown error:', err)
  return 'Sign-in failed. Please check your credentials.'
}

export default function LoginForm({ onSuccess }: LoginFormProps) {
  const { signIn } = useAuth()
  const [isLoading, setIsLoading] = useState(false)
  const {
    register,
    formState: { errors },
    setError,
    clearErrors,
    watch,
    setValue,
    getValues,
  } = useForm<LoginFormValues>({
    defaultValues: { email: '', password: '', rememberMe: false },
  })

  const rememberMe = watch('rememberMe')
  const password = watch('password')

  const onSubmit = async () => {
    const data = getValues()
    clearErrors()
    
    // Manual validation
    if (!data.email || data.email.trim() === '') {
      setError('email', { type: 'manual', message: 'Email is required' })
      return
    }
    
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      setError('email', { type: 'manual', message: 'Enter a valid email address' })
      return
    }

    if (!data.password || data.password.trim() === '') {
      setError('password', { type: 'manual', message: 'Password is required' })
      return
    }

    setIsLoading(true)

    try {
      const result = await signIn(data.email, data.password)
      onSuccess?.(result)
    } catch (err: unknown) {
      setError('root', { type: 'manual', message: getSignInErrorMessage(err) })
      setIsLoading(false)
    }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="w-full max-w-[480px] rounded-[32px] border border-slate-200 bg-white/90 p-6 shadow-[0_30px_80px_rgba(15,23,42,0.12)] backdrop-blur-xl sm:p-8">
      <AuthHeader title="Welcome back" subtitle="Sign in to continue to T.I.Pro-File" />

      <form onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }} className="mt-6 space-y-4" noValidate>
        <div>
          <label htmlFor="email" className="mb-2 block text-sm font-medium text-slate-700">
            Email address
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
              <Mail className="h-5 w-5" />
            </div>
            <input
              id="email"
              type="email"
              {...register('email')}
              className={`w-full rounded-2xl border bg-white px-10 py-3 text-sm text-slate-800 outline-none transition focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 ${errors.email ? 'border-red-400' : 'border-slate-200'}`}
              placeholder="name@tip.edu.ph"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'email-error' : undefined}
            />
          </div>
          {errors.email && (
            <p id="email-error" className="mt-2 flex items-center gap-2 text-sm text-red-500">
              <AlertCircle className="h-4 w-4" />
              {errors.email.message}
            </p>
          )}
        </div>

        <PasswordField
          id="password"
          label="Password"
          value={password}
          onChange={(value) => {
            setValue('password', value)
            clearErrors('root')
            clearErrors('password')
          }}
          error={errors.password?.message}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <RememberMe checked={rememberMe} onChange={(value) => setValue('rememberMe', value)} />
          <a href="#" className="text-sm font-medium text-slate-700 transition hover:text-slate-950">
            Forgot password?
          </a>
        </div>

        {errors.root && (
          <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-600">
            <AlertCircle className="h-4 w-4" />
            {errors.root.message}
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-yellow-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-yellow-300 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Signing you in...
            </>
          ) : (
            <>
              <CheckCircle2 className="h-4 w-4" />
              Sign in
            </>
          )}
        </button>

        <SecurityBadge />
      </form>

      <AuthFooter />
    </motion.div>
  )
}
