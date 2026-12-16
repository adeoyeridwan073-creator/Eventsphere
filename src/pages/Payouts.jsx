import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'

// Where an organizer's ticket money goes. The bank account becomes a Paystack subaccount,
// so each payment is split straight to the organizer.
export default function Payouts() {
  const { user } = useAuth()
  const [state, setState] = useState(null) // { account, platform_percent }
  const [banks, setBanks] = useState([])
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ business_name: '', bank_code: '', account_number: '' })
  const [lookup, setLookup] = useState({ status: 'idle', name: '' }) // idle | checking | ok | bad
  const [errors, setErrors] = useState({})
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)
  const seq = useRef(0)

  useEffect(() => {
    api('/payouts/account/').then((d) => { setState(d); setEditing(!d.account) }).catch((e) => setMsg({ type: 'err', text: e.message }))
    api('/payouts/banks/').then(setBanks).catch((e) => setMsg({ type: 'err', text: e.message }))
  }, [])
  useEffect(() => {
    if (user && !form.business_name) setForm((f) => ({ ...f, business_name: state?.account?.business_name || `${user.first_name} ${user.last_name}`.trim() }))
  }, [user, state]) // eslint-disable-line react-hooks/exhaustive-deps

  // Once there are 10 digits and a bank, ask Paystack whose account it is.
  const digits = form.account_number.replace(/\D/g, '')
  useEffect(() => {
    if (digits.length !== 10 || !form.bank_code) { setLookup({ status: 'idle', name: '' }); return }
    const n = ++seq.current
    setLookup({ status: 'checking', name: '' })
    api('/payouts/resolve/', { method: 'POST', body: { account_number: digits, bank_code: form.bank_code } })
      .then((d) => n === seq.current && setLookup({ status: 'ok', name: d.account_name }))
      .catch((e) => n === seq.current && setLookup({ status: 'bad', name: e.message }))
  }, [digits, form.bank_code])

  const save = async (e) => {
    e.preventDefault()
    setBusy(true); setErrors({}); setMsg(null)
    try {
      const d = await api('/payouts/account/', { method: 'PUT', body: { ...form, account_number: digits } })
      setState(d); setEditing(false)
      setForm((f) => ({ ...f, account_number: '' }))
      setMsg({ type: 'ok', text: 'Bank account linked. Ticket money for your events now goes straight to it.' })
    } catch (err) {
      setErrors(err.data && typeof err.data === 'object' ? err.data : {})
      setMsg({ type: 'err', text: err.message })
    }
    setBusy(false)
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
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
            <form className="form-card stack" onSubmit={save} aria-labelledby="bank-h">
              <h2 id="bank-h" style={{ fontSize: 28 }}>{acct ? 'Change bank account' : 'Link your bank account'}</h2>
              <label className="field">Business or payout name
                <input value={form.business_name} onChange={set('business_name')} required maxLength={100} />
                <span className="hint">Shown in Paystack. Your organizer or company name is fine.</span>
              </label>
              <label className="field">Bank
                <select value={form.bank_code} onChange={set('bank_code')} required>
                  <option value="">Choose your bank</option>
                  {banks.map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}
                </select>
                {errors.bank_code && <span className="field-error">{[].concat(errors.bank_code).join(' ')}</span>}
              </label>
              <label className="field">Account number
                <input value={form.account_number} onChange={set('account_number')} inputMode="numeric" placeholder="10 digits" required autoComplete="off" maxLength={14} />
                {lookup.status === 'checking' && <span className="hint">Checking with your bank…</span>}
                {lookup.status === 'ok' && <span className="resolved" role="status">✓ {lookup.name}</span>}
                {lookup.status === 'bad' && <span className="field-error">{lookup.name}</span>}
                {errors.account_number && <span className="field-error">{[].concat(errors.account_number).join(' ')}</span>}
              </label>
              <div className="actions">
                <button className="btn btn-primary btn-big" disabled={busy || lookup.status !== 'ok'}>{busy ? 'Linking…' : 'Link account'}</button>
                {acct && <button type="button" className="btn btn-ghost btn-big" onClick={() => setEditing(false)}>Cancel</button>}
              </div>
              <p className="small" style={{ margin: 0 }}>Check the name matches your account before linking. We keep only the last 4 digits; Paystack holds the rest.</p>
            </form>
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
