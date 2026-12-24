// Small wrapper around fetch for the Django API.
// It adds the JWT access token, refreshes it once when it expires, and
// turns Django REST error responses into readable messages.

// The live API, used when a build has no VITE_API_URL, so every copy of the site still finds its events.
const LIVE_API = import.meta.env.PROD ? 'https://eventspherebackend-production-5c8c43c1.up.railway.app' : ''
const BASE = (import.meta.env.VITE_API_URL || LIVE_API).replace(/\/$/, '') + '/api'
export const TOKENS_KEY = 'eventsphere.tokens'
const KEY = TOKENS_KEY

export const tokens = {
  get() {
    try { return JSON.parse(localStorage.getItem(KEY)) || null } catch { return null }
  },
  set(t) { localStorage.setItem(KEY, JSON.stringify(t)) },
  clear() { localStorage.removeItem(KEY) },
}

export class ApiError extends Error {
  constructor(status, data) {
    super(messageFrom(data) || `Request failed (${status})`)
    this.status = status
    this.data = data
  }
}

// {"detail": "..."} or {"field": ["msg"]} or ["msg"] → one sentence
function messageFrom(data) {
  if (!data) return ''
  if (typeof data === 'string') return data
  if (Array.isArray(data)) return data.join(' ')
  if (data.detail) return data.detail
  return Object.values(data).flat().filter((v) => typeof v === 'string').join(' ')
}

let refreshing = null
async function refreshAccess() {
  const t = tokens.get()
  if (!t?.refresh) return false
  refreshing ??= fetch(`${BASE}/auth/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh: t.refresh }),
  })
    .then(async (r) => {
      if (!r.ok) { tokens.clear(); return false }
      const data = await r.json()
      tokens.set({ access: data.access, refresh: data.refresh || t.refresh })
      return true
    })
    .finally(() => { refreshing = null })
  return refreshing
}

export async function api(path, { method = 'GET', body, auth = true, retry = true } = {}) {
  const headers = { Accept: 'application/json' }
  // FormData (file uploads) sets its own multipart Content-Type with the boundary.
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'
  const t = tokens.get()
  if (auth && t?.access) headers.Authorization = `Bearer ${t.access}`

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  })

  if (res.status === 401 && auth && retry && t?.refresh) {
    if (await refreshAccess()) return api(path, { method, body, auth, retry: false })
  }
  if (res.status === 204) return null
  // A reply that isn't JSON means we didn't reach the API (e.g. VITE_API_URL is unset
  // in production and the host served index.html). Fail loudly instead of returning null.
  if (!(res.headers.get('content-type') || '').includes('json')) {
    throw new ApiError(res.status, 'Could not reach the EventSphere server. Please try again later.')
  }
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, data)
  return data
}

export const qs = (params) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString()
  return s ? `?${s}` : ''
}
