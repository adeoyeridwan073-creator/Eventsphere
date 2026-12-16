import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { fmtDate, fmtTime, monthDay, naira, place, tzName } from '../format.js'

export default function MyTickets() {
  const { user } = useAuth()
  const [when, setWhen] = useState('upcoming')
  const [tickets, setTickets] = useState(null)
  const [error, setError] = useState('')
  const [waits, setWaits] = useState([])

  useEffect(() => { api('/waitlists/').then(setWaits).catch(() => setWaits([])) }, [])

  const load = () => api(`/registrations/?when=${when}`).then(setTickets).catch((e) => setError(e.message))
  useEffect(() => { setTickets(null); load() }, [when]) // eslint-disable-line react-hooks/exhaustive-deps

  const cancel = async (t) => {
    if (!window.confirm(`Give back your ${t.ticket_type || ''} ticket for ${t.event.title}?`)) return
    try {
      await api(`/tickets/${t.ticket_code}/cancel/`, { method: 'POST' })
      load()
    } catch (e) { setError(e.message) }
  }

  return (
    <div className="wrap" style={{ paddingBottom: 64 }}>
      <div className="page-head"><h1>My tickets</h1></div>
      <div className="tabs" role="tablist">
        {['upcoming', 'past'].map((w) => (
          <button key={w} role="tab" aria-selected={when === w} onClick={() => setWhen(w)}>{w === 'upcoming' ? 'Upcoming' : 'Past'}</button>
        ))}
      </div>

      {error && <div className="alert alert-err">{error}</div>}

      {when === 'upcoming' && waits.length > 0 && (
        <section aria-labelledby="waits-h" style={{ marginBottom: 32 }}>
          <h2 id="waits-h" style={{ fontSize: 26, marginBottom: 12 }}>Waitlists you're on</h2>
          <div className="stack" style={{ gap: 12 }}>
            {waits.map((w) => (
              <div key={w.id} className={`waitbox${w.offer_is_live ? ' offered' : ''}`}>
                <div className="waitbox-pos">
                  <small>{w.offer_is_live ? 'Held' : 'In line'}</small>
                  <strong>{w.offer_is_live ? '✺' : `#${w.position}`}</strong>
                </div>
                <div style={{ flex: '1 1 260px', minWidth: 0 }}>
                  <b style={{ textTransform: 'uppercase' }}>{w.event.title}</b>
                  <div className="small" style={{ color: 'var(--ink)' }}>
                    {w.quantity} × {w.ticket_type} · {fmtDate(w.event.start_time, {}, w.event.timezone)}
                    {w.offer_is_live && <> · <b>seats held until {fmtTime(w.offer_expires_at, w.event.timezone)} {tzName(w.offer_expires_at, w.event.timezone)}</b></>}
                  </div>
                </div>
                <Link className={`btn btn-sm ${w.offer_is_live ? 'btn-primary' : 'btn-ghost'}`} to={`/events/${w.event.slug}`}>{w.offer_is_live ? 'Book now' : 'View event'}</Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {!tickets && !error && <div className="spinner">Loading…</div>}
      {tickets && tickets.length === 0 && (
        <div className="empty">
          {when === 'upcoming' ? <>No upcoming tickets yet. <Link to="/">Find an event</Link></> : 'No past events yet.'}
        </div>
      )}

      <div className="stack" style={{ gap: 32 }}>
        {tickets?.map((t, i) => (
          <article key={t.id} className="ticket" style={{ opacity: t.status === 'cancelled' ? 0.55 : 1, animationDelay: `${Math.min(i, 6) * 0.08}s` }}>
            <div className="ticket-info">
              <span className="badge">{t.status === 'cancelled' ? 'Cancelled' : `Admit one · ${t.ticket_type || 'Ticket'} · ${t.price ? naira(t.price) : 'Free'}`}</span>
              <h2><Link to={`/events/${t.event.slug}`} style={{ textDecoration: 'none' }}>{t.event.title}</Link></h2>
              <div className="row" style={{ gap: 14 }}>
                <div><div className="panel-label">When</div><div className="panel-value">{fmtDate(t.event.start_time, {}, t.event.timezone)} · {fmtTime(t.event.start_time, t.event.timezone)} {tzName(t.event.start_time, t.event.timezone)}</div></div>
                <div><div className="panel-label">Where</div><div className="panel-value">{place(t.event)}</div></div>
              </div>
              <div><div className="panel-label">Attendee</div><div className="panel-value">{user.first_name} {user.last_name}</div></div>
              {t.order && <div className="small" style={{ color: 'var(--paper)', opacity: 0.75 }}>Order {t.order}</div>}
              {when === 'upcoming' && t.status === 'confirmed' && !t.price && (
                <button className="btn btn-danger btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => cancel(t)}>Give back this ticket</button>
              )}
            </div>
            <div className="ticket-code">
              <div className="qr"><QRCodeSVG value={t.ticket_code} size={150} level="M" role="img" aria-label={`QR code for ticket ${t.ticket_code}`} /></div>
              <div className="code">{t.ticket_code}</div>
              <div className="small center">{t.checked_in_at ? `Checked in ${fmtTime(t.checked_in_at, t.event.timezone)}` : 'Show this code at the door'}</div>
            </div>
            <Stub iso={t.event.start_time} tz={t.event.timezone} />
          </article>
        ))}
      </div>
    </div>
  )
}

function Stub({ iso, tz }) {
  const { mon, day } = monthDay(iso, tz)
  const wd = new Date(iso).toLocaleDateString('en-NG', { weekday: 'short', timeZone: tz || 'Africa/Lagos' }).toUpperCase()
  return <div className="ticket-stub" aria-hidden="true"><b>{mon}</b><strong>{day}</strong><span>{wd}</span></div>
}
