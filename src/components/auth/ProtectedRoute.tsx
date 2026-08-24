import { Navigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import type { UserRole } from '../../types/auth'
import type { ReactNode } from 'react'
import { Loader2 } from 'lucide-react'

interface ProtectedRouteProps {
  children: ReactNode
  allowedRoles: UserRole[]
}

export default function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { currentUser, userProfile, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-yellow-500" />
          <p className="text-sm font-medium text-slate-600">Loading your workspace...</p>
        </div>
      </div>
    )
  }

  if (!currentUser || !userProfile) {
    return <Navigate to="/login" replace />
  }

  if (!allowedRoles.includes(userProfile.role)) {
    // Redirect to the correct home for their role
    if (userProfile.role === 'super-admin') return <Navigate to="/super-admin" replace />
    if (userProfile.role === 'admin') return <Navigate to="/dashboard" replace />
    return <Navigate to="/staff/dashboard" replace />
  }

  return <>{children}</>
}
