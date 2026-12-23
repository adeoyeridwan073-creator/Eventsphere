import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { fmtDate, naira, STATUS_LABEL } from '../format.js'

export default function OrganizerDashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [events, setEvents] = useState(null)
  const [msg, setMsg] = useState(null)

  const load = () => {
    api('/dashboard/organizer/').then(setStats).catch(() => {})
    api('/events/mine/?page_size=100').then((d) => setEvents(d.results)).catch((e) => setMsg({ type: 'err', text: e.message }))
  }
  useEffect(load, [])

  const act = async (ev, what) => {
    if (what === 'cancel' && !window.confirm(`Cancel "${ev.title}"? Everyone registered will be emailed and anyone who paid gets a full refund.`)) return
    if (what === 'delete' && !window.confirm(`Delete the draft "${ev.title}"? This can't be undone.`)) return
    setMsg(null)
    try {
      let res
      if (what === 'delete') await api(`/events/${ev.slug}/`, { method: 'DELETE' })
      else res = await api(`/events/${ev.slug}/${what}/`, { method: 'POST' })
      const text = {
        submit: 'Sent for approval.',
        cancel: res?.refunds_failed ? `Event cancelled. ${res.refunds_failed} refund${res.refunds_failed === 1 ? '' : 's'} didn't go through: retry from the sales report.` : 'Event cancelled. Everyone was emailed, and anyone who paid is being refunded.',
        delete: 'Draft deleted.',
      }[what]
      setMsg({ type: 'ok', text })
      load()
    } catch (e) { setMsg({ type: 'err', text: e.message }) }
  }

  return (
    <div className="wrap" style={{ paddingBottom: 64 }}>
      <div className="page-head">
        <div>
          <h1>Organizer dashboard</h1>
          <p className="small" style={{ margin: '4px 0 0' }}>Hi {user.first_name}, here's how your events are doing.</p>
        </div>
        <div className="actions">
          <Link to="/organizer/payouts" className="btn btn-ghost">Payouts</Link>
          <Link to="/organizer/events/new" className="btn btn-primary">Create an event</Link>
        </div>
      </div>

      {stats && stats.has_paid_tickets && !stats.payouts_ready && (
        <div className="alert alert-info" style={{ marginBottom: 16 }}>
          Your paid tickets won't go on sale until you link the bank account you get paid into. Posting and selling on EventSphere are free. <Link to="/organizer/payouts">Set up payouts</Link>
        </div>
      )}
      {stats?.refunds_needed > 0 && (
        <div className="alert alert-err" style={{ marginBottom: 16 }}>
          {stats.refunds_needed} paid order{stats.refunds_needed === 1 ? ' needs' : 's need'} a refund. Open the event's sales report to refund {stats.refunds_needed === 1 ? 'it' : 'them'}.
        </div>
      )}

      {stats && (
        <div className="stats">
          <div className="stat"><b>{stats.upcoming_events}</b><span>Live upcoming events</span></div>
          <div className="stat"><b>{stats.registrations_total}</b><span>Tickets issued</span></div>
          <div className="stat"><b>{stats.revenue_total ? naira(stats.revenue_total) : '₦0'}</b><span>Ticket sales</span></div>
          <div className="stat"><b>{stats.events_by_status.pending}</b><span>Waiting for approval</span></div>
          <div className="stat"><b>{stats.events_by_status.draft + stats.events_by_status.rejected}</b><span>Drafts to finish</span></div>
        </div>
      )}

      {msg && <div className={`alert alert-${msg.type}`} role="status" style={{ marginBottom: 16 }}>{msg.text}</div>}

      <h2 style={{ fontSize: 24, marginBottom: 14 }}>Your events</h2>
      {!events && <div className="spinner">Loading…</div>}
      {events?.length === 0 && (
        <div className="empty">You haven't created any events yet. <Link to="/organizer/events/new">Create your first one</Link>.</div>
      )}
      {events?.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Event</th><th>Date</th><th>Status</th><th>Registered</th><th>Actions</th></tr></thead>
            <tbody>
              {events.map((ev) => (
                <tr key={ev.id}>
                  <td><Link to={`/events/${ev.slug}`} style={{ fontWeight: 600, color: 'var(--ink)' }}>{ev.title}</Link></td>
                  <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(ev.start_time, {}, ev.timezone)}</td>
                  <td><span className={`status status-${ev.status}`}>{STATUS_LABEL[ev.status]}</span></td>
                  <td>{ev.registered_count} / {ev.capacity}</td>
                  <td>
                    <div className="actions">
                      {['draft', 'rejected', 'pending', 'published'].includes(ev.status) && (
                        <Link className="btn btn-ghost btn-sm" to={`/organizer/events/${ev.slug}/edit`}>Edit</Link>
                      )}
                      {['draft', 'rejected'].includes(ev.status) && (
                        <button className="btn btn-primary btn-sm" onClick={() => act(ev, 'submit')}>Submit</button>
                      )}
                      {ev.status === 'published' && (
                        <Link className="btn btn-primary btn-sm" to={`/organizer/events/${ev.slug}/checkin`}>Check-in</Link>
                      )}
                      {ev.status === 'published' && (
                        <Link className="btn btn-ghost btn-sm" to={`/organizer/events/${ev.slug}/staff`}>Door staff</Link>
                      )}
                      {['published', 'cancelled'].includes(ev.status) && (
                        <Link className="btn btn-ghost btn-sm" to={`/organizer/events/${ev.slug}/report`}>Sales</Link>
                      )}
                      {ev.status === 'published' && (
                        <Link className="btn btn-ghost btn-sm" to={`/organizer/events/${ev.slug}/attendees`}>Attendees</Link>
                      )}
                      {['draft', 'pending', 'published'].includes(ev.status) && (
                        <Link className="btn btn-ghost btn-sm" to={`/organizer/events/${ev.slug}/promos`}>Promos</Link>
                      )}
                      {ev.status === 'published' && (
                        <button className="btn btn-danger btn-sm" onClick={() => act(ev, 'cancel')}>Cancel</button>
                      )}
                      {ev.status === 'draft' && ev.registered_count === 0 && (
                        <button className="btn btn-danger btn-sm" onClick={() => act(ev, 'delete')}>Delete</button>
                      )}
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
