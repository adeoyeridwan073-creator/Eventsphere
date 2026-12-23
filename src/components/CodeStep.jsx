import { useEffect, useRef, useState } from 'react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'

// Second step of signing in: type the 6-digit code we emailed.
// `pending` is the server's { challenge, sent_to }. Calls onDone(user) once they're in.
export default function CodeStep({ pending, onDone, onBack }) {
  const { verifyCode } = useAuth()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const input = useRef(null)
  useEffect(() => { input.current?.focus() }, [])

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setError(''); setNote('')
    try {
      onDone(await verifyCode(pending.challenge, code))
    } catch (err) {
      setError(err.message); setCode(''); input.current?.focus()
    } finally { setBusy(false) }
  }

  const resend = async () => {
    setBusy(true); setError(''); setNote('')
    try {
      await api('/auth/code/resend/', { method: 'POST', body: { challenge: pending.challenge }, auth: false })
      setNote('A new code is on its way. The old one no longer works.')
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  return (
    <div className="wrap">
      <div className="form-page">
        <form className="form-card stack" onSubmit={submit}>
          <div>
            <h1>Enter your code</h1>
            <p className="small" style={{ margin: 0 }}>We emailed a 6-digit code to <b>{pending.sent_to}</b>. It expires in 10 minutes. Check spam if you can't see it.</p>
          </div>
          {error && <div className="alert alert-err" role="alert">{error}</div>}
          {note && <div className="alert alert-ok" role="status">{note}</div>}
          <label className="field">Code
            <input ref={input} inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{6}" maxLength={6} title="6 digits"
              value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} style={{ fontSize: 28, letterSpacing: '.3em', fontWeight: 800 }} />
          </label>
          <button className="btn btn-primary btn-block" disabled={busy || code.length !== 6}>{busy ? 'Checking…' : 'Continue'}</button>
          <div className="actions" style={{ justifyContent: 'space-between' }}>
            <button type="button" className="linkish" onClick={resend} disabled={busy}>Send a new code</button>
            <button type="button" className="linkish" onClick={onBack}>Go back</button>
          </div>
        </form>
      </div>
    </div>
  )
}
