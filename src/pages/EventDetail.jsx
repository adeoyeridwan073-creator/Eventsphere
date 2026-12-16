import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { fmtDate, fmtTime, monthDay, naira, priceLabel, STATUS_LABEL, tzName } from '../format.js'
import { SlamTitle, SpinBadge, Tapes } from '../components/Poster.jsx'
import NotFound from './NotFound.jsx'

export default function EventDetail() {
  const { slug } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [event, setEvent] = useState(null)
  const [missing, setMissing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const [qty, setQty] = useState({})
  const [wait, setWait] = useState(null) // { mine, waiting } from the waitlist endpoint
  const [promoOpen, setPromoOpen] = useState(false)
  const [promoText, setPromoText] = useState('')
  const [promoCode, setPromoCode] = useState('') // the code that's been applied
  const [promoErr, setPromoErr] = useState('')
  const [quote, setQuote] = useState(null)

  const load = () => {
    api(`/events/${slug}/`)
      .then(setEvent)
      .catch((e) => (e.status === 404 ? setMissing(true) : setMsg({ type: 'err', text: e.message })))
    if (user) api(`/events/${slug}/waitlist/`).then(setWait).catch(() => setWait(null))
    else setWait(null)
  }

  useEffect(() => { load() }, [slug, user]) // eslint-disable-line react-hooks/exhaustive-deps

  // With a promo applied, ask the server what the order would cost (it checks again at checkout).
  const items = (event?.ticket_types || []).filter((t) => qty[t.id]).map((t) => ({ ticket_type: t.id, quantity: qty[t.id] }))
  const itemsKey = JSON.stringify(items)
  useEffect(() => {
    if (!promoCode || !items.length) { setQuote(null); return }
    let stale = false
    api(`/events/${slug}/quote/`, { method: 'POST', body: { items, promo_code: promoCode }, auth: false })
      .then((q) => { if (!stale) { setQuote(q); setPromoErr('') } })
      .catch((e) => { if (!stale) { setQuote(null); setPromoErr(e.message) } })
    return () => { stale = true }
  }, [promoCode, itemsKey]) // eslint-disable-line react-hooks/exhaustive-deps

  if (missing) return <NotFound />
  if (!event) return <div className="spinner">Loading…</div>

  const types = event.ticket_types || []
  const mine = wait?.mine
  const offer = mine?.status === 'offered' && mine.offer_is_live ? mine : null
  // Seats held for you from the waitlist count as taken in `remaining`, but they're yours to book.
  const canHave = (t) => t.remaining + (offer && offer.ticket_type_id === t.id ? offer.quantity : 0)
  const spotsLeft = event.spots_left + (offer ? offer.quantity : 0)
  const qtyOf = (id) => qty[id] || 0
  const setQtyOf = (t, n) => setQty({ ...qty, [t.id]: Math.max(0, Math.min(n, t.max_per_order, canHave(t))) })
  const seats = types.reduce((n, t) => n + qtyOf(t.id), 0)
  const subtotal = types.reduce((n, t) => n + qtyOf(t.id) * t.price, 0)
  const discount = quote && promoCode ? quote.discount : 0
  const total = subtotal - discount
  const soldOutTypes = types.filter((t) => t.on_sale && canHave(t) === 0 && (t.price === 0 || event.paid_sales_ready))

  const applyPromo = (e) => {
    e.preventDefault()
    const code = promoText.trim()
    setPromoErr('')
    if (!code) return setPromoCode('')
    if (!seats) { setPromoErr('Choose your tickets first, then apply the code.') }
    setPromoCode(code.toUpperCase())
  }

  const joinWaitlist = async (ticketType, quantity) => {
    if (!user) return navigate(`/login?next=/events/${slug}`)
    setBusy(true); setMsg(null)
    try {
      await api(`/events/${slug}/waitlist/`, { method: 'POST', body: { ticket_type: ticketType, quantity } })
      setMsg({ type: 'ok', text: "You're on the waitlist. We'll email you if seats come free." })
      load()
    } catch (e) { setMsg({ type: 'err', text: e.message }) }
    setBusy(false)
  }

  const leaveWaitlist = async () => {
    setBusy(true)
    try { await api(`/events/${slug}/waitlist/`, { method: 'DELETE' }); setMsg({ type: 'ok', text: 'You left the waitlist.' }); load() }
    catch (e) { setMsg({ type: 'err', text: e.message }) }
    setBusy(false)
  }

  const checkout = async () => {
    if (!user) return navigate(`/login?next=/events/${slug}`)
    if (!seats) return setMsg({ type: 'err', text: 'Choose at least one ticket.' })
    setBusy(true); setMsg(null)
    try {
      const order = await api(`/events/${slug}/checkout/`, { method: 'POST', body: { items, promo_code: promoCode && quote ? promoCode : '' } })
      if (order.authorization_url) {
        // Paid: go to Paystack. They send the customer back to /checkout/complete?reference=...
        window.location.assign(order.authorization_url)
        return
      }
      navigate(`/checkout/complete?reference=${order.reference}`)
    } catch (e) {
      setMsg({ type: 'err', text: e.message })
      setBusy(false)
      load()
    }
  }

  const filled = event.capacity ? Math.round((event.registered_count / event.capacity) * 100) : 0
  const ended = new Date(event.end_time) < new Date()
  const open = event.status === 'published' && !ended

  const tz = event.timezone
  const { mon, day } = monthDay(event.start_time, tz)
  const where = event.mode === 'online' ? 'Online' : event.venue_name
  const prices = types.map((t) => t.price)
  const priceText = prices.length ? priceLabel(Math.min(...prices), Math.max(...prices)) : 'Free'
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([event.venue_name, event.address, event.city].filter(Boolean).join(', '))}`

  return (
    <>
      <section className="event-hero">
        <div className="halftone" aria-hidden="true" style={{ width: '60%' }} />
        <div className="wrap">
          <div className="event-hero-text">
            <span className="tag rise">{[event.category?.name, event.mode === 'online' ? 'Online' : event.city].filter(Boolean).join(' · ')}</span>
            <h1><SlamTitle text={event.title} highlightLast /></h1>
            {event.summary && <p className="rise" style={{ animationDelay: '.45s' }}>{event.summary}</p>}
          </div>
          <div className="event-hero-side">
            {event.poster && <div className="event-poster" role="img" aria-label={`Poster for ${event.title}`} style={{ backgroundImage: `url(${event.poster})` }} />}
            <div className="stub" aria-hidden="true">
              <div className="stub-head">Admit one</div>
              <div className="stub-date"><b>{mon}</b><strong>{day}</strong><span>{fmtDate(event.start_time, { weekday: 'long', month: undefined, day: undefined, year: undefined }, tz)} · {fmtTime(event.start_time, tz)}</span></div>
              <div className="stub-foot">{priceText}</div>
            </div>
            <div className="hide-sm" style={{ position: 'absolute', left: -64, bottom: -56 }}><SpinBadge text={`${where.toUpperCase().slice(0, 18)} ✺ `} id="event-badge" /></div>
          </div>
        </div>
      </section>

      <section className="wrap" style={{ paddingBottom: 12 }}>
        {event.status !== 'published' && (
          <div className={`alert ${event.status === 'cancelled' || event.status === 'rejected' ? 'alert-err' : 'alert-info'}`} style={{ marginBottom: 18 }}>
            Status: {STATUS_LABEL[event.status]}{event.review_note ? `. Admin note: ${event.review_note}` : ''}
          </div>
        )}
        <div className="factbar">
          <div><small>Date</small><strong>{fmtDate(event.start_time, { year: undefined }, tz)}</strong></div>
          <div style={{ animationDelay: '.1s' }}><small>Time ({tzName(event.start_time, tz)})</small><strong>{fmtTime(event.start_time, tz)} – {fmtTime(event.end_time, tz)}</strong></div>
          <div style={{ animationDelay: '.2s' }}>
            <small>{event.mode === 'online' ? 'Where' : 'Venue'}</small>
            {event.mode === 'online' ? (
              <>
                <strong>Online</strong>
                {event.online_url ? <a href={event.online_url} target="_blank" rel="noreferrer">Join link</a> : <span className="small">Link shared after you book</span>}
              </>
            ) : (
              <>
                <strong>{event.venue_name || event.city}</strong>
                <span className="small">{[event.address, event.city].filter(Boolean).join(', ')}</span>{' '}
                {(event.address || event.city) && <a href={mapUrl} target="_blank" rel="noreferrer">View map</a>}
              </>
            )}
          </div>
          <div style={{ animationDelay: '.3s' }}><small>Seats left</small><strong>{event.spots_left} of {event.capacity}</strong></div>
        </div>
        {open && <Countdown to={event.start_time} />}
      </section>

      <Tapes
        top={[fmtDate(event.start_time, { year: undefined }, tz), where, event.city, `${event.capacity} seats`].filter(Boolean)}
        bottom={[event.category?.name, priceText, ...types.map((t) => t.name), 'Book in a minute'].filter(Boolean)}
      />

      <div className="wrap">
        <div className="event-layout">
          <div className="event-main">
            {event.description && (
              <div className="reveal">
                <h2>About this event</h2>
                <p className="prose">{event.description}</p>
              </div>
            )}

            {event.agenda?.length > 0 && (
              <div className="reveal">
                <h2>The lineup</h2>
                <ol className="agenda">
                  {event.agenda.map((a, i) => <li key={i}><span className="t">{a.time}</span><span>{a.title}</span></li>)}
                </ol>
              </div>
            )}

            <div className="reveal">
              <h2>Hosted by</h2>
              <div className="organizer-card">
                <span className="avatar" aria-hidden="true">{event.organizer.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span>
                <div><div className="panel-value" style={{ textTransform: 'uppercase' }}>{event.organizer.name}</div><div className="small">Organizer</div></div>
              </div>
            </div>
          </div>

          <aside className="event-side" aria-label="Tickets">
            <div className="box">
              <h2>{event.is_registered ? "You're going" : 'Tickets'}</h2>
              <div>
                <div className="meter" aria-hidden="true"><span style={{ width: `${Math.min(filled, 100)}%` }} /></div>
                <div className="small" style={{ marginTop: 6 }}>{event.registered_count} going · {spotsLeft} of {event.capacity} spots left</div>
              </div>

              {event.is_owner ? (
                <>
                  {!event.paid_sales_ready && types.some((t) => t.price > 0) && (
                    <div className="alert alert-err">Your paid tickets aren't on sale: <Link to="/organizer/payouts">link your bank account</Link> so buyers can pay you.</div>
                  )}
                  <div className="stack" style={{ gap: 8 }}>
                    {types.map((t) => (
                      <div key={t.id} className="ticket-row" style={{ justifyContent: 'space-between' }}>
                        <span><span className="name">{t.name}</span> · {t.price ? naira(t.price) : 'Free'}</span><span className="small">{t.sold} sold of {t.quantity}</span>
                      </div>
                    ))}
                  </div>
                  <Link className="btn btn-primary btn-block" to={`/organizer/events/${event.slug}/edit`}>Edit event</Link>
                  {event.status === 'published' && <Link className="btn btn-dark btn-block" to={`/organizer/events/${event.slug}/checkin`}>Open door check-in</Link>}
                  <Link className="btn btn-ghost btn-block" to={`/organizer/events/${event.slug}/promos`}>Promo codes</Link>
                  <Link className="btn btn-ghost btn-block" to={`/organizer/events/${event.slug}/attendees`}>See attendees</Link>
                </>
              ) : (
                <>
                  {offer && (
                    <div className="offer-banner" role="status">
                      <b>Seats held for you</b>
                      <span>{offer.quantity} × {offer.ticket_type} until {fmtTime(offer.offer_expires_at, tz)} {tzName(offer.offer_expires_at, tz)}, {fmtDate(offer.offer_expires_at, { year: undefined }, tz)}. Book them before then or they go to the next person.</span>
                    </div>
                  )}
                  {types.map((t) => {
                    const n = qtyOf(t.id)
                    const max = canHave(t)
                    const waitingOnBank = t.price > 0 && !event.paid_sales_ready
                    const soldOut = max === 0
                    return (
                      <div key={t.id} className={`ticket-row${n ? ' picked' : ''}`}>
                        <div style={{ flex: '1 1 auto', minWidth: 0 }}>
                          <div className="name">{t.name}</div>
                          <div className="small" style={{ color: 'var(--ink)' }}>
                            <b>{t.price ? naira(t.price) : 'Free'}</b>
                            {t.description ? ` · ${t.description}` : ''}
                            {waitingOnBank ? ' · Not on sale yet' : !t.on_sale ? ' · Not on sale' : soldOut ? ' · Sold out' : max <= 10 ? ` · ${max} left` : ''}
                          </div>
                        </div>
                        <div className="stepper">
                          <button type="button" aria-label={`One fewer ${t.name}`} onClick={() => setQtyOf(t, n - 1)} disabled={!n}>−</button>
                          <span aria-live="polite">{n}</span>
                          <button type="button" aria-label={`One more ${t.name}`} onClick={() => setQtyOf(t, n + 1)} disabled={!open || !t.on_sale || waitingOnBank || soldOut || n >= Math.min(t.max_per_order, max)}>+</button>
                        </div>
                      </div>
                    )
                  })}

                  {open && types.some((t) => t.price > 0) && (
                    promoOpen || promoCode ? (
                      <form className="promo" onSubmit={applyPromo}>
                        <label className="field" style={{ flex: '1 1 auto' }}>
                          <span>Promo code</span>
                          <input value={promoText} onChange={(e) => setPromoText(e.target.value)} placeholder="EARLY20" autoCapitalize="characters" autoComplete="off" />
                        </label>
                        <button type="submit" className="btn btn-sm">{promoCode && promoText.trim().toUpperCase() === promoCode ? 'Applied' : 'Apply'}</button>
                        {promoCode && <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setPromoCode(''); setPromoText(''); setPromoErr('') }}>Remove</button>}
                        {promoErr && <div className="field-error" role="alert" style={{ flexBasis: '100%' }}>{promoErr}</div>}
                      </form>
                    ) : (
                      <button type="button" className="linkish" onClick={() => setPromoOpen(true)}>Have a promo code?</button>
                    )
                  )}

                  <div className="totals">
                    {discount > 0 && (
                      <>
                        <div><span>Subtotal</span><span>{naira(subtotal)}</span></div>
                        <div className="promo-line"><span>{quote.promo.code} · {quote.promo.label}</span><span>−{naira(discount)}</span></div>
                      </>
                    )}
                    <div className="total-row">
                      <span>Total</span>
                      <strong>{seats ? (total ? naira(total) : 'Free') : '—'}</strong>
                    </div>
                  </div>

                  {msg && <div className={`alert alert-${msg.type}`} role="status">{msg.text}</div>}

                  <button className="btn btn-primary btn-block btn-big" onClick={checkout}
                    disabled={busy || !open || spotsLeft === 0}>
                    {!open ? (ended ? 'This event has ended' : 'Tickets not on sale')
                      : spotsLeft === 0 ? 'Sold out'
                      : busy ? (total ? 'Going to payment…' : 'Getting your tickets…')
                      : !user ? 'Sign in to get tickets'
                      : !seats ? 'Choose tickets'
                      : total ? `Pay ${naira(total)}`
                      : `Get ${seats} free ticket${seats > 1 ? 's' : ''}`}
                  </button>
                  {!event.paid_sales_ready && types.some((t) => t.price > 0) && (
                    <p className="small center" style={{ margin: 0 }}>Paid tickets go on sale once the organizer finishes setting up payments.</p>
                  )}
                  {total > 0 && <p className="small center" style={{ margin: 0 }}>Secure payment by Paystack: card, bank transfer or USSD. Your seats are held for 15 minutes while you pay.</p>}

                  {open && mine?.status === 'waiting' && (
                    <div className="waitbox">
                      <div className="waitbox-pos"><small>Waitlist</small><strong>#{mine.position}</strong></div>
                      <div style={{ flex: '1 1 auto' }}>
                        <b>You're in line for {mine.quantity} × {mine.ticket_type}.</b>
                        <div className="small" style={{ color: 'var(--ink)' }}>If seats come free we'll hold them for you and email you.</div>
                      </div>
                      <button className="btn btn-ghost btn-sm" onClick={leaveWaitlist} disabled={busy}>Leave</button>
                    </div>
                  )}
                  {open && !mine && soldOutTypes.length > 0 && (
                    <JoinWaitlist types={soldOutTypes} busy={busy} onJoin={joinWaitlist} signedIn={!!user} waiting={wait?.waiting} />
                  )}
                  {event.is_registered && <Link className="btn btn-dark btn-block" to="/tickets">View my tickets</Link>}
                </>
              )}
            </div>
          </aside>
        </div>
      </div>
    </>
  )
}

// Shown when a ticket type is sold out and you're not already in line.
function JoinWaitlist({ types, busy, onJoin, signedIn, waiting }) {
  const [typeId, setTypeId] = useState(types[0].id)
  const [n, setN] = useState(1)
  const t = types.find((x) => x.id === Number(typeId)) || types[0]
  return (
    <div className="waitbox join">
      <div style={{ flexBasis: '100%' }}>
        <b>Sold out? Join the waitlist.</b>
        <div className="small" style={{ color: 'var(--ink)' }}>
          If seats come free, we hold them for you and email you.{waiting ? ` ${waiting} ${waiting === 1 ? 'person is' : 'people are'} waiting.` : ''}
        </div>
      </div>
      {types.length > 1 && (
        <label className="field" style={{ flex: '1 1 140px' }}>
          <span>Ticket</span>
          <select value={typeId} onChange={(e) => setTypeId(e.target.value)}>{types.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
        </label>
      )}
      <div className="stepper" aria-label="Seats wanted">
        <button type="button" aria-label="One fewer seat" onClick={() => setN(Math.max(1, n - 1))} disabled={n <= 1}>−</button>
        <span>{n}</span>
        <button type="button" aria-label="One more seat" onClick={() => setN(Math.min(t.max_per_order, n + 1))} disabled={n >= t.max_per_order}>+</button>
      </div>
      <button className="btn btn-dark btn-sm" onClick={() => onJoin(t.id, n)} disabled={busy}>{signedIn ? 'Join waitlist' : 'Sign in to join'}</button>
    </div>
  )
}

// "Starts in" boxes that tick every second.
function Countdown({ to }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id) }, [])
  const left = Math.max(0, new Date(to).getTime() - now)
  if (!left) return null
  const parts = [
    [Math.floor(left / 86400000), 'Days'],
    [Math.floor(left / 3600000) % 24, 'Hours'],
    [Math.floor(left / 60000) % 60, 'Mins'],
    [Math.floor(left / 1000) % 60, 'Secs'],
  ]
  return (
    <div className="countdown rise" style={{ animationDelay: '.6s' }} role="timer" aria-label={`Starts in ${parts[0][0]} days ${parts[1][0]} hours`}>
      <span>Starts in</span>
      {parts.map(([v, u]) => <div key={u} aria-hidden="true"><b>{String(v).padStart(2, '0')}</b><small>{u}</small></div>)}
    </div>
  )
}
