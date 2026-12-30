import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import GoogleButton from '../components/GoogleButton.jsx'
import { BrandMark } from '../components/Illustrations.jsx'
import SelectControl from '../components/SelectControl.jsx'
import SlideLink from '../components/SlideLink.jsx'
import { api, ApiError } from '../lib/api.js'
import { HOME, useAuth } from '../lib/auth.jsx'
import { t } from '../lib/i18n.js'
import './SignUp.css'

const FACULTIES = [
  'Information Technology',
  'Mathematics and Computer Science',
  'Physics and Engineering Physics',
  'Chemistry',
  'Biology and Biotechnology',
  'Environment',
  'Geology',
  'Materials Science and Technology',
  'Electronics and Telecommunications',
  'Interdisciplinary Science',
]

// Step 1, skipped when Google already confirmed the person; every other field is in step 2
const ACCOUNT_FIELDS = ['email', 'password']

function destinationFor(role, from) {
  const home = HOME[role]
  const path = from?.split(/[?#]/)[0]
  return path === home || path?.startsWith(home + '/') ? from : home
}

// registration: the details Google confirmed; without it the student chooses an e-mail and a password
function validate({ email, password, name, studentId, faculty, phone }, registration) {
  const errors = {}
  if (!registration) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.trim().length > 254)
      errors.email = 'Enter an e-mail address like name@example.com.'
    if ([...password].length < 8) errors.password = 'Use at least 8 characters.'
    else if (new TextEncoder().encode(password).length > 72) errors.password = 'This password is too long.'
  }
  const trimmedName = name.trim()
  if (!trimmedName) errors.name = 'Enter your full name.'
  else if (trimmedName.length > 100) errors.name = 'Full name must be 100 characters or fewer.'

  if (!registration?.studentId && !/^\d{8}$/.test(studentId.trim())) errors.studentId = 'Enter your 8-digit student ID.'

  if (!FACULTIES.includes(faculty)) errors.faculty = 'Select your faculty.'

  const trimmedPhone = phone.trim()
  const digits = trimmedPhone.replace(/\D/g, '')
  if (!trimmedPhone) {
    errors.phone = 'Enter your phone number.'
  } else if (
    trimmedPhone.length < 9 ||
    trimmedPhone.length > 15 ||
    !/^\+?[\d ]+$/.test(trimmedPhone) ||
    digits.length < 9
  ) {
    errors.phone = 'Enter 9 to 15 characters using digits, spaces and an optional leading + (at least 9 digits).'
  }
  return errors
}

