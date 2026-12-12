// C2: sign in with a demo account (docs/api/01-auth.md), then back to the page asked for or the role's home.
import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AuthPortalIllustration } from '../components/Illustrations.jsx'
import { api, ApiError } from '../lib/api.js'
import { HOME, useAuth } from '../lib/auth.jsx'

const DEMO_ACCOUNTS = import.meta.env.DEV
  ? [
      { label: 'Executive', email: 'exec@clubflow.test', password: 'exec-demo' },
      { label: 'Student B', email: 'studentb@clubflow.test', password: 'studentb-demo' },
      { label: 'Student A', email: 'studenta@clubflow.test', password: 'studenta-demo' },
      { label: 'Content', email: 'int-content@clubflow.test', password: 'int-content-demo' },
      { label: 'Comms', email: 'int-comms@clubflow.test', password: 'int-comms-demo' },
      { label: 'Events', email: 'int-events@clubflow.test', password: 'int-events-demo' },
    ]
  : []

function check({ email, password }) {
  const errors = {}
  if (!email.trim()) errors.email = 'Enter your e-mail.'
  else if (!/^\S+@\S+\.\S+$/.test(email.trim())) errors.email = 'Enter an e-mail like name@example.com.'
  if (!password) errors.password = 'Enter your password.'
  return errors
}

export default function SignIn() {
  const { user, signIn } = useAuth()
  const navigate = useNavigate()
  const { from, message: signedOutReason } = useLocation().state ?? {}
  const [values, setValues] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [tried, setTried] = useState(false)
  const [message, setMessage] = useState(signedOutReason ?? '')
  const [sending, setSending] = useState(false)

  if (user && !sending) return <Navigate to={HOME[user.role]} replace />

  const change = (e) => {
    const next = { ...values, [e.target.name]: e.target.value }
    setValues(next)
    if (tried) setErrors(check(next))
  }

  const fillDemo = (account) => {
    setValues({ email: account.email, password: account.password })
    setErrors({})
    setMessage('')
  }

  async function submit(e) {
    e.preventDefault()
    setTried(true)
    setMessage('')
    const found = check(values)
    setErrors(found)
    if (Object.keys(found).length) return
    setSending(true)
    try {
      const { token, user } = await api('/api/auth/login', {
        method: 'POST',
        body: { email: values.email.trim(), password: values.password },
      })
      signIn(token, user)
      // Go back only to a page of this role: after Sign out, `from` can still hold the previous account's page.
      const home = HOME[user.role]
      const path = from?.split(/[?#]/)[0]
      navigate(path === home || path?.startsWith(home + '/') ? from : home, { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) setErrors(err.fields)
      setMessage(err.message)
      setSending(false)
    }
  }

  const field = (name, label, type, autoComplete) => (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        value={values[name]}
        onChange={change}
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
      />
      {errors[name] && (
        <p className="field-error" id={`${name}-error`}>
          {errors[name]}
        </p>
      )}
    </div>
  )

  return (
    <section className="page sign-in-page">
      <div className="auth-split">
        <div className="auth-visual">
          <div>
            <p className="eyebrow">ClubFlow</p>
            <p className="auth-title">Your next chapter starts here.</p>
            <p>Find your team, meet candidates and manage interviews in one place.</p>
          </div>
          <AuthPortalIllustration />
        </div>

        <div className="auth-form-pane">
          <div>
            <h1>Sign in</h1>
            <p className="muted">Use your ClubFlow account to continue.</p>
          </div>

          <form className="form" onSubmit={submit} noValidate>
            {message && (
              <p className="alert" role="alert">
                {message}
              </p>
            )}
            {field('email', 'E-mail', 'email', 'username')}
            {field('password', 'Password', 'password', 'current-password')}
            <button className="btn btn-primary" type="submit" disabled={sending}>
              {sending ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          {import.meta.env.DEV && (
            <div className="demo-picker">
              <p className="demo-picker-label">Quick-fill demo account</p>
              <div className="demo-chips">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    disabled={sending}
                    key={acc.email}
                    type="button"
                    className="demo-chip"
                    onClick={() => fillDemo(acc)}
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
              <p className="muted">Content, Comms and Events are interviewer accounts.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
