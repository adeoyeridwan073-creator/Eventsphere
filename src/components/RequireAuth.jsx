import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth.jsx'

// Wrap a page that needs a signed-in user (optionally with a role).
export default function RequireAuth({ role, children }) {
  const { user, loading, isOrganizer, isAdmin } = useAuth()
  const location = useLocation()
  if (loading) return <div className="spinner">Loading…</div>
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
  if (role === 'organizer' && !isOrganizer) return <Forbidden what="organizer accounts" />
  if (role === 'admin' && !isAdmin) return <Forbidden what="admins" />
  return children
}

function Forbidden({ what }) {
  return (
    <div className="wrap section">
      <div className="empty">This page is only for {what}.</div>
    </div>
  )
}
