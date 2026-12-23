import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { fmtDate, fmtTime } from '../format.js'

// Where door staff land: the events they can scan for, and a box for a new staff code.
export default function Door() {
  const { refreshUser } = useAuth()
  const navigate = useNavigate()
  const [events, setEvents] = useState(null)
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { api('/door/').then(setEvents).catch((e) => setError(e.message)) }, [])

  const join = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      const ev = await api('/door/', { method: 'POST', body: { code } })
      await refreshUser()
      navigate(`/organizer/events/${ev.slug}/checkin`)
    } catch (err) { setError(err.message); setBusy(false) }
  }

  return (
    <div className="wrap" style={{ maxWidth: 640, paddingBottom: 64 }}>
      <div className="page-head"><h1>Door</h1></div>
      {error && <div className="alert alert-err" role="alert" style={{ marginBottom: 16 }}>{error}</div>}
      <div className="stack" style={{ marginBottom: 28 }}>
        {events?.map((ev) => (
          <div key={ev.slug} className="waitbox">
            <div style={{ flex: '1 1 200px', minWidth: 0 }}>
              <b style={{ textTransform: 'uppercase' }}>{ev.title}</b>
              <div className="small" style={{ color: 'var(--ink)' }}>{fmtDate(ev.start_time, {}, ev.timezone)} · {fmtTime(ev.start_time, ev.timezone)}</div>
            </div>
            <Link className="btn btn-primary" to={`/organizer/events/${ev.slug}/checkin`}>Scan tickets</Link>
          </div>
        ))}
      </div>
      <form className="form-card stack" onSubmit={join}>
        <h2 style={{ fontSize: 26 }}>Got a staff code?</h2>
        <label className="field">Staff code
          <input required autoCapitalize="characters" autoComplete="off" placeholder="7K2Q-91F4" value={code} onChange={(e) => setCode(e.target.value)} />
          <span className="hint">The event's organizer gives you this. It works once.</span>
        </label>
        <button className="btn btn-dark" disabled={busy}>{busy ? 'Checking…' : 'Join the door'}</button>
      </form>
    </div>
  )
}
