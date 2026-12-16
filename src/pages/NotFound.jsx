import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="wrap section">
      <div className="empty">
        <h2 style={{ fontSize: 28, color: 'var(--ink)', marginBottom: 8 }}>Page not found</h2>
        <p style={{ margin: '0 0 16px' }}>This page doesn't exist, or the event isn't public.</p>
        <Link className="btn btn-primary" to="/">Browse events</Link>
      </div>
    </div>
  )
}
