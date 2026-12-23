import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api.js'
import { fmtDate } from '../format.js'

// The organizer's list of people who may scan tickets for this event.
export default function DoorStaff() {
  const { slug } = useParams()
  const [event, setEvent] = useState(null)
  const [staff, setStaff] = useState(null)
  const [name, setName] = useState('')
  const [made, setMade] = useState(null) // the new place, with its one-time code
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = () => api(`/events/${slug}/staff/`).then(setStaff).catch((e) => setError(e.message))
  useEffect(() => { api(`/events/${slug}/`).then(setEvent).catch((e) => setError(e.message)); load() }, [slug]) // eslint-disable-line react-hooks/exhaustive-deps

  const add = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      setMade(await api(`/events/${slug}/staff/`, { method: 'POST', body: { name } }))
      setName(''); await load()
    } catch (err) { setError(err.message) }
    setBusy(false)
  }

  const remove = async (p) => {
    if (!window.confirm(`Remove ${p.name}? They stop being able to scan straight away.`)) return
    setError('')
    try {
      await api(`/events/${slug}/staff/${p.id}/`, { method: 'DELETE' })
      if (made?.id === p.id) setMade(null)
      load()
    } catch (err) { setError(err.message) }
  }

  return (
    <div className="wrap" style={{ paddingBottom: 64 }}>
      <div className="page-head">
        <div>
          <h1>Door staff</h1>
          {event && <p className="small" style={{ margin: '4px 0 0' }}>{event.title} · {fmtDate(event.start_time, {}, event.timezone)}</p>}
        </div>
        <Link to="/organizer" className="btn btn-ghost">Back to dashboard</Link>
      </div>
      {error && <div className="alert alert-err" role="alert" style={{ marginBottom: 16 }}>{error}</div>}

      <div className="promo-grid">
        <section style={{ flex: '1 1 320px', maxWidth: 520 }}>
          {made && (
            <div className="bankcard" role="status" style={{ marginBottom: 24 }}>
              <div className="panel-label">Staff code for {made.name}</div>
              <div className="bankcard-name" style={{ letterSpacing: '.08em' }}>{made.code}</div>
              <div className="small" style={{ color: 'inherit' }}>Give it to them directly, and nobody else. It works once and lasts 7 days. We can't show it again after you leave this page.</div>
            </div>
          )}
          <form className="form-card stack" onSubmit={add}>
            <h2 style={{ fontSize: 26 }}>Add someone</h2>
            <label className="field">Who is it?
              <input required maxLength={80} placeholder="Musa, front gate" value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <button className="btn btn-primary" disabled={busy}>{busy ? 'Making a code…' : 'Get a staff code'}</button>
            <p className="small" style={{ margin: 0 }}>They sign in to their own account, open <b>Door</b> and type the code. They can scan tickets for this event only. They can't see sales, refunds or guests' contact details.</p>
          </form>
        </section>
        <section style={{ flex: '1 1 320px' }} aria-labelledby="staff-h">
          <h2 id="staff-h" style={{ fontSize: 26, marginBottom: 14 }}>On the door</h2>
          {staff?.length === 0 && <div className="empty">Nobody yet. You can always scan yourself.</div>}
          <div className="stack">
            {staff?.map((p) => (
              <div key={p.id} className="waitbox">
                <div style={{ flex: '1 1 160px', minWidth: 0 }}>
                  <b>{p.name}</b>
                  <div className="small" style={{ color: 'var(--ink)' }}>{p.joined_as ? `Joined as ${p.joined_as}` : new Date(p.code_expires_at) < new Date() ? 'Code expired' : 'Code not used yet'}</div>
                </div>
                <button className="btn btn-danger btn-sm" onClick={() => remove(p)}>Remove</button>
              </div>
            ))}
          </div>
          {staff?.some((p) => p.joined_as) && <p className="small">Don't recognise a name? Remove them and make a new code.</p>}
        </section>
      </div>
    </div>
  )
}