export default function SignUp() {
  const { user, signIn } = useAuth()
  const navigate = useNavigate()
  const locationState = useLocation().state ?? {}
  const from = locationState.from

  const [credential, setCredential] = useState(() => locationState.credential ?? null)
  const [registration, setRegistration] = useState(() => locationState.registration ?? null)
  const [values, setValues] = useState(() => ({
    email: '',
    password: '',
    name: locationState.registration?.name ?? '',
    studentId: '',
    faculty: '',
    phone: '',
  }))
  const [step, setStep] = useState(0) // 0: step 1, nobody has moved yet
  const [errors, setErrors] = useState({})
  const [tried, setTried] = useState(false)
  const [message, setMessage] = useState('')
  const [conflict, setConflict] = useState(false)
  const [sending, setSending] = useState(false)

  if (user && !sending) return <Navigate to={HOME[user.role]} replace />

  async function handleGoogleCredential(nextCredential) {
    setMessage('')
    setConflict(false)
    setErrors({})
    setSending(true)
    try {
      const data = await api('/api/auth/google', {
        method: 'POST',
        body: { credential: nextCredential },
      })
      if (data.token && data.user) {
        signIn(data.token, data.user)
        navigate(destinationFor(data.user.role, from), { replace: true })
        return
      }
      if (data.registration) {
        setCredential(nextCredential)
        setRegistration(data.registration)
        setValues((current) => ({ ...current, name: data.registration.name || current.name, password: '' }))
        setTried(false)
        setSending(false)
        return
      }
      setMessage('Unexpected response from the server.')
      setSending(false)
    } catch (err) {
      setMessage(err.message)
      setSending(false)
    }
  }

  // Only a student.hcmus.edu.vn address confirmed by Google shows the student ID
  const askStudentId = !registration?.studentId

  const details = Boolean(registration) || step === 2
  const check = (next) =>
    Object.fromEntries(
      Object.entries(validate(next, registration)).filter(([name]) => details || ACCOUNT_FIELDS.includes(name)),
    )

  function goTo(next) {
    setStep(next)
    setTried(false)
    setErrors({})
    setMessage('')
    setConflict(false)
  }

  const change = (e) => {
    const next = { ...values, [e.target.name]: e.target.value }
    setValues(next)
    if (tried) setErrors(check(next))
  }

  async function submit(e) {
    e.preventDefault()
    setTried(true)
    setMessage('')
    setConflict(false)
    const found = check(values)
    setErrors(found)
    if (Object.keys(found).length) return
    if (!details) return goTo(2)

    setSending(true)
    try {
      const { token, user: newUser } = await api(registration ? '/api/auth/register' : '/api/auth/sign-up', {
        method: 'POST',
        body: {
          ...(registration ? { credential } : { email: values.email.trim(), password: values.password }),
          name: values.name.trim(),
          ...(askStudentId && { studentId: values.studentId.trim() }),
          faculty: values.faculty,
          phone: values.phone.trim(),
        },
      })
      signIn(token, newUser)
      navigate(destinationFor(newUser.role, from), { replace: true })
    } catch (err) {
      const { fields = {} } = err
      if (!registration && (err.status === 409 || ACCOUNT_FIELDS.some((name) => fields[name]))) setStep(1)
      if (err instanceof ApiError && err.status === 400) {
        setErrors(err.fields || {})
        setMessage(err.message)
      } else if (err instanceof ApiError && err.status === 401) {
        setCredential(null)
        setRegistration(null)
        setStep(1)
        setErrors({})
        setTried(false)
        setMessage(err.message)
      } else if (err instanceof ApiError && err.status === 409) {
        setConflict(true)
        setMessage(err.message || 'An account with this e-mail already exists. Sign in instead.')
      } else {
        setMessage(err.message)
      }
      setSending(false)
    }
  }

  const field = (name, label, { hint, ...props }) => {
    const id = `signup-${name}`
    return (
      <div className="field">
        <label htmlFor={id}>{label}</label>
        <input
          id={id}
          name={name}
          type="text"
          value={values[name]}
          onChange={change}
          aria-invalid={errors[name] ? true : undefined}
          aria-describedby={errors[name] ? `${id}-error` : hint ? `${id}-hint` : undefined}
          {...props}
        />
        {errors[name] ? (
          <p className="field-error" id={`${id}-error`}>
            {t(errors[name])}
          </p>
        ) : (
          hint && (
            <p className="muted" id={`${id}-hint`}>
              {hint}
            </p>
          )
        )}
      </div>
    )
  }

  const signInState = from ? { from } : undefined

  return (
    <section className="container page sign-in-page sign-up-page on-photo">
      <div className="auth-split">
        <div className="auth-visual">
          <div>
            <p className="auth-brand">
              <BrandMark />
              ClubFlow
            </p>
            <p className="auth-title">{t('Join the next recruitment round.')}</p>
            <p>{t('Create your student account with your e-mail or Google to apply and track your interviews.')}</p>
          </div>
        </div>

        <div className="auth-form-pane">
          <div>
            <h1>{t('Create an account')}</h1>
            <p className="muted">
              {registration
                ? t('Confirm your student details to finish setting up your account.')
                : details
                  ? t('Step 2 of 2: your student details.')
                  : t('Step 1 of 2: your sign-in details.')}
            </p>
          </div>

          {message && (
            <div className="alert" role="alert">
              <p>{t(message)}</p>
              {conflict && (
                <p className="signup-conflict-action">
                  <SlideLink to="/sign-in" back state={signInState}>
                    {t('Go to sign in')}
                  </SlideLink>
                </p>
              )}
            </div>
          )}

          <form className="form" onSubmit={submit} noValidate>
            {registration && (
              <dl className="signup-readonly">
                <div>
                  <dt>{t('E-mail')}</dt>
                  <dd>{registration.email}</dd>
                </div>
                {!askStudentId && (
                  <div>
                    <dt>{t('Student ID')}</dt>
                    <dd>{registration.studentId}</dd>
                  </div>
                )}
              </dl>
            )}

            {!details && (
              <>
                {field('email', t('E-mail'), { type: 'email', autoComplete: 'username', autoFocus: step === 1 })}
                {field('password', t('Password'), {
                  type: 'password',
                  autoComplete: 'new-password',
                  hint: t('At least 8 characters.'),
                })}
                <button className="btn btn-primary" type="submit" disabled={sending}>
                  {t('Next')}
                </button>
              </>
            )}

            {details && (
              <>
                {field('name', t('Full name'), { autoComplete: 'name', autoFocus: true })}
                <div className="signup-pair">
                  {askStudentId && field('studentId', t('Student ID'), { inputMode: 'numeric', autoComplete: 'off' })}
                  {field('phone', t('Phone'), { type: 'tel', autoComplete: 'tel' })}
                </div>

                <div className="field">
                  <label htmlFor="signup-faculty">{t('Faculty')}</label>
                  <SelectControl
                    id="signup-faculty"
                    name="faculty"
                    value={values.faculty}
                    onChange={change}
                    aria-invalid={errors.faculty ? true : undefined}
                    aria-describedby={errors.faculty ? 'signup-faculty-error' : undefined}
                  >
                    <option value="">{t('Select your faculty')}</option>
                    {FACULTIES.map((item) => (
                      <option key={item} value={item}>
                        {t(item)}
                      </option>
                    ))}
                  </SelectControl>
                  {errors.faculty && (
                    <p className="field-error" id="signup-faculty-error">
                      {t(errors.faculty)}
                    </p>
                  )}
                </div>

                <div className="btn-row">
                  {!registration && (
                    <button className="btn" type="button" onClick={() => goTo(1)} disabled={sending}>
                      {t('Back')}
                    </button>
                  )}
                  <button className="btn btn-primary" type="submit" disabled={sending}>
                    {sending ? t('Creating account…') : t('Create account')}
                  </button>
                </div>
              </>
            )}
          </form>

          {!details && <GoogleButton mode="sign-up" onCredential={handleGoogleCredential} disabled={sending} />}

          <p className="auth-switch">
            {t('Already have an account?')}{' '}
            <SlideLink to="/sign-in" back state={signInState}>
              {t('Sign in')}
            </SlideLink>
          </p>
        </div>
      </div>
    </section>
  )
}
