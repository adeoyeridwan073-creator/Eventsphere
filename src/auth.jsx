import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { api, tokens, TOKENS_KEY } from './api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // On first load, if we have a token, fetch the profile.
  useEffect(() => {
    if (!tokens.get()) { setLoading(false); return }
    api('/auth/me/')
      .then(setUser)
      .catch(() => tokens.clear())
      .finally(() => setLoading(false))
  }, [])

  // All tabs share one saved login. When another tab signs in as someone else or signs out,
  // follow it here at once, so this tab never shows one person while acting as another.
  // (A routine token refresh by the same person also changes the stored value; that is ignored.)
  const userRef = useRef(null)
  useEffect(() => { userRef.current = user }, [user])
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== null && e.key !== TOKENS_KEY) return
      if (!tokens.get()?.access) {
        if (userRef.current) { setUser(null); window.location.assign('/login') }
        return
      }
      api('/auth/me/')
        .then((u) => {
          if (u?.id === userRef.current?.id) return
          setUser(u)
          window.location.reload()
        })
        .catch(() => { tokens.clear(); setUser(null); window.location.assign('/login') })
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // Signs in, unless the server wants an emailed code first: then returns { code_required, challenge, sent_to }.
  const finish = (data) => {
    if (data.code_required) return data
    tokens.set({ access: data.access, refresh: data.refresh })
    setUser(data.user)
    return data.user
  }

  // who: { phone } or { email }
  const login = useCallback(async (who, password) => {
    return finish(await api('/auth/login/', { method: 'POST', body: { ...who, password }, auth: false }))
  }, [])

  const verifyCode = useCallback(async (challenge, code) => {
    return finish(await api('/auth/code/verify/', { method: 'POST', body: { challenge, code }, auth: false }))
  }, [])

  const signup = useCallback(async (fields) => {
    return finish(await api('/auth/register/', { method: 'POST', body: fields, auth: false }))
  }, [])

  const refreshUser = useCallback(async () => setUser(await api('/auth/me/')), [])

  const logout = useCallback(() => {
    // Tell the server so the refresh token stops working too, then forget it here.
    const refresh = tokens.get()?.refresh
    if (refresh) api('/auth/logout/', { method: 'POST', body: { refresh }, auth: false }).catch(() => {})
    tokens.clear()
    setUser(null)
  }, [])

  const value = {
    user,
    loading,
    login,
    signup,
    verifyCode,
    logout,
    refreshUser,
    isOrganizer: user && (user.role === 'organizer' || user.role === 'admin'),
    isAdmin: user?.role === 'admin',
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
