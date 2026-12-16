import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import { fmtDate } from '../format.js'

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [pending, setPending] = useState(null)
  const [msg, setMsg] = useState(null)

  const load = () => {
    api('/dashboard/admin/').then(setStats).catch((e) => setMsg({ type: 'err', text: e.message }))
    api('/events/pending/').then((d) => setPending(d.results)).catch((e) => setMsg({ type: 'err', text: e.message }))
  }
  useEffect(load, [])

  const review = async (ev, approve) => {
    let note = ''
    if (!approve) {
      note = window.prompt(`What should the organizer change in "${ev.title}"?`)
      if (note === null) return
    }
    setMsg(null)
    try {
      await api(`/events/${ev.slug}/${approve ? 'approve' : 'reject'}/`, { method: 'POST', body: approve ? {} : { note } })
      setMsg({ type: 'ok', text: approve ? `"${ev.title}" is now live.` : `"${ev.title}" was sent back to the organizer.` })
      load()
    } catch (e) { setMsg({ type: 'err', text: e.message }) }
  }

  return (
    <div className="wrap" style={{ paddingBottom: 64 }}>
      <div className="page-head">
        <h1>Admin</h1>
        <a className="btn btn-ghost" href={`${import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'}/admin/`} target="_blank" rel="noreferrer">Open Django admin</a>
      </div>

      {stats && (
        <div className="stats">
          <div className="stat"><b>{stats.users_by_role.attendee}</b><span>Attendees</span></div>
          <div className="stat"><b>{stats.users_by_role.organizer}</b><span>Organizers</span></div>
          <div className="stat"><b>{stats.events_by_status.published}</b><span>Published events</span></div>
          <div className="stat"><b>{stats.registrations_total}</b><span>Registrations</span></div>
        </div>
      )}

      {msg && <div className={`alert alert-${msg.type}`} role="status" style={{ marginBottom: 16 }}>{msg.text}</div>}

      <h2 style={{ fontSize: 24, marginBottom: 14 }}>Waiting for approval</h2>
      {!pending && <div className="spinner">Loading…</div>}
      {pending?.length === 0 && <div className="empty">Nothing to review right now.</div>}
      {pending?.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Event</th><th>Date</th><th>Where</th><th>Capacity</th><th>Decision</th></tr></thead>
            <tbody>
              {pending.map((ev) => (
                <tr key={ev.id}>
                  <td><Link to={`/events/${ev.slug}`} style={{ fontWeight: 600, color: 'var(--ink)' }}>{ev.title}</Link></td>
                  <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(ev.start_time)}</td>
                  <td>{ev.mode === 'online' ? 'Online' : ev.city || ev.venue_name}</td>
                  <td>{ev.capacity}</td>
                  <td>
                    <div className="actions">
                      <button className="btn btn-primary btn-sm" onClick={() => review(ev, true)}>Approve</button>
                      <button className="btn btn-danger btn-sm" onClick={() => review(ev, false)}>Send back</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
