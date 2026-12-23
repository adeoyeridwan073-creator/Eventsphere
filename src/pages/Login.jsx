import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth.jsx'
import { safeNext } from '../safety.js'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      const user = await login(email.trim(), password)
      const next = params.get('next')
      navigate(safeNext(next) || (user.role === 'admin' ? '/admin' : user.role === 'organizer' ? '/organizer' : '/'))
    } catch (err) {
      setError(err.status === 401 ? 'That email and password don\'t match an account.' : err.message)
    } finally { setBusy(false) }
  }

  return (
    <div className="wrap">
      <div className="form-page">
        <form className="form-card stack" onSubmit={submit}>
          <div>
            <h1>Welcome back</h1>
            <p className="small" style={{ margin: 0 }}>Sign in to register for events and see your tickets.</p>
          </div>
          {error && <div className="alert alert-err" role="alert">{error}</div>}
          <label className="field">Email
            <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="field">Password
            <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
          <p className="small center" style={{ margin: 0 }}><Link to="/forgot-password">Forgot your password?</Link></p>
          <p className="small center" style={{ margin: 0 }}>New here? <Link to={`/signup${params.get('next') ? `?next=${encodeURIComponent(params.get('next'))}` : ''}`}>Create an account</Link></p>
        </form>
      </div>
    </div>
  )
}
