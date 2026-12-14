import { useCallback, useEffect, useMemo, useState } from 'react'
import { apiRequest, getAccessToken, onUnauthorized, setAccessToken } from './api.js'
import { AuthContext } from './useAuth.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(getAccessToken()))

  useEffect(() => {
    const unsubscribe = onUnauthorized(() => {
      setUser(null)
    })

    const token = getAccessToken()
    if (!token) {
      return unsubscribe
    }

    let cancelled = false
    apiRequest('/auth/me')
      .then((data) => {
        if (!cancelled) {
          setUser(data?.user ?? null)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAccessToken(null)
          setUser(null)
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [])

  const signIn = useCallback(({ user: nextUser, token }) => {
    setAccessToken(token)
    setUser(nextUser)
    setLoading(false)
  }, [])

  const signOut = useCallback(() => {
    setAccessToken(null)
    setUser(null)
    setLoading(false)
  }, [])

  const value = useMemo(() => ({
    user,
    loading,
    signIn,
    signOut,
  }), [user, loading, signIn, signOut])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
