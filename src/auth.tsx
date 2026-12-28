import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, ApiError, setUnauthorizedHandler } from './api'

export type User = { id: number; name: string; role: string }

/** The user as /auth/login and /auth/me return it. */
export type UserResponse = { id: number; username: string; fullName: string; roleName: string }

// The screens still check sample roles, where both backend admin roles are "Administrator".
const ADMIN_ROLES = ['ADMIN', 'SUPER ADMIN']
const toUser = ({ id, username, fullName, roleName }: UserResponse): User => ({
  id,
  name: fullName || username,
  role: ADMIN_ROLES.includes((roleName ?? '').replace(/[_\s]+/g, ' ').trim().toUpperCase()) ? 'Administrator' : roleName ?? '',
})

type Auth = {
  user: User | null
  login: (username: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<Auth | null>(null)

export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth must be used inside AuthProvider')
  return auth
}

export function AuthProvider({ children }: { children: ReactNode }) {
  // undefined: the session has not been checked yet
  const [user, setUser] = useState<User | null>()
  const [error, setError] = useState('')

  const check = useCallback(() => {
    setError('')
    api<UserResponse>('GET', '/auth/me').then((me) => setUser(toUser(me)), (e: ApiError) => {
      if (e.status !== 401) setError(e.message)
    })
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null))
    check()
  }, [check])

  if (error) {
    return (
      <main className="content error-page">
        <h1>Sistem açılmadı</h1>
        <p role="alert">{error}</p>
        <button className="btn btn-primary" onClick={check}>Yenidən cəhd et</button>
      </main>
    )
  }
  if (user === undefined) return null

  const login = async (username: string, password: string) =>
    setUser(toUser(await api<UserResponse>('POST', '/auth/login', { username, password })))
  const logout = async () => {
    await api('POST', '/auth/logout')
    setUser(null)
  }
  return <AuthContext value={{ user, login, logout }}>{children}</AuthContext>
}
