import { Eye, EyeOff, Lock } from 'lucide-react'
import { useState } from 'react'

interface PasswordFieldProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
}

export default function PasswordField({ id, label, value, onChange, error }: PasswordFieldProps) {
  const [showPassword, setShowPassword] = useState(false)

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
          <Lock className="h-5 w-5" />
        </div>
        <input
          id={id}
          type={showPassword ? 'text' : 'password'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`w-full rounded-2xl border bg-white px-10 py-3 text-sm text-slate-800 outline-none transition focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 ${error ? 'border-red-400' : 'border-slate-200'}`}
          placeholder="Enter your password"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <button
          type="button"
          onClick={() => setShowPassword((current) => !current)}
          className="absolute inset-y-0 right-3 flex items-center text-slate-400 transition hover:text-slate-700"
          aria-label={showPassword ? 'Hide password' : 'Show password'}
        >
          {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-2 text-sm text-red-500">
          {error}
        </p>
      )}
    </div>
  )
}
