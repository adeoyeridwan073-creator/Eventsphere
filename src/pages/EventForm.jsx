import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api.js'
import BankForm from '../components/BankForm.jsx'
import { fromLocalInput, naira, toKobo, toLocalInput } from '../format.js'

const FIELD_NAMES = { name: 'Name', price: 'Price', quantity: 'Quantity', max_per_order: 'Max per order', sales_end: 'Sales end', sales_start: 'Sales start', description: 'Short note' }

// Django sends ticket row errors as {"1": {"quantity": ["..."]}}. Turn that into
// "Ticket 2 (VIP): Quantity: ..." so people can see which row to fix.
function readable(value, rows) {
  if (value == null) return ''
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value.map((v) => readable(v, rows)).filter(Boolean).join(' ')
  if (typeof value === 'object') {
    return Object.entries(value).map(([k, v]) => {
      const i = Number(k)
      if (rows && Number.isInteger(i)) {
        const name = rows[i]?.name?.trim()
        return `Ticket ${i + 1}${name ? ` (${name})` : ''}: ${readable(v, null)}`
      }
      return `${FIELD_NAMES[k] || k}: ${readable(v, null)}`
    }).join(' ')
  }
  return String(value)
}

// Catch the usual slips before anything is sent.
function checkTicketTypes(types) {
  const seen = new Set()
  for (const [i, t] of types.entries()) {
    const label = `Ticket ${i + 1}${t.name?.trim() ? ` (${t.name.trim()})` : ''}`
    if (!t.name?.trim()) return `${label}: give it a name, e.g. VIP.`
    const key = t.name.trim().toLowerCase()
    if (seen.has(key)) return `${label}: another ticket type already has this name.`
    seen.add(key)
    if (String(t.price ?? '').trim() === '') return `${label}: enter a price in naira, or 0 for free.`
    if (Number.isNaN(Number(String(t.price).replace(/,/g, '')))) return `${label}: the price should be a number, e.g. 15000.`
    const q = Number(t.quantity)
    if (!Number.isInteger(q) || q < 1) return `${label}: enter how many tickets of this type are for sale (at least 1).`
    if (t.sold && q < t.sold) return `${label}: ${t.sold} are already sold, so the quantity can't go below that.`
  }
  return ''
}

const POSTER_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const POSTER_MAX_MB = 5

const EMPTY = {
  title: '', summary: '', description: '', category_id: '', mode: 'in_person',
  venue_name: '', address: '', city: '', online_url: '',
  start_time: '', end_time: '', capacity: 100, agenda: [],
  ticket_types: [{ name: 'General admission', price: '0', quantity: 100, max_per_order: 10, description: '', sales_end: '' }],
}

