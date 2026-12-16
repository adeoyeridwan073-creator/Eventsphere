import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../api.js'
import { naira } from '../format.js'

// Only used when the backend runs with PAYSTACK_FAKE=1 (no real Paystack keys yet).
// It stands in for Paystack's payment page so the whole flow can be tried. No money moves.
export default function TestPayment() {
  const [params] = useSearchParams()
  const reference = params.get('reference')
  const navigate = useNavigate()
  const [order, setOrder] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { api(`/orders/${reference}/`).then(setOrder).catch((e) => setError(e.message)) }, [reference])

  const pay = async (outcome) => {
    setBusy(true); setError('')
    try {
      await api(`/payments/test/${reference}/`, { method: 'POST', body: { outcome } })
      navigate(`/checkout/complete?reference=${reference}`, { replace: true })
    } catch (e) { setError(e.message); setBusy(false) }
  }

  return (
    <div className="wrap section">
      <div className="form-page">
        <div className="form-card stack">
          <div className="alert alert-info"><strong>Test payment.</strong> Paystack isn't connected yet, so this page plays its part. No money moves.</div>
          {error && <div className="alert alert-err">{error}</div>}
          {!order ? <div className="spinner">Loading…</div> : (
            <>
              <h1 style={{ fontSize: 28 }}>Pay {naira(order.total)}</h1>
              <div className="small">{order.event.title} · order {order.reference}</div>
              <div className="receipt">
                {order.items.map((it) => <div key={it.ticket_type}><span>{it.quantity} × {it.ticket_type}</span><span>{naira(it.unit_price * it.quantity)}</span></div>)}
              </div>
              <button className="btn btn-primary btn-block" disabled={busy || order.status !== 'pending'} onClick={() => pay('success')}>Pay {naira(order.total)} (test)</button>
              <button className="btn btn-ghost btn-block" disabled={busy || order.status !== 'pending'} onClick={() => pay('failed')}>Decline payment (test)</button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
