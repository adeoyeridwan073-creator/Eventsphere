import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import BankForm from '../components/BankForm.jsx'

// Where an organizer's ticket money goes. The bank account becomes a Paystack subaccount,
// so each payment is split straight to the organizer.
export default function Payouts() {
  const [state, setState] = useState(null) // { account, platform_percent }
  const [editing, setEditing] = useState(false)
  const [msg, setMsg] = useState(null)

  useEffect(() => {
    api('/payouts/account/').then((d) => { setState(d); setEditing(!d.account) }).catch((e) => setMsg({ type: 'err', text: e.message }))
  }, [])

  const linked = (d) => {
    setState(d); setEditing(false)
    setMsg({ type: 'ok', text: 'Bank account linked. Ticket money for your events now goes straight to it.' })
  }

  const acct = state?.account
  const pct = Number(state?.platform_percent || 0)

  return (
    <div className="wrap" style={{ paddingBottom: 64 }}>
      <div className="page-head">
        <h1>Payouts</h1>
        <Link to="/organizer" className="btn btn-ghost">Back to dashboard</Link>
      </div>
      {msg && <div className={`alert alert-${msg.type}`} role="status" style={{ marginBottom: 20 }}>{msg.text}</div>}

      <div className="promo-grid">
        <section style={{ flex: '1 1 380px', maxWidth: 520 }}>
          {acct && !editing ? (
            <div className="bankcard">
              <div className="panel-label">Paid out to</div>
              <div className="bankcard-name">{acct.account_name || acct.business_name}</div>
              <div className="bankcard-num">{acct.bank_name} · •••• {acct.account_last4}</div>
              <div className="small" style={{ color: 'inherit', opacity: 0.8 }}>Paystack subaccount {acct.subaccount_code}</div>
              <button className="btn btn-sm" style={{ alignSelf: 'flex-start', marginTop: 8 }} onClick={() => setEditing(true)}>Change bank account</button>
            </div>
          ) : (
            <BankForm current={acct} onLinked={linked} onCancel={acct ? () => setEditing(false) : undefined} />
          )}
        </section>

        <section style={{ flex: '1 1 320px' }} aria-labelledby="how-h">
          <h2 id="how-h" style={{ fontSize: 28, marginBottom: 14 }}>How you get paid</h2>
          <ol className="steps">
            <li><span><b>A buyer pays on Paystack.</b> Card, bank transfer or USSD.</span></li>
            <li><span><b>The payment splits.</b> {pct ? `EventSphere keeps ${pct}%.` : 'EventSphere takes nothing: posting and selling are free.'} The rest is yours.</span></li>
            <li><span><b>Paystack takes its fee</b> from your share: 1.5% + ₦100 per payment (no ₦100 under ₦2,500), never more than ₦2,000.</span></li>
            <li><span><b>Paystack pays your bank</b>, usually the next working day.</span></li>
          </ol>
          <p className="small">Paid tickets only go on sale once your bank is linked, so every payment goes straight to you. EventSphere never holds your ticket money.</p>
        </section>
      </div>
    </div>
  )
}
