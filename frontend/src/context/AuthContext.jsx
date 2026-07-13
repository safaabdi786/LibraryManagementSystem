import { createContext, useContext, useMemo, useState } from 'react'
import api from '../api/client'

const AuthContext = createContext(null)

const readStoredUser = () => {
  try { return JSON.parse(localStorage.getItem('lms_user')) } catch { return null }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser)
  const [loading, setLoading] = useState(false)

  const saveSession = (data) => {
    localStorage.setItem('lms_token', data.token)
    localStorage.setItem('lms_user', JSON.stringify(data.user))
    setUser(data.user)
  }

  const login = async (credentials) => {
    setLoading(true)
    try {
      const { data } = await api.post('/auth/login', credentials)
      saveSession(data)
      return data
    } finally { setLoading(false) }
  }

  const register = async (payload) => {
    setLoading(true)
    try {
      const { data } = await api.post('/auth/register', payload)
      saveSession(data)
      return data
    } finally { setLoading(false) }
  }

  const logout = () => {
    localStorage.removeItem('lms_token')
    localStorage.removeItem('lms_user')
    setUser(null)
  }

  const updateLocalUser = (updates) => {
    const next = { ...user, ...updates }
    localStorage.setItem('lms_user', JSON.stringify(next))
    setUser(next)
  }

  const value = useMemo(() => ({ user, loading, login, register, logout, updateLocalUser }), [user, loading])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
