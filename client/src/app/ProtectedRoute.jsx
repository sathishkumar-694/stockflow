import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './useAuth.js'

export function ProtectedRoute() {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Loading workspace…
      </div>
    )
  }
  return user ? <Outlet /> : <Navigate to="/login" replace />
}
