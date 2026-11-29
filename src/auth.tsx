import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, getToken, setToken, setUnauthorizedHandler } from './api'
import type { Role, User } from './types'

interface AuthState {
  user: User | null
  loading: boolean
  sessionMessage: string | null
  login: (username: string, password: string) => Promise<void>
  logout: () => Promise<void>
  logoutAll: () => Promise<void>
  setUser: (user: User) => void
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState<boolean>(() => Boolean(getToken()))
  const [sessionMessage, setSessionMessage] = useState<string | null>(null)

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setToken(null)
      setUser(null)
      setSessionMessage('Your session ended. Please sign in again.')
    })
    if (!getToken()) return
    api
      .me()
      .then(setUser)
      .catch(() => setToken(null))
      .finally(() => setLoading(false))
  }, [])

  const login = useCallback(async (username: string, password: string) => {
    const result = await api.login(username, password)
    setToken(result.token)
    setSessionMessage(null)
    setUser(result.user)
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.logout()
    } catch {
      /* token may already be invalid */
    }
    setToken(null)
    setUser(null)
  }, [])

  const logoutAll = useCallback(async () => {
    await api.logoutAll()
    setToken(null)
    setUser(null)
    setSessionMessage('You were signed out on all devices.')
  }, [])

  const value = useMemo(
    () => ({ user, loading, sessionMessage, login, logout, logoutAll, setUser }),
    [user, loading, sessionMessage, login, logout, logoutAll],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

export const can = {
  operateStock: (role?: Role) => role === 'admin' || role === 'technician',
  viewDashboard: (role?: Role) => role === 'admin' || role === 'auditor',
  manageUsers: (role?: Role) => role === 'admin',
}

export const roleLabel: Record<Role, string> = { admin: 'Admin', auditor: 'Auditor', technician: 'Technician' }
