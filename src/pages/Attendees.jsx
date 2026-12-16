import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api.js'
import { csvCell } from '../safety.js'
import { fmtDate, fmtTime, naira } from '../format.js'

export default function Attendees() {
  const { slug } = useParams()
  const [event, setEvent] = useState(null)
  const [rows, setRows] = useState(null)
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [waitlist, setWaitlist] = useState([])

  useEffect(() => {
    api(`/events/${slug}/`).then(setEvent).catch((e) => setError(e.message))
    api(`/events/${slug}/attendees/`).then(setRows).catch((e) => setError(e.message))
    api(`/events/${slug}/waitlist/`).then((d) => setWaitlist(d.entries || [])).catch(() => setWaitlist([]))
  }, [slug])

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (rows || []).filter((r) => !q || `${r.name} ${r.email} ${r.ticket_code}`.toLowerCase().includes(q))
  }, [rows, query])

  const exportCsv = () => {
    const cell = csvCell
    const lines = [['Name', 'Email', 'Ticket code', 'Ticket type', 'Paid (NGN)', 'Order', 'Status', 'Registered at', 'Checked in at']]
      .concat(rows.map((r) => [r.name, r.email, r.ticket_code, r.ticket_type, (r.price / 100).toFixed(2), r.order, r.status, r.created_at, r.checked_in_at || '']))
      .map((l) => l.map(cell).join(','))
    const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: `${slug}-attendees.csv` })
    a.click()
    URL.revokeObjectURL(url)
  }

  const confirmed = rows?.filter((r) => r.status === 'confirmed').length ?? 0
  const revenue = rows?.filter((r) => r.status === 'confirmed').reduce((n, r) => n + r.price, 0) ?? 0

  return (
    <div className="wrap" style={{ paddingBottom: 64 }}>
      <div className="page-head">
        <div>
          <h1>Attendees</h1>
          {event && <p className="small" style={{ margin: '4px 0 0' }}><Link to={`/events/${slug}`}>{event.title}</Link> · {fmtDate(event.start_time)}</p>}
        </div>
        <div className="actions">
          <Link to="/organizer" className="btn btn-ghost">Back to dashboard</Link>
          {event?.status === 'published' && <Link to={`/organizer/events/${slug}/checkin`} className="btn btn-dark">Door check-in</Link>}
          <button className="btn btn-primary" onClick={exportCsv} disabled={!rows?.length}>Export CSV</button>
        </div>
      </div>

      {error && <div className="alert alert-err">{error}</div>}
      {event && rows && (
        <div className="stats">
          <div className="stat"><b>{confirmed}</b><span>Confirmed</span></div>
          <div className="stat"><b>{rows.filter((r) => r.status === 'confirmed' && r.checked_in_at).length}</b><span>Checked in</span></div>
          <div className="stat"><b>{event.capacity - confirmed}</b><span>Spots left</span></div>
          <div className="stat"><b>{rows.length - confirmed}</b><span>Cancelled</span></div>
          <div className="stat"><b>{revenue ? naira(revenue) : '₦0'}</b><span>Ticket sales</span></div>
        </div>
      )}

      {rows && rows.length > 0 && (
        <label className="field" style={{ maxWidth: 360, marginBottom: 16 }}>
          <span className="sr-only">Search attendees</span>
          <input placeholder="Search by name, email or ticket" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      )}

      {!rows && !error && <div className="spinner">Loading…</div>}
      {rows?.length === 0 && <div className="empty">Nobody has registered yet.</div>}
      {shown.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Ticket</th><th>Type</th><th>Paid</th><th>Status</th><th>Door</th><th>Registered</th></tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id}>
                  <td style={{ fontWeight: 600 }}>{r.name}</td>
                  <td>{r.email}</td>
                  <td style={{ fontWeight: 800, letterSpacing: '0.05em' }}>{r.ticket_code}</td>
                  <td>{r.ticket_type}</td>
                  <td>{r.price ? naira(r.price) : 'Free'}</td>
                  <td><span className={`status status-${r.status === 'confirmed' ? 'published' : 'cancelled'}`}>{r.status === 'confirmed' ? 'Confirmed' : 'Cancelled'}</span></td>
                  <td style={{ whiteSpace: 'nowrap' }}>{r.checked_in_at ? `In ${fmtTime(r.checked_in_at, event?.timezone)}` : '—'}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(r.created_at, { year: undefined })} {fmtTime(r.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {event?.status === 'published' && <MessageAttendees slug={slug} count={new Set(rows?.filter((r) => r.status === 'confirmed').map((r) => r.email)).size} />}

      {waitlist.length > 0 && (
        <section aria-labelledby="wl-h" style={{ marginTop: 40 }}>
          <h2 id="wl-h" style={{ fontSize: 32, marginBottom: 6 }}>Waitlist</h2>
          <p className="small" style={{ margin: '0 0 14px' }}>When seats free up they're held for the next people in line for a few hours, and they're emailed. Adding seats or tickets offers them straight away.</p>
          <div className="table-wrap">
            <table>
              <thead><tr><th>#</th><th>Name</th><th>Email</th><th>Wants</th><th>Status</th><th>Joined</th></tr></thead>
              <tbody>
                {waitlist.map((w, i) => (
                  <tr key={w.id}>
                    <td style={{ fontWeight: 900 }}>{w.position ? w.position : '—'}</td>
                    <td style={{ fontWeight: 600 }}>{w.name}</td>
                    <td>{w.email}</td>
                    <td>{w.quantity} × {w.ticket_type}</td>
                    <td>
                      <span className={`status status-${{ waiting: 'pending', offered: 'published', claimed: 'draft', expired: 'cancelled' }[w.status] || 'draft'}`}>{WAIT_LABEL[w.status] || w.status}</span>
                      {w.status === 'offered' && w.offer_is_live && <span className="small"> until {fmtTime(w.offer_expires_at, event?.timezone)}</span>}
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(w.created_at, { year: undefined })} {fmtTime(w.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}

// Email everyone holding a ticket: venue changes, parking, what to bring.
function MessageAttendees({ slug, count }) {
  const [sent, setSent] = useState([])
  const [form, setForm] = useState({ subject: '', body: '' })
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { api(`/events/${slug}/messages/`).then(setSent).catch(() => {}) }, [slug])
  const send = async (e) => {
    e.preventDefault()
    setBusy(true); setMsg(null)
    try {
      const m = await api(`/events/${slug}/messages/`, { method: 'POST', body: form })
      setSent([m, ...sent]); setForm({ subject: '', body: '' })
      setMsg({ type: 'ok', text: `Sent to ${m.recipients} ${m.recipients === 1 ? 'person' : 'people'}.` })
    } catch (err) { setMsg({ type: 'err', text: err.message }) }
    setBusy(false)
  }
  return (
    <section aria-labelledby="msg-h" className="msg-panel">
      <form className="form-card stack" onSubmit={send} style={{ flex: '1 1 420px' }}>
        <h2 id="msg-h" style={{ fontSize: 28 }}>Email attendees</h2>
        <p className="small" style={{ margin: 0 }}>Goes to the {count || 0} {count === 1 ? 'person' : 'people'} holding a ticket. A day-before reminder with their tickets goes out by itself. Up to 3 messages a day.</p>
        <label className="field">Subject
          <input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} maxLength={150} required placeholder="Doors open at 6:30" />
        </label>
        <label className="field">Message
          <textarea value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} maxLength={5000} required placeholder="Parking is free in the lot behind the venue." />
        </label>
        {msg && <div className={`alert alert-${msg.type}`} role="status">{msg.text}</div>}
        <button className="btn btn-dark" disabled={busy || !count}>{busy ? 'Sending…' : 'Send email'}</button>
      </form>
      {sent.length > 0 && (
        <div style={{ flex: '1 1 300px', minWidth: 0 }}>
          <h3 style={{ fontSize: 20, marginBottom: 10 }}>Sent</h3>
          <ol className="door-recent">
            {sent.map((m) => (
              <li key={m.id}>
                <b style={{ flexBasis: 70 }}>{fmtDate(m.created_at, { year: undefined, weekday: undefined })}</b>
                <span><strong>{m.subject}</strong><small>To {m.recipients} · {fmtTime(m.created_at)}</small></span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  )
}

const WAIT_LABEL = { waiting: 'Waiting', offered: 'Seats held', claimed: 'Booked', expired: 'Offer ran out' }