export default function EventForm() {
  const { slug } = useParams()
  const editing = Boolean(slug)
  const navigate = useNavigate()
  const location = useLocation()
  const [f, setF] = useState(EMPTY)
  const [categories, setCategories] = useState([])
  const [errors, setErrors] = useState(location.state?.notice ? { detail: location.state.notice } : {})
  const [busy, setBusy] = useState(false)
  const [loaded, setLoaded] = useState(!editing)
  // Poster: the file picked now, what's saved already, and whether to remove the saved one
  const [posterFile, setPosterFile] = useState(null)
  const [posterPreview, setPosterPreview] = useState('')
  const [savedPoster, setSavedPoster] = useState('')
  const [removePoster, setRemovePoster] = useState(false)
  const [posterError, setPosterError] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const [payoutsReady, setPayoutsReady] = useState(true)
  const [linkedBank, setLinkedBank] = useState(null)
  const bankLinked = (d) => {
    setPayoutsReady(true)
    setLinkedBank(d.account)
    // Drop an earlier "link your bank first" message, now that it's done.
    setErrors((e) => (e.detail && /bank/i.test([].concat(e.detail).join(' ')) ? { ...e, detail: undefined } : e))
  }
  const fileInput = useRef(null)

  useEffect(() => () => { if (posterPreview) URL.revokeObjectURL(posterPreview) }, [posterPreview])

  const pickPoster = (file) => {
    setPosterError('')
    if (!file) return
    if (!POSTER_TYPES.includes(file.type)) return setPosterError('Use a JPG, PNG or WebP image.')
    if (file.size > POSTER_MAX_MB * 1024 * 1024) return setPosterError(`The poster must be ${POSTER_MAX_MB} MB or smaller.`)
    setPosterFile(file)
    setPosterPreview(URL.createObjectURL(file))
    setRemovePoster(false)
  }
  const clearPoster = () => {
    setPosterFile(null); setPosterPreview(''); setPosterError('')
    if (savedPoster) setRemovePoster(true)
    if (fileInput.current) fileInput.current.value = ''
  }
  const shownPoster = posterPreview || (!removePoster && savedPoster) || ''

  useEffect(() => { api('/categories/', { auth: false }).then(setCategories).catch(() => {}) }, [])
  useEffect(() => { api('/payouts/account/').then((d) => setPayoutsReady(!!d.account)).catch(() => {}) }, [])
  useEffect(() => {
    if (!editing) return
    api(`/events/${slug}/`).then((ev) => {
      setF({
        ...EMPTY, ...ev,
        category_id: ev.category?.id || '',
        start_time: toLocalInput(ev.start_time, ev.timezone),
        end_time: toLocalInput(ev.end_time, ev.timezone),
        agenda: ev.agenda || [],
        ticket_types: (ev.ticket_types || []).map((t) => ({ ...t, price: String(t.price / 100), sales_end: toLocalInput(t.sales_end, ev.timezone) })),
      })
      setSavedPoster(ev.poster || '')
      setLoaded(true)
    }).catch((e) => setErrors({ detail: e.message }))
  }, [slug, editing])

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const setType = (i, k, v) => setF({ ...f, ticket_types: f.ticket_types.map((t, j) => (j === i ? { ...t, [k]: v } : t)) })
  const addType = () => setF({ ...f, ticket_types: [...f.ticket_types, { name: '', price: '', quantity: '', max_per_order: 10, description: '', sales_end: '' }] })
  const removeType = (i) => setF({ ...f, ticket_types: f.ticket_types.filter((_, j) => j !== i) })
  const setAgenda = (i, k, v) => setF({ ...f, agenda: f.agenda.map((a, j) => (j === i ? { ...a, [k]: v } : a)) })

  const save = async (submitAfter) => {
    const problem = checkTicketTypes(f.ticket_types)
    if (problem) { setErrors({ ticket_types: problem }); return }
    setBusy(true); setErrors({})
    const body = {
      title: f.title, summary: f.summary, description: f.description,
      category_id: f.category_id || null, mode: f.mode,
      venue_name: f.mode === 'in_person' ? f.venue_name : '', address: f.mode === 'in_person' ? f.address : '',
      city: f.mode === 'in_person' ? f.city : '', online_url: f.mode === 'online' ? f.online_url : '',
      start_time: fromLocalInput(f.start_time, f.timezone), end_time: fromLocalInput(f.end_time, f.timezone),
      capacity: Number(f.capacity),
      agenda: f.agenda.filter((a) => a.time.trim() && a.title.trim()),
      ticket_types: f.ticket_types.map((t) => ({
        ...(t.id ? { id: t.id } : {}),
        name: t.name.trim(), description: (t.description || '').trim(),
        price: toKobo(t.price), quantity: Number(t.quantity), max_per_order: Number(t.max_per_order) || 10,
        sales_start: t.sales_start || null, sales_end: fromLocalInput(t.sales_end, f.timezone),
      })),
    }
    try {
      const ev = editing
        ? await api(`/events/${slug}/`, { method: 'PATCH', body })
        : await api('/events/', { method: 'POST', body })
      // Upload or remove the poster after the event itself is saved.
      if (posterFile) {
        const form = new FormData()
        form.append('poster', posterFile)
        try {
          await api(`/events/${ev.slug}/poster/`, { method: 'POST', body: form })
        } catch (e) {
          const msg = [].concat(e.data?.poster || e.message).join(' ')
          const notice = `Your event was saved, but the poster wasn't: ${msg}`
          // A new event now exists, so carry on editing it rather than creating it twice.
          if (!editing) return navigate(`/organizer/events/${ev.slug}/edit`, { replace: true, state: { notice } })
          setPosterError(msg)
          throw Object.assign(new Error(notice), { data: null })
        }
      } else if (removePoster) {
        await api(`/events/${ev.slug}/poster/`, { method: 'DELETE' })
      }
      if (submitAfter) {
        try {
          await api(`/events/${ev.slug}/submit/`, { method: 'POST' })
        } catch (e) {
          // The event itself is saved. Keep working on that copy, so trying again never makes a duplicate.
          const why = [].concat(e.data || e.message).filter((x) => typeof x === 'string').join(' ') || e.message
          const notice = `Saved as a draft, but not submitted yet: ${why}`
          if (!editing) return navigate(`/organizer/events/${ev.slug}/edit`, { replace: true, state: { notice } })
          throw Object.assign(new Error(notice), { data: null })
        }
      }
      navigate('/organizer')
    } catch (e) {
      setErrors(e.data && typeof e.data === 'object' && !Array.isArray(e.data) ? e.data : { detail: e.message })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally { setBusy(false) }
  }

  const err = (k) => errors[k] && <span className="field-error">{readable(errors[k], k === 'ticket_types' ? f.ticket_types : null)}</span>
  if (!loaded) return <div className="spinner">Loading…</div>
  const canSubmit = !editing || ['draft', 'rejected'].includes(f.status)

  return (
    <div className="wrap" style={{ maxWidth: 820, paddingBottom: 64 }}>
      <div className="page-head">
        <h1>{editing ? 'Edit event' : 'Create an event'}</h1>
        <Link to="/organizer" className="btn btn-ghost">Back to dashboard</Link>
      </div>
      {f.status === 'rejected' && f.review_note && <div className="alert alert-err" style={{ marginBottom: 16 }}>Admin note: {f.review_note}</div>}
      {(errors.detail || errors.non_field_errors) && <div className="alert alert-err" role="alert" style={{ marginBottom: 16 }}>{[].concat(errors.detail || errors.non_field_errors).join(' ')}</div>}

      <form className="form-card stack" onSubmit={(e) => { e.preventDefault(); save(false) }}>
        <label className="field">Event name<input required maxLength={160} value={f.title} onChange={set('title')} />{err('title')}</label>
        <label className="field">One-line summary<input maxLength={240} value={f.summary} onChange={set('summary')} placeholder="Shown on the event card and banner" />{err('summary')}</label>
        <div className="row">
          <label className="field">Category
            <select required value={f.category_id} onChange={set('category_id')}>
              <option value="">Choose a category</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="field">Capacity<input type="number" min={1} required value={f.capacity} onChange={set('capacity')} />{err('capacity')}</label>
        </div>
        <div className="row">
          <label className="field">Starts<input type="datetime-local" required value={f.start_time} onChange={set('start_time')} />{err('start_time')}</label>
          <label className="field">Ends<input type="datetime-local" required value={f.end_time} onChange={set('end_time')} />{err('end_time')}</label>
        </div>
        <span className="hint">{!f.timezone || f.timezone === 'Africa/Lagos' ? 'Times are Nigerian time (WAT), wherever you are.' : `Times are in the event's time zone (${f.timezone}).`}</span>

        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="field" style={{ marginBottom: 8 }}>Where</legend>
          <div className="segmented">
            <label><input type="radio" name="mode" value="in_person" checked={f.mode === 'in_person'} onChange={set('mode')} /> In person</label>
            <label><input type="radio" name="mode" value="online" checked={f.mode === 'online'} onChange={set('mode')} /> Online</label>
          </div>
        </fieldset>
        {f.mode === 'in_person' ? (
          <>
            <label className="field">Venue name<input value={f.venue_name} onChange={set('venue_name')} />{err('venue_name')}</label>
            <div className="row">
              <label className="field">Address<input value={f.address} onChange={set('address')} /></label>
              <label className="field">City<input value={f.city} onChange={set('city')} /></label>
            </div>
          </>
        ) : (
          <label className="field">Meeting link<input type="url" value={f.online_url} onChange={set('online_url')} placeholder="https://" />
            <span className="hint">Only people who register can see it.</span>{err('online_url')}</label>
        )}

        <div className="field">Event poster <span className="hint">Shown as the background of your event card and on the event page. JPG, PNG or WebP, up to {POSTER_MAX_MB} MB, at least 400 × 400 px. A tall or square image works best.</span>
          <div
            className={`dropzone${dragOver ? ' over' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => { e.preventDefault(); setDragOver(false); pickPoster(e.dataTransfer.files?.[0]) }}
          >
            <div className="dropzone-preview" style={shownPoster ? { backgroundImage: `url(${shownPoster})` } : undefined}>
              {!shownPoster && 'No poster yet'}
            </div>
            <div className="stack" style={{ gap: 8, flex: '1 1 200px' }}>
              <span style={{ fontWeight: 400 }}>{posterFile ? posterFile.name : shownPoster ? 'Current poster' : 'Drag an image here, or'}</span>
              <div className="actions">
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => fileInput.current?.click()}>{shownPoster ? 'Replace poster' : 'Choose a file'}</button>
                {shownPoster && <button type="button" className="btn btn-danger btn-sm" onClick={clearPoster}>Remove</button>}
              </div>
              <input ref={fileInput} type="file" accept={POSTER_TYPES.join(',')} className="sr-only" aria-label="Event poster" onChange={(e) => pickPoster(e.target.files?.[0])} />
              {removePoster && <span className="hint">The poster will be removed when you save.</span>}
            </div>
          </div>
          {posterError && <span className="field-error" role="alert">{posterError}</span>}
        </div>

        <label className="field">Description<textarea value={f.description} onChange={set('description')} placeholder="What will people do, learn or see?" /></label>

        <div className="field">Tickets <span className="hint">Prices in naira (₦). Use 0 for a free ticket. Each type can sell up to its own quantity, and all types together up to the event capacity.</span>
          {!payoutsReady && f.ticket_types.some((t) => Number(t.price) > 0) && (
            <div className="bank-prompt stack">
              <p style={{ margin: 0 }}>
                <b>Paid tickets need a bank account.</b> Ticket money goes straight to it, so link it here before you submit. You can also save a draft now and link it later.
              </p>
              <BankForm inline title="Link your bank account" onLinked={bankLinked} />
            </div>
          )}
          {linkedBank && (
            <div className="alert alert-ok" role="status" style={{ textTransform: 'none', letterSpacing: 0 }}>
              Bank linked: {linkedBank.bank_name} •••• {linkedBank.account_last4}. Paid tickets can go on sale once this event is approved.
            </div>
          )}
          <div className="stack" style={{ gap: 10 }}>
            {f.ticket_types.map((t, i) => (
              <div key={t.id || `new-${i}`} className="type-editor">
                <div className="row" style={{ gap: 10 }}>
                  <label className="field" style={{ flex: '2 1 180px' }}>Name<input required value={t.name} onChange={(e) => setType(i, 'name', e.target.value)} placeholder="Regular" /></label>
                  <label className="field" style={{ flex: '1 1 120px' }}>Price (₦)<input required inputMode="decimal" value={t.price} disabled={!!t.sold} onChange={(e) => setType(i, 'price', e.target.value)} placeholder="5000" /></label>
                  <label className="field" style={{ flex: '1 1 100px' }}>Quantity<input required type="number" min={t.sold || 1} value={t.quantity} onChange={(e) => setType(i, 'quantity', e.target.value)} /></label>
                  <label className="field" style={{ flex: '1 1 100px' }}>Max per order<input type="number" min={1} value={t.max_per_order} onChange={(e) => setType(i, 'max_per_order', e.target.value)} /></label>
                </div>
                <div className="row" style={{ gap: 10, alignItems: 'flex-end' }}>
                  <label className="field" style={{ flex: '2 1 220px' }}>Short note <span className="hint">Optional, e.g. "Includes a drink"</span><input value={t.description || ''} onChange={(e) => setType(i, 'description', e.target.value)} /></label>
                  <label className="field" style={{ flex: '1 1 180px' }}>Sales end <span className="hint">Optional</span><input type="datetime-local" value={t.sales_end || ''} onChange={(e) => setType(i, 'sales_end', e.target.value)} /></label>
                  {f.ticket_types.length > 1 && !t.sold && (
                    <button type="button" className="btn btn-ghost btn-sm" style={{ flex: '0 0 auto', marginBottom: 4 }} onClick={() => removeType(i)}>Remove</button>
                  )}
                </div>
                <div className="small">
                  {toKobo(t.price) ? naira(toKobo(t.price)) : 'Free'}{t.sold ? ` · ${t.sold} sold, so the price is locked` : ''}
                </div>
              </div>
            ))}
            <button type="button" className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }} onClick={addType}>Add a ticket type</button>
          </div>
          {err('ticket_types')}
        </div>

        <div className="field">Agenda <span className="hint">Optional</span>
          <div className="stack" style={{ gap: 8 }}>
            {f.agenda.map((a, i) => (
              <div key={i} className="row" style={{ gap: 8, alignItems: 'center' }}>
                <input aria-label="Time" placeholder="9:00 AM" value={a.time} onChange={(e) => setAgenda(i, 'time', e.target.value)} style={{ flex: '0 1 140px' }} />
                <input aria-label="What happens" placeholder="Welcome and coffee" value={a.title} onChange={(e) => setAgenda(i, 'title', e.target.value)} />
                <button type="button" className="btn btn-ghost btn-sm" style={{ flex: '0 0 auto' }} onClick={() => setF({ ...f, agenda: f.agenda.filter((_, j) => j !== i) })}>Remove</button>
              </div>
            ))}
            <button type="button" className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setF({ ...f, agenda: [...f.agenda, { time: '', title: '' }] })}>Add agenda item</button>
          </div>
          {err('agenda')}
        </div>

        <div className="actions" style={{ justifyContent: 'flex-end', marginTop: 8 }}>
          <button type="submit" className="btn btn-ghost" disabled={busy}>{editing ? 'Save changes' : 'Save as draft'}</button>
          {canSubmit && (
            <button type="button" className="btn btn-primary" disabled={busy} onClick={(e) => { if (e.currentTarget.form.reportValidity()) save(true) }}>
              {busy ? 'Saving…' : 'Save and submit for approval'}
            </button>
          )}
        </div>
      </form>
    </div>
  )
}
