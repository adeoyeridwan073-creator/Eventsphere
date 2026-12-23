import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'

// Opened from the reset email: /reset-password#uid=...&token=...
// The secret part follows "#", so it's never sent to the web host or logged there.
export default function ResetPassword() {
  const { user, logout } = useAuth()
  const [link] = useState(() => Object.fromEntries(new URLSearchParams(window.location.hash.slice(1))))
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setErrors({})
    try {
      await api('/auth/password/reset/', { method: 'POST', body: { uid: link.uid, token: link.token, password }, auth: false })
      if (user) logout()
      setDone(true)
    } catch (err) {
      setErrors(err.data?.password || err.data?.non_field_errors ? err.data : { non_field_errors: [err.message] })
    } finally { setBusy(false) }
  }

  if (done) {
    return (
      <div className="wrap"><div className="form-page"><div className="form-card stack" role="status">
        <h1>Password changed</h1>
        <p style={{ margin: 0 }}>You've been signed out everywhere. Sign in with your new password.</p>
        <Link className="btn btn-primary btn-block" to="/login">Sign in</Link>
      </div></div></div>
    )
  }

  if (!link.uid || !link.token) {
    return (
      <div className="wrap"><div className="form-page"><div className="form-card stack">
        <h1>Link not complete</h1>
        <p style={{ margin: 0 }}>Open the whole link from your email, or ask for a new one.</p>
        <Link className="btn btn-primary btn-block" to="/forgot-password">Send a new link</Link>
      </div></div></div>
    )
  }

  return (
    <div className="wrap">
      <div className="form-page">
        <form className="form-card stack" onSubmit={submit}>
          <h1>Choose a new password</h1>
          {errors.non_field_errors && (
            <div className="alert alert-err" role="alert">{[].concat(errors.non_field_errors).join(' ')} <Link to="/forgot-password">Send a new link</Link></div>
          )}
          <label className="field">New password
            <input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <span className="hint">At least 8 characters, not too common.</span>
            {errors.password && <span className="field-error">{[].concat(errors.password).join(' ')}</span>}
          </label>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</button>
        </form>
      </div>
    </div>
  )
}
