import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import CodeStep from '../components/CodeStep.jsx'
import { useAuth } from '../auth.jsx'
import { safeNext } from '../safety.js'

export default function Signup() {
  const { signup } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [f, setF] = useState({
    first_name: '', last_name: '', phone: '', email: '', password: '',
    role: params.get('role') === 'organizer' ? 'organizer' : 'attendee',
  })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const [pending, setPending] = useState(null) // waiting for the emailed code
  const enter = (user) => navigate(safeNext(params.get('next')) || (user.role === 'organizer' ? '/organizer' : '/'))

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setErrors({})
    try {
      const result = await signup({ ...f, phone: f.phone.trim(), email: f.email.trim() })
      if (result.code_required) setPending(result)
      else enter(result)
    } catch (err) {
      setErrors(err.data && typeof err.data === 'object' ? err.data : { non_field_errors: [err.message] })
    } finally { setBusy(false) }
  }

  const fieldErr = (k) => errors[k] && <span className="field-error">{[].concat(errors[k]).join(' ')}</span>

  if (pending) return <CodeStep pending={pending} onDone={enter} onBack={() => setPending(null)} />

  return (
    <div className="wrap">
      <div className="form-page">
        <form className="form-card stack" onSubmit={submit}>
          <div>
            <h1>Create your account</h1>
            <p className="small" style={{ margin: 0 }}>It's free. You can register for events straight away.</p>
          </div>
          {(errors.non_field_errors || errors.detail) && <div className="alert alert-err" role="alert">{[].concat(errors.non_field_errors || errors.detail).join(' ')}</div>}

          <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="field" style={{ marginBottom: 8 }}>I want to</legend>
            <div className="segmented">
              <label><input type="radio" name="role" value="attendee" checked={f.role === 'attendee'} onChange={set('role')} /> Attend events</label>
              <label><input type="radio" name="role" value="organizer" checked={f.role === 'organizer'} onChange={set('role')} /> Host events</label>
            </div>
          </fieldset>

          <div className="row">
            <label className="field">First name<input required autoComplete="given-name" value={f.first_name} onChange={set('first_name')} />{fieldErr('first_name')}</label>
            <label className="field">Last name<input required autoComplete="family-name" value={f.last_name} onChange={set('last_name')} />{fieldErr('last_name')}</label>
          </div>
          <label className="field">Phone number<input type="tel" required autoComplete="tel" placeholder="0803 123 4567" value={f.phone} onChange={set('phone')} />
            <span className="hint">You can sign in with this or your email. Outside Nigeria, start with + and your country code.</span>{fieldErr('phone')}</label>
          <label className="field">Email<input type="email" required autoComplete="email" value={f.email} onChange={set('email')} /><span className="hint">We send your tickets here.</span>{fieldErr('email')}</label>
          <label className="field">Password
            <input type="password" required minLength={8} autoComplete="new-password" value={f.password} onChange={set('password')} />
            <span className="hint">At least 8 characters, not too common.</span>
            {fieldErr('password')}
          </label>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
          <p className="small center" style={{ margin: 0 }}>By creating an account you agree to our <Link to="/terms">terms</Link> and <Link to="/privacy">privacy policy</Link>.</p>
          <p className="small center" style={{ margin: 0 }}>Already have an account? <Link to="/login">Sign in</Link></p>
        </form>
      </div>
    </div>
  )
}
