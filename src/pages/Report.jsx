import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api.js'
import { csvCell } from '../safety.js'
import { fmtDate, fmtTime, naira } from '../format.js'

const REFUNDABLE = ['paid', 'needs_refund']

export default function Report() {
  const { slug } = useParams()
  const [event, setEvent] = useState(null)
  const [rep, setRep] = useState(null)
  const [orders, setOrders] = useState(null)
  const [msg, setMsg] = useState(null)
  const [refunding, setRefunding] = useState(null) // order reference being confirmed
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  const load = () => {
    api(`/events/${slug}/report/`).then(setRep).catch((e) => setMsg({ type: 'err', text: e.message }))
    api(`/events/${slug}/orders/`).then(setOrders).catch(() => {})
  }
  useEffect(() => {
    api(`/events/${slug}/`).then(setEvent).catch((e) => setMsg({ type: 'err', text: e.message }))
    load()
  }, [slug]) // eslint-disable-line react-hooks/exhaustive-deps

  const refund = async (o) => {
    setBusy(true); setMsg(null)
    try {
      const r = await api(`/orders/${o.reference}/refund/`, { method: 'POST', body: { reason } })
      setMsg({ type: 'ok', text: r.refund_status === 'processed'
        ? `${o.reference} refunded and its tickets cancelled.`
        : `Refund of ${naira(o.total)} sent to Paystack. The tickets are cancelled now; the money usually reaches ${o.buyer} within a few working days.` })
      setRefunding(null); setReason('')
      load()
    } catch (e) { setMsg({ type: 'err', text: e.message }) }
    setBusy(false)
  }

  const csv = () => {
    const head = ['Order', 'Status', 'Buyer', 'Email', 'Tickets', 'Items', 'Subtotal', 'Discount', 'Promo', 'Paid', 'Channel', 'Paid at', 'Paid to organizer']
    const k = (v) => (v / 100).toFixed(2)
    const rows = orders.map((o) => [o.reference, o.status_label, o.buyer, o.email, o.tickets,
      o.items.map((i) => `${i.quantity} x ${i.ticket_type}`).join('; '), k(o.subtotal), k(o.discount), o.promo_code, k(o.total),
      o.payment_channel, o.paid_at || '', o.settled_to_organizer ? 'yes' : 'no'])
    const text = [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }))
    a.download = `${slug}-orders.csv`
    a.click()
  }

  if (msg?.type === 'err' && !rep) return <div className="wrap"><div className="alert alert-err" style={{ margin: '40px 0' }}>{msg.text}</div></div>
  if (!rep || !event) return <div className="spinner">Adding it all up…</div>

  const m = rep.money
  const t = rep.tickets
  const tz = event.timezone

  return (
    <div className="wrap" style={{ paddingBottom: 64 }}>
      <div className="page-head">
        <div style={{ minWidth: 0 }}>
          <h1>Sales report</h1>
          <p className="small" style={{ margin: '4px 0 0' }}><Link to={`/events/${slug}`}>{event.title}</Link> · {fmtDate(event.start_time, {}, tz)}</p>
        </div>
        <div className="actions">
          <Link to={`/organizer/events/${slug}/attendees`} className="btn btn-ghost">Attendees</Link>
          <Link to="/organizer" className="btn btn-ghost">Dashboard</Link>
        </div>
      </div>

      {msg && <div className={`alert alert-${msg.type}`} role="status" style={{ marginBottom: 18 }}>{msg.text}</div>}

      <div className="stats">
        <div className="stat"><b>{naira(m.payout)}</b><span>Yours after fees &amp; refunds</span></div>
        <div className="stat"><b>{naira(m.collected)}</b><span>Collected</span></div>
        <div className="stat"><b>{t.sold}</b><span>Tickets sold of {t.capacity}</span></div>
        <div className="stat"><b>{t.sold ? Math.round((t.checked_in / t.sold) * 100) : 0}%</b><span>Checked in</span></div>
      </div>

      <div className="report-grid">
        <section className="money" aria-labelledby="money-h">
          <h2 id="money-h">Money</h2>
          <dl>
            <div><dt>Ticket sales before discounts</dt><dd>{naira(m.gross)}</dd></div>
            <div><dt>Promo discounts</dt><dd>−{naira(m.discounts)}</dd></div>
            <div className="sum"><dt>Collected from buyers</dt><dd>{naira(m.collected)}</dd></div>
            <div><dt>Refunded</dt><dd>−{naira(m.refunded)}</dd></div>
            {m.refund_pending > 0 && <div><dt>Refunds in progress or owed</dt><dd>−{naira(m.refund_pending)}</dd></div>}
            <div><dt>Paystack fees{m.paystack_fees_estimated ? ' (estimated)' : ''}</dt><dd>−{naira(m.paystack_fees)}</dd></div>
            <div><dt>EventSphere fee ({m.platform_percent}%)</dt><dd>{m.platform_fee ? `−${naira(m.platform_fee)}` : '₦0'}</dd></div>
            <div className="sum big"><dt>Yours</dt><dd>{naira(m.payout)}</dd></div>
          </dl>
          <p className="small">
            {rep.payout_account
              ? <>Paid out to {rep.payout_account.bank_name} •••• {rep.payout_account.account_last4} by Paystack, usually the next working day.</>
              : <>No bank linked yet. <Link to="/organizer/payouts">Link one</Link> so payments go straight to you.</>}
            {m.settled_by_hand > 0 && <> {naira(m.settled_by_hand)} came in before bank linking was required and is paid to you by hand.</>}
            {m.paystack_fees_estimated && ' Fees are estimated where Paystack hasn\'t reported them; your Paystack statement is final.'}
          </p>
        </section>

        <section aria-labelledby="days-h" style={{ minWidth: 0 }}>
          <h2 id="days-h">Sales by day</h2>
          <DailyChart days={rep.by_day} />
        </section>
      </div>

      <div className="report-grid">
        <section aria-labelledby="types-h" style={{ minWidth: 0 }}>
          <h2 id="types-h">By ticket type</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Type</th><th>Price</th><th>Sold</th><th>Revenue</th><th>Checked in</th></tr></thead>
              <tbody>
                {rep.by_type.map((x) => (
                  <tr key={x.id}>
                    <td style={{ fontWeight: 800 }}>{x.name}</td>
                    <td>{x.price ? naira(x.price) : 'Free'}</td>
                    <td>{x.sold} / {x.quantity}</td>
                    <td>{naira(x.revenue)}</td>
                    <td>{x.checked_in}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section aria-labelledby="promo-h" style={{ minWidth: 0 }}>
          <h2 id="promo-h">Promo codes</h2>
          {rep.by_promo.length === 0 ? (
            <div className="empty"><Link to={`/organizer/events/${slug}/promos`}>Make a promo code</Link></div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Code</th><th>Discount</th><th>Orders</th><th>Given away</th></tr></thead>
                <tbody>
                  {rep.by_promo.map((p) => (
                    <tr key={p.code}><td style={{ fontWeight: 800 }}>{p.code}{p.active ? '' : ' (off)'}</td><td>{p.label}</td><td>{p.orders}</td><td>{naira(p.discount)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <section aria-labelledby="orders-h" style={{ marginTop: 40 }}>
        <div className="section-head" style={{ marginBottom: 12 }}>
          <h2 id="orders-h" style={{ fontSize: 32 }}>Orders</h2>
          {orders?.length > 0 && <button className="btn btn-ghost btn-sm" onClick={csv}>Download CSV</button>}
        </div>
        {orders?.length === 0 && <div className="empty">No orders yet.</div>}
        {orders?.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Order</th><th>Buyer</th><th>Tickets</th><th>Paid</th><th>Status</th><th>When</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.reference}>
                    <td style={{ fontWeight: 800, whiteSpace: 'nowrap' }}>{o.reference}</td>
                    <td><div style={{ fontWeight: 600 }}>{o.buyer}</div><div className="small">{o.email}</div></td>
                    <td>{o.items.map((i) => `${i.quantity} × ${i.ticket_type}`).join(', ')}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{o.total ? naira(o.total) : 'Free'}{o.promo_code && <div className="small">{o.promo_code} −{naira(o.discount)}</div>}</td>
                    <td><span className={`status status-${STATUS_CLASS[o.status] || 'draft'}`}>{o.status_label}</span></td>
                    <td style={{ whiteSpace: 'nowrap' }}>{o.paid_at ? `${fmtDate(o.paid_at, { year: undefined }, tz)} ${fmtTime(o.paid_at, tz)}` : '—'}</td>
                    <td style={{ minWidth: 150 }}>
                      {REFUNDABLE.includes(o.status) && refunding !== o.reference && (
                        <button className="btn btn-danger btn-sm" onClick={() => { setRefunding(o.reference); setReason('') }}>Refund</button>
                      )}
                      {refunding === o.reference && (
                        <div className="refund-confirm">
                          <label className="field">Reason (the buyer sees this)
                            <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Can't make it" maxLength={200} autoFocus />
                          </label>
                          <div className="actions">
                            <button className="btn btn-danger btn-sm" disabled={busy} onClick={() => refund(o)}>{busy ? 'Refunding…' : `Refund ${o.total ? naira(o.total) : 'order'}`}</button>
                            <button className="btn btn-ghost btn-sm" onClick={() => setRefunding(null)}>Keep</button>
                          </div>
                          <span className="small">Cancels {o.tickets} ticket{o.tickets === 1 ? '' : 's'} now. This can't be undone.</span>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

const STATUS_CLASS = { paid: 'published', refunding: 'pending', refunded: 'draft', needs_refund: 'cancelled' }

// Revenue per day: one series, so one colour and no legend. Every bar has a hover/focus
// tooltip, and the table under it holds the same numbers for anyone not using a mouse.
function DailyChart({ days }) {
  const [hover, setHover] = useState(null)
  const [showTable, setShowTable] = useState(false)
  if (!days.length) return <div className="empty">Sales will show here once tickets sell.</div>
  const W = 640, H = 240, padL = 8, padR = 8, padT = 28, padB = 34
  const max = Math.max(...days.map((d) => d.revenue), 1)
  const nice = niceMax(max)
  const slot = (W - padL - padR) / days.length
  const bw = Math.max(4, Math.min(48, slot - 2))
  const y = (v) => padT + (H - padT - padB) * (1 - v / nice)
  const label = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })
  const every = Math.ceil(days.length / 8)
  const peak = days.reduce((a, b) => (b.revenue > a.revenue ? b : a))

  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Revenue by day, highest ${naira(peak.revenue)} on ${label(peak.date)}`}>
        {[0.5, 1].map((f) => (
          <g key={f}>
            <line x1={padL} x2={W - padR} y1={y(nice * f)} y2={y(nice * f)} className="grid" />
            <text x={padL} y={y(nice * f) - 6} className="axis">{naira(nice * f)}</text>
          </g>
        ))}
        <line x1={padL} x2={W - padR} y1={y(0)} y2={y(0)} className="base" />
        {days.map((d, i) => {
          const x = padL + slot * i + (slot - bw) / 2
          const top = y(d.revenue)
          const h = Math.max(y(0) - top, d.revenue ? 2 : 0)
          const r = Math.min(4, bw / 2, h)
          const path = h ? `M${x},${y(0)} V${top + r} Q${x},${top} ${x + r},${top} H${x + bw - r} Q${x + bw},${top} ${x + bw},${top + r} V${y(0)} Z` : ''
          return (
            <g key={d.date} tabIndex={0} role="button" aria-label={`${label(d.date)}: ${naira(d.revenue)}, ${d.tickets} tickets`}
              onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}>
              <rect x={padL + slot * i} y={padT} width={slot} height={H - padT - padB + 4} fill="transparent" />
              {path && <path d={path} className={`bar${hover === i ? ' on' : ''}`} />}
              {i % every === 0 && <text x={x + bw / 2} y={H - 12} textAnchor="middle" className="axis">{label(d.date)}</text>}
              {d === peak && hover === null && <text x={x + bw / 2} y={top - 6} textAnchor="middle" className="peak">{naira(d.revenue)}</text>}
            </g>
          )
        })}
      </svg>
      {hover !== null && (
        <div className="tip" style={{ left: `${((padL + slot * hover + slot / 2) / W) * 100}%` }} aria-hidden="true">
          <strong>{naira(days[hover].revenue)}</strong>
          <span>{label(days[hover].date)} · {days[hover].tickets} ticket{days[hover].tickets === 1 ? '' : 's'} · {days[hover].orders} order{days[hover].orders === 1 ? '' : 's'}</span>
        </div>
      )}
      <button type="button" className="linkish" style={{ marginTop: 8 }} onClick={() => setShowTable(!showTable)} aria-expanded={showTable}>
        {showTable ? 'Hide' : 'Show'} as a table
      </button>
      {showTable && (
        <div className="table-wrap" style={{ marginTop: 10, boxShadow: 'none' }}>
          <table>
            <thead><tr><th>Day</th><th>Orders</th><th>Tickets</th><th>Revenue</th></tr></thead>
            <tbody>{days.map((d) => <tr key={d.date}><td>{label(d.date)}</td><td>{d.orders}</td><td>{d.tickets}</td><td>{naira(d.revenue)}</td></tr>)}</tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// A round number just above the max, so the gridlines read cleanly.
function niceMax(v) {
  const step = 10 ** Math.floor(Math.log10(v))
  for (const m of [1, 2, 2.5, 5, 10]) if (m * step >= v) return m * step
  return 10 * step
}
