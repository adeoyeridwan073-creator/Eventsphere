import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth.jsx'
import { CONTACT_EMAIL, CONTACT_PHONE, phoneHref } from '../contact.js'

export function Logo({ size = 30 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" aria-hidden="true">
      <rect x="1" y="1" width="28" height="28" fill="#D4FF3F" stroke="#0A0A0A" strokeWidth="2" />
      <circle cx="15" cy="15" r="6" fill="#0A0A0A" />
    </svg>
  )
}

function Header() {
  const { user, logout, isOrganizer, isAdmin } = useAuth()
  const navigate = useNavigate()
  const initials = user ? `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}`.toUpperCase() || user.email[0].toUpperCase() : ''

  return (
    <header className="header">
      <div className="wrap">
        <Link to="/" className="brand"><Logo /> EventSphere</Link>
        <nav className="nav" aria-label="Main">
          <NavLink to="/" end>Events</NavLink>
          {user && <NavLink to="/tickets">My tickets</NavLink>}
          {user?.on_the_door && <NavLink to="/door">Door</NavLink>}
          {isOrganizer && <NavLink to="/organizer">Organizer</NavLink>}
          {isAdmin && <NavLink to="/admin">Admin</NavLink>}
        </nav>
        <div className="header-actions">
          {user ? (
            <>
              <button className="link" onClick={() => { logout(); navigate('/') }}>Sign out</button>
              <span className="avatar" title={user.email} aria-label={`Signed in as ${user.email}`}>{initials}</span>
            </>
          ) : (
            <>
              <Link to="/login" className="link">Sign in</Link>
              <Link to="/signup?role=organizer" className="btn btn-dark" aria-label="Host an event"><span className="long-label">Host an event</span><span className="short-label" aria-hidden="true">Host</span></Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <Link to="/" className="brand"><Logo size={24} /> EventSphere</Link>
        <span>Lagos ✺ Abuja ✺ Port Harcourt ✺ Online</span>
        <nav aria-label="Footer">
          <Link to="/">Events</Link>
          <Link to="/signup?role=organizer">Host an event</Link>
          <Link to="/door">Door staff</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/refunds">Refunds</Link>
          {CONTACT_EMAIL && <a href={`mailto:${CONTACT_EMAIL}`}>Contact</a>}
          {CONTACT_PHONE && <a href={phoneHref(CONTACT_PHONE)} aria-label={`Call us on ${CONTACT_PHONE}`}>{CONTACT_PHONE}</a>}
          <span>© {new Date().getFullYear()}</span>
        </nav>
      </div>
    </footer>
  )
}

export default function Layout() {
  return (
    <div className="app">
      <a href="#content" className="sr-only skip">Skip to content</a>
      <Header />
      <main id="content" className="main"><Outlet /></main>
      <Footer />
    </div>
  )
}
