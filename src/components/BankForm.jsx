import { useEffect, useRef, useState } from 'react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'

// Link (or change) the organizer's payout bank account. Used on the Payouts page and,
// inline, inside the event form. The bank account becomes a Paystack subaccount, so each
// ticket payment is split straight to the organizer.
//
// `inline`: render without a <form> element, because the event form around it is already
// one (HTML doesn't allow a form inside a form). Enter in its fields links the account
// instead of submitting the event.
export default function BankForm({ current, onLinked, onCancel, inline = false, title }) {
  const { user } = useAuth()
  const [banks, setBanks] = useState([])
  const [banksError, setBanksError] = useState('')
  const [form, setForm] = useState({
    business_name: current?.business_name || (user ? `${user.first_name} ${user.last_name}`.trim() : ''),
    bank_code: '',
    account_number: '',
  })
  const [lookup, setLookup] = useState({ status: 'idle', name: '' }) // idle | checking | ok | bad
  const [errors, setErrors] = useState({})
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const seq = useRef(0)
  const ids = useRef(`bank-${Math.random().toString(36).slice(2, 8)}`).current

  useEffect(() => {
    api('/payouts/banks/').then(setBanks).catch((e) => setBanksError(e.message))
  }, [])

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

  const ready = !busy && lookup.status === 'ok' && form.business_name.trim()

  const link = async (e) => {
    e?.preventDefault()
    if (!ready) return
    setBusy(true); setErrors({}); setMsg('')
    try {
      const d = await api('/payouts/account/', { method: 'PUT', body: { ...form, account_number: digits } })
      setForm((f) => ({ ...f, account_number: '' }))
      onLinked?.(d)
    } catch (err) {
      setErrors(err.data && typeof err.data === 'object' ? err.data : {})
      setMsg(err.message)
    }
    setBusy(false)
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  // Inside the event form, Enter would submit the event. Link the bank instead.
  const onKeyDown = inline ? (e) => { if (e.key === 'Enter') { e.preventDefault(); link() } } : undefined
  const fieldErr = (k) => errors[k] && <span className="field-error">{[].concat(errors[k]).join(' ')}</span>

  const body = (
    <>
      <h2 id={`${ids}-h`} style={{ fontSize: inline ? 22 : 28 }}>{title || (current ? 'Change bank account' : 'Link your bank account')}</h2>
      {msg && <div className="alert alert-err" role="alert">{msg}</div>}
      {banksError && <div className="alert alert-err" role="alert">Couldn't load the bank list: {banksError}</div>}
      <label className="field">Business or payout name
        <input value={form.business_name} onChange={set('business_name')} onKeyDown={onKeyDown} required={!inline} maxLength={100} />
        <span className="hint">Shown in Paystack. Your organizer or company name is fine.</span>
        {fieldErr('business_name')}
      </label>
      <label className="field">Bank
        <select value={form.bank_code} onChange={set('bank_code')} required={!inline}>
          <option value="">Choose your bank</option>
          {banks.map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}
        </select>
        {fieldErr('bank_code')}
      </label>
      <label className="field">Account number
        <input value={form.account_number} onChange={set('account_number')} onKeyDown={onKeyDown} inputMode="numeric" placeholder="10 digits" required={!inline} autoComplete="off" maxLength={14} />
        {lookup.status === 'checking' && <span className="hint">Checking with your bank…</span>}
        {lookup.status === 'ok' && <span className="resolved" role="status">✓ {lookup.name}</span>}
        {lookup.status === 'bad' && <span className="field-error">{lookup.name}</span>}
        {fieldErr('account_number')}
      </label>
      <div className="actions">
        <button type={inline ? 'button' : 'submit'} className={`btn btn-primary ${inline ? '' : 'btn-big'}`} disabled={!ready} onClick={inline ? link : undefined}>
          {busy ? 'Linking…' : 'Link account'}
        </button>
        {onCancel && <button type="button" className={`btn btn-ghost ${inline ? '' : 'btn-big'}`} onClick={onCancel}>Cancel</button>}
      </div>
      <p className="small" style={{ margin: 0 }}>Check the name matches your account before linking. We keep only the last 4 digits; Paystack holds the rest.</p>
    </>
  )

  return inline
    ? <section className="bank-inline stack" aria-labelledby={`${ids}-h`}>{body}</section>
    : <form className="form-card stack" onSubmit={link} aria-labelledby={`${ids}-h`}>{body}</form>
}
