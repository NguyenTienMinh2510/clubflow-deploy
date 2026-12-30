// C2: sign in with a demo account (docs/api/01-auth.md), then back to the page asked for or the role's home.
import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import GoogleButton from '../components/GoogleButton.jsx'
import { BrandMark } from '../components/Illustrations.jsx'
import SlideLink from '../components/SlideLink.jsx'
import { api, ApiError } from '../lib/api.js'
import { HOME, useAuth } from '../lib/auth.jsx'
import { t } from '../lib/i18n.js'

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

  function completeSignIn(token, signedInUser) {
    signIn(token, signedInUser)
    // Go back only to a page of this role: after Sign out, `from` can still hold the previous account's page.
    const home = HOME[signedInUser.role]
    const path = from?.split(/[?#]/)[0]
    navigate(path === home || path?.startsWith(home + '/') ? from : home, { replace: true })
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
      const { token, user: signedInUser } = await api('/api/auth/login', {
        method: 'POST',
        body: { email: values.email.trim(), password: values.password },
      })
      completeSignIn(token, signedInUser)
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) setErrors(err.fields)
      setMessage(err.message)
      setSending(false)
    }
  }

  async function handleGoogleCredential(credential) {
    setMessage('')
    setErrors({})
    setSending(true)
    try {
      const data = await api('/api/auth/google', {
        method: 'POST',
        body: { credential },
      })
      if (data.token && data.user) {
        completeSignIn(data.token, data.user)
        return
      }
      if (data.registration) {
        navigate('/sign-up', { state: { credential, registration: data.registration, from } })
        return
      }
      setMessage('Unexpected response from the server.')
      setSending(false)
    } catch (err) {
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
          {t(errors[name])}
        </p>
      )}
    </div>
  )

  return (
    <section className="container page sign-in-page on-photo">
      <div className="auth-split">
        <div className="auth-visual">
          <div>
            <p className="auth-brand">
              <BrandMark />
              ClubFlow
            </p>
            <p className="auth-title">{t('Your next chapter starts here.')}</p>
            <p>{t('Find your team, meet candidates and manage interviews in one place.')}</p>
          </div>
        </div>

        <div className="auth-form-pane">
          <div>
            <h1>{t('Sign in')}</h1>
            <p className="muted">{t('Use your ClubFlow account to continue.')}</p>
          </div>

          <form className="form" onSubmit={submit} noValidate>
            {message && (
              <p className="alert" role="alert">
                {t(message)}
              </p>
            )}
            {field('email', t('E-mail'), 'email', 'username')}
            {field('password', t('Password'), 'password', 'current-password')}
            <button className="btn btn-primary" type="submit" disabled={sending}>
              {sending ? t('Signing in…') : t('Sign in')}
            </button>
          </form>

          <GoogleButton mode="sign-in" onCredential={handleGoogleCredential} disabled={sending} />

          <p className="auth-switch">
            {t('New student?')}{' '}
            <SlideLink to="/sign-up" state={from ? { from } : undefined}>
              {t('Create an account')}
            </SlideLink>
          </p>
        </div>
      </div>
    </section>
  )
}
