import type { PropsWithChildren } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useApp } from '../../context/useApp'
import type { UserRole } from '../../types/domain'

interface ProtectedRouteProps extends PropsWithChildren {
  allowedRoles?: UserRole[]
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { currentUser, isLoadingAuth, isSigningOut } = useApp()
  const location = useLocation()

  if (isLoadingAuth) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F6F6F1] text-[#161822]">
        <p className="font-display text-sm font-semibold tracking-widest uppercase">
          Verifying session...
        </p>
      </div>
    )
  }

  if (!currentUser) {
    if (isSigningOut) {
      return <Navigate to="/" replace />
    }
    return (
      <Navigate
        to="/auth/sign-in"
        state={{ redirectTo: `${location.pathname}${location.search}` }}
        replace
      />
    )
  }

  if (currentUser.suspended) {
    return <div className="p-8 text-center" role="alert">This account is suspended.</div>
  }

  if(currentUser.deactivatedAt&&location.pathname!=='/settings')return <Navigate to="/settings" replace/>

  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    const fallback =
      currentUser.role === 'worker'
        ? '/worker/dashboard'
        : currentUser.role === 'admin'
          ? '/admin'
          : '/dashboard'
    return <Navigate to={fallback} replace />
  }

  return <>{children}</>
}

