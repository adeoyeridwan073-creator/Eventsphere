import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import CodeStep from '../components/CodeStep.jsx'
import { useAuth } from '../auth.jsx'
import { safeNext } from '../safety.js'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [by, setBy] = useState('phone') // phone | email
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const [pending, setPending] = useState(null) // waiting for the emailed code
  const enter = (user) => navigate(safeNext(params.get('next')) || (user.role === 'admin' ? '/admin' : user.role === 'organizer' ? '/organizer' : user.on_the_door ? '/door' : '/'))

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      const result = await login(by === 'phone' ? { phone: phone.trim() } : { email: email.trim() }, password)
      if (result.code_required) setPending(result)
      else enter(result)
    } catch (err) {
      setError(err.status === 401 ? `That ${by === 'phone' ? 'phone number' : 'email'} and password don't match an account.` : err.message)
    } finally { setBusy(false) }
  }

  if (pending) return <CodeStep pending={pending} onDone={enter} onBack={() => setPending(null)} />

  return (
    <div className="wrap">
      <div className="form-page">
        <form className="form-card stack" onSubmit={submit}>
          <div>
            <h1>Welcome back</h1>
            <p className="small" style={{ margin: 0 }}>Sign in to register for events and see your tickets.</p>
          </div>
          {error && <div className="alert alert-err" role="alert">{error}</div>}
          <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="field" style={{ marginBottom: 8 }}>Sign in with</legend>
            <div className="segmented">
              <label><input type="radio" name="by" checked={by === 'phone'} onChange={() => { setBy('phone'); setError('') }} /> Phone number</label>
              <label><input type="radio" name="by" checked={by === 'email'} onChange={() => { setBy('email'); setError('') }} /> Email</label>
            </div>
          </fieldset>
          {by === 'phone' ? (
            <label key="phone" className="field">Your phone number
              <input type="tel" autoComplete="username" required placeholder="0803 123 4567" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </label>
          ) : (
            <label key="email" className="field">Your email
              <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
          )}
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
