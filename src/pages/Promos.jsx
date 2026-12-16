import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api.js'
import { fmtDate, fmtTime, naira, toKobo } from '../format.js'

const EMPTY = { code: '', kind: 'percent', value: '', ticket_types: [], max_uses: '', ends_at: '' }

// Turn a <input type="datetime-local"> value into an ISO time (the browser's own time zone).
const fromLocal = (v) => (v ? new Date(v).toISOString() : null)

export default function Promos() {
  const { slug } = useParams()
  const [event, setEvent] = useState(null)
  const [codes, setCodes] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = () => api(`/promos/?event=${slug}`).then(setCodes).catch((e) => setMsg({ type: 'err', text: e.message }))
  useEffect(() => {
    api(`/events/${slug}/`).then(setEvent).catch((e) => setMsg({ type: 'err', text: e.message }))
    load()
  }, [slug]) // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const toggleType = (id) => setForm({ ...form, ticket_types: form.ticket_types.includes(id) ? form.ticket_types.filter((x) => x !== id) : [...form.ticket_types, id] })

  const create = async (e) => {
    e.preventDefault()
    setBusy(true); setErrors({}); setMsg(null)
    try {
      const body = {
        event: slug,
        code: form.code.trim(),
        kind: form.kind,
        value: form.kind === 'fixed' ? toKobo(form.value) : Number(form.value),
        ticket_types: form.ticket_types,
        max_uses: form.max_uses === '' ? null : Number(form.max_uses),
        ends_at: fromLocal(form.ends_at),
      }
      const made = await api('/promos/', { method: 'POST', body })
      setMsg({ type: 'ok', text: `${made.code} is live: ${made.label}.` })
      setForm(EMPTY)
      load()
    } catch (err) {
      setErrors(err.data && typeof err.data === 'object' ? err.data : {})
      setMsg({ type: 'err', text: err.message })
    }
    setBusy(false)
  }

  const toggle = async (p) => {
    try { await api(`/promos/${p.id}/`, { method: 'PATCH', body: { active: !p.active } }); load() }
    catch (e) { setMsg({ type: 'err', text: e.message }) }
  }
  const remove = async (p) => {
    try { await api(`/promos/${p.id}/`, { method: 'DELETE' }); load() }
    catch (e) { setMsg({ type: 'err', text: e.message }) }
  }

  const types = event?.ticket_types?.filter((t) => t.price > 0) || []
  const tz = event?.timezone
  const err = (k) => errors[k] && <span className="field-error">{[].concat(errors[k]).join(' ')}</span>

  return (
    <div className="wrap" style={{ paddingBottom: 64 }}>
      <div className="page-head">
        <div>
          <h1>Promo codes</h1>
          {event && <p className="small" style={{ margin: '4px 0 0' }}><Link to={`/events/${slug}`}>{event.title}</Link> · {fmtDate(event.start_time, {}, tz)}</p>}
        </div>
        <Link to="/organizer" className="btn btn-ghost">Back to dashboard</Link>
      </div>

      {msg && <div className={`alert alert-${msg.type}`} role="status" style={{ marginBottom: 20 }}>{msg.text}</div>}

      <div className="promo-grid">
        <form className="form-card stack" onSubmit={create} aria-labelledby="new-code">
          <h2 id="new-code" style={{ fontSize: 28 }}>New code</h2>
          <label className="field">Code
            <input value={form.code} onChange={set('code')} placeholder="EARLY20" required autoCapitalize="characters" style={{ textTransform: 'uppercase', fontWeight: 800, letterSpacing: '0.06em' }} />
            <span className="hint">Letters, numbers, - or _. Customers can type it in any case.</span>
            {err('code')}
          </label>
          <div className="field">Discount
            <div className="segmented">
              <label><input type="radio" name="kind" value="percent" checked={form.kind === 'percent'} onChange={set('kind')} /> % off</label>
              <label><input type="radio" name="kind" value="fixed" checked={form.kind === 'fixed'} onChange={set('kind')} /> ₦ off</label>
            </div>
          </div>
          <label className="field">{form.kind === 'percent' ? 'Percent off' : 'Naira off per order'}
            <input type="number" min="1" max={form.kind === 'percent' ? 100 : undefined} step={form.kind === 'percent' ? 1 : 'any'} value={form.value} onChange={set('value')} required placeholder={form.kind === 'percent' ? '20' : '5000'} />
            {err('value')}
          </label>
          {types.length > 1 && (
            <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
              <legend style={{ padding: 0, marginBottom: 6 }}>Works on</legend>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {types.map((t) => (
                  <label key={t.id} className={`chip-check${form.ticket_types.includes(t.id) ? ' on' : ''}`}>
                    <input type="checkbox" checked={form.ticket_types.includes(t.id)} onChange={() => toggleType(t.id)} /> {t.name}
                  </label>
                ))}
              </div>
              <span className="hint">Leave all unticked to use it on every paid ticket.</span>
              {err('ticket_types')}
            </fieldset>
          )}
          <div className="row">
            <label className="field">Max uses
              <input type="number" min="1" value={form.max_uses} onChange={set('max_uses')} placeholder="No limit" />
              <span className="hint">Orders, not tickets.</span>
              {err('max_uses')}
            </label>
            <label className="field">Ends
              <input type="datetime-local" value={form.ends_at} onChange={set('ends_at')} />
              {err('ends_at')}
            </label>
          </div>
          <button className="btn btn-primary btn-big" disabled={busy}>{busy ? 'Saving…' : 'Create code'}</button>
        </form>

        <section aria-labelledby="codes-h" style={{ minWidth: 0 }}>
          <h2 id="codes-h" style={{ fontSize: 28, marginBottom: 14 }}>Codes</h2>
          {!codes && <div className="spinner">Loading…</div>}
          {codes?.length === 0 && <div className="empty">No codes yet. Make one to reward early birds or partners.</div>}
          <div className="stack" style={{ gap: 14 }}>
            {codes?.map((p) => (
              <article key={p.id} className={`coupon${p.active ? '' : ' off'}`}>
                <div className="coupon-main">
                  <div className="coupon-code">{p.code}</div>
                  <div className="coupon-label">{p.label}</div>
                  <div className="small" style={{ color: 'inherit' }}>
                    {p.ticket_types.length ? `On ${event?.ticket_types.filter((t) => p.ticket_types.includes(t.id)).map((t) => t.name).join(', ')}` : 'On every paid ticket'}
                    {p.ends_at ? ` · ends ${fmtDate(p.ends_at, { year: undefined }, tz)} ${fmtTime(p.ends_at, tz)}` : ''}
                  </div>
                </div>
                <div className="coupon-side">
                  <div className="coupon-uses"><strong>{p.uses}</strong><small>{p.max_uses ? `of ${p.max_uses} used` : 'used'}</small></div>
                  <div className="actions">
                    <button className="btn btn-sm" onClick={() => toggle(p)}>{p.active ? 'Turn off' : 'Turn on'}</button>
                    {p.uses === 0 && <button className="btn btn-danger btn-sm" onClick={() => remove(p)} aria-label={`Delete ${p.code}`}>Delete</button>}
                  </div>
                </div>
              </article>
            ))}
          </div>
          {codes?.some((p) => p.kind === 'fixed') && <p className="small" style={{ marginTop: 14 }}>A ₦ code comes off once per order (for example {naira(500000)} off the whole order), never below free.</p>}
        </section>
      </div>
    </div>
  )
}
