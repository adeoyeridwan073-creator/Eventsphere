import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api.js'
import { fmtDate, fmtTime, naira, place } from '../format.js'

// Paystack sends people back here as /checkout/complete?reference=ESO-...
// (it adds `trxref` too). Free orders land here straight from the event page.
export default function CheckoutComplete() {
  const [params] = useSearchParams()
  const reference = params.get('reference') || params.get('trxref')
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  const tries = useRef(0)

  useEffect(() => {
    if (!reference) { setError('No order reference in the address.'); return }
    let stop = false
    const check = async () => {
      try {
        // Ask the backend to confirm with Paystack, in case the webhook hasn't arrived yet.
        const o = await api(`/orders/${reference}/verify/`, { method: 'POST' })
        if (stop) return
        setOrder(o)
        if (o.status === 'pending' && tries.current < 10) {
          tries.current += 1
          setTimeout(check, 3000)
        }
      } catch (e) {
        if (!stop) setError(e.message)
      }
    }
    check()
    return () => { stop = true }
  }, [reference])

  if (error) {
    return (
      <div className="wrap section"><div className="form-page" style={{ maxWidth: 560 }}>
        <div className="form-card stack">
          <h1>We couldn't check that order</h1>
          <div className="alert alert-err">{error}</div>
          <Link className="btn btn-ghost" to="/tickets">Go to my tickets</Link>
        </div>
      </div></div>
    )
  }
  if (!order) return <div className="spinner">Checking your payment…</div>

  const ev = order.event
  const n = order.tickets.length
  const status = {
    paid: { title: "You're in", stamp: 'Confirmed', tone: '', text: `Your ticket${n > 1 ? 's are' : ' is'} in My tickets and in your email. Show the QR code at the door.` },
    pending: { title: 'Hold tight', stamp: 'Waiting for payment', tone: 'wait', text: 'If you paid by bank transfer or USSD, this can take a minute. This page checks again by itself.' },
    failed: { title: "Payment didn't go through", stamp: 'Not paid', tone: 'bad', text: 'No money was taken for this order. You can try again.' },
    expired: { title: 'Your hold ran out', stamp: 'Expired', tone: 'bad', text: 'The order expired before payment arrived. You can start again if seats are left.' },
    needs_refund: { title: "We couldn't issue your tickets", stamp: 'Refund due', tone: 'bad', text: `We got your payment, but ${order.note || 'the seats were gone'} You'll get a full refund.` },
    refunded: { title: 'Refunded', stamp: 'Refunded', tone: 'wait', text: 'The money has been sent back to you.' },
  }[order.status] || { title: 'Order ' + order.status, stamp: order.status, tone: 'wait', text: '' }
  const short = order.status === 'paid'

  return (
    <div className="wrap">
      <section className="result">
        <div className="result-text">
          <h1 className={short ? '' : 'long'}>
            {status.title}{short && <span className="dot" aria-hidden="true">.</span>}
          </h1>
          <div className={`stamp ${status.tone}`} aria-hidden="true">{status.stamp}</div>
          <p role="status">{status.text}</p>
          <div className="actions" style={{ marginTop: 24 }}>
            {order.status === 'paid' && <Link className="btn btn-dark btn-big" to="/tickets">View my tickets</Link>}
            {['failed', 'expired'].includes(order.status) && <Link className="btn btn-primary btn-big" to={`/events/${ev.slug}`}>Try again</Link>}
            <Link className="btn btn-ghost btn-big" to="/">Browse events</Link>
          </div>
        </div>

        <div className="receipt-card">
          <div className="panel-label">Receipt</div>
          <h2>{ev.title}</h2>
          <div className="small" style={{ marginTop: 6 }}>{fmtDate(ev.start_time, {}, ev.timezone)} · {fmtTime(ev.start_time, ev.timezone)} · {place(ev)}</div>
          <div className="receipt">
            {order.items.map((it) => (
              <div key={it.ticket_type}><span>{it.quantity} × {it.ticket_type}</span><span>{it.unit_price ? naira(it.unit_price * it.quantity) : 'Free'}</span></div>
            ))}
            {order.discount > 0 && (
              <>
                <div><span>Subtotal</span><span>{naira(order.subtotal)}</span></div>
                <div><span>Promo {order.promo_code}</span><span>−{naira(order.discount)}</span></div>
              </>
            )}
            <div className="total"><span>Total{order.payment_channel ? ` · ${order.payment_channel.replace('_', ' ')}` : ''}</span><span>{order.total ? naira(order.total) : 'Free'}</span></div>
            <div className="small"><span>Order</span><span>{order.reference}</span></div>
          </div>
        </div>
      </section>
    </div>
  )
}
