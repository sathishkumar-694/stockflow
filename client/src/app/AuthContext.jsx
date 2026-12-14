import { createContext, useContext, useMemo, useState } from 'react'
import { setAccessToken } from './api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)

  const value = useMemo(() => ({
    user,
    signIn({ user: nextUser, token }) {
      setAccessToken(token)
      setUser(nextUser)
    },
    signOut() {
      setAccessToken(null)
      setUser(null)
    },
  }), [user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
