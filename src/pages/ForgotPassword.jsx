import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      await api('/auth/password/forgot/', { method: 'POST', body: { email: email.trim() }, auth: false })
      setSent(true)
    } catch (err) {
      setError(err.status === 429 ? 'Too many tries. Please wait an hour and try again.' : err.message)
    } finally { setBusy(false) }
  }

  return (
    <div className="wrap">
      <div className="form-page">
        {sent ? (
          <div className="form-card stack" role="status">
            <h1>Check your email</h1>
            <p style={{ margin: 0 }}>If <b>{email.trim()}</b> has an account, a reset link is on its way. It works once and expires in an hour.</p>
            <p className="small" style={{ margin: 0 }}>Nothing after a few minutes? Look in your spam folder.</p>
            <Link className="btn btn-ghost btn-block" to="/login">Back to sign in</Link>
          </div>
        ) : (
          <form className="form-card stack" onSubmit={submit}>
            <div>
              <h1>Forgot password</h1>
              <p className="small" style={{ margin: 0 }}>Enter your email and we'll send you a link to choose a new one.</p>
            </div>
            {error && <div className="alert alert-err" role="alert">{error}</div>}
            <label className="field">Email
              <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
            <p className="small center" style={{ margin: 0 }}><Link to="/login">Back to sign in</Link></p>
          </form>
        )}
      </div>
    </div>
  )
}
