import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import GoogleButton from '../components/GoogleButton.jsx'
import SelectControl from '../components/SelectControl.jsx'
import SlideLink from '../components/SlideLink.jsx'
import { api, ApiError } from '../lib/api.js'
import { HOME, useAuth } from '../lib/auth.jsx'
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

function destinationFor(role, from) {
  const home = HOME[role]
  const path = from?.split(/[?#]/)[0]
  return path === home || path?.startsWith(home + '/') ? from : home
}

function validate({ name, studentId, faculty, phone }, askStudentId) {
  const errors = {}
  const trimmedName = name.trim()
  if (!trimmedName) errors.name = 'Enter your full name.'
  else if (trimmedName.length > 100) errors.name = 'Full name must be 100 characters or fewer.'

  if (askStudentId && !/^\d{8}$/.test(studentId.trim())) errors.studentId = 'Enter your 8-digit student ID.'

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
    name: locationState.registration?.name ?? '',
    studentId: '',
    faculty: '',
    phone: '',
  }))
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
        setValues({ name: data.registration.name ?? '', studentId: '', faculty: '', phone: '' })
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

  // A clc.fitus.edu.vn address does not show the student ID, so the student types it
  const askStudentId = Boolean(registration) && !registration.studentId

  const change = (e) => {
    const next = { ...values, [e.target.name]: e.target.value }
    setValues(next)
    if (tried) setErrors(validate(next, askStudentId))
  }

  async function submit(e) {
    e.preventDefault()
    setTried(true)
    setMessage('')
    setConflict(false)
    const found = validate(values, askStudentId)
    setErrors(found)
    if (Object.keys(found).length) return

    setSending(true)
    try {
      const { token, user: newUser } = await api('/api/auth/register', {
        method: 'POST',
        body: {
          credential,
          name: values.name.trim(),
          ...(askStudentId && { studentId: values.studentId.trim() }),
          faculty: values.faculty,
          phone: values.phone.trim(),
        },
      })
      signIn(token, newUser)
      navigate(destinationFor(newUser.role, from), { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) {
        setErrors(err.fields || {})
        setMessage(err.message)
      } else if (err instanceof ApiError && err.status === 401) {
        setCredential(null)
        setRegistration(null)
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

  const signInState = from ? { from } : undefined

  return (
    <section className="container page sign-in-page sign-up-page on-photo">
      <div className="auth-split">
        <div className="auth-visual">
          <div>
            <p className="eyebrow">ClubFlow</p>
            <p className="auth-title">Join the next recruitment round.</p>
            <p>Create your student account with your school Google e-mail to apply and track your interviews.</p>
          </div>
        </div>

        <div className="auth-form-pane">
          <div>
            <h1>Create an account</h1>
            {registration ? (
              <p className="muted">Confirm your student details to finish setting up your account.</p>
            ) : (
              <p className="muted">
                Use your school Google account: an address ending in @student.hcmus.edu.vn or @clc.fitus.edu.vn.
              </p>
            )}
          </div>

          {message && (
            <div className="alert" role="alert">
              <p>{message}</p>
              {conflict && (
                <p className="signup-conflict-action">
                  <SlideLink to="/sign-in" back state={signInState}>
                    Go to sign in
                  </SlideLink>
                </p>
              )}
            </div>
          )}

          {!registration ? (
            <GoogleButton mode="sign-up" onCredential={handleGoogleCredential} disabled={sending} />
          ) : (
            <form className="form" onSubmit={submit} noValidate>
              <dl className="signup-readonly">
                <div>
                  <dt>E-mail</dt>
                  <dd>{registration.email}</dd>
                </div>
                {!askStudentId && (
                  <div>
                    <dt>Student ID</dt>
                    <dd>{registration.studentId}</dd>
                  </div>
                )}
              </dl>

              <div className="field">
                <label htmlFor="signup-name">Full name</label>
                <input
                  id="signup-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={values.name}
                  onChange={change}
                  aria-invalid={errors.name ? true : undefined}
                  aria-describedby={errors.name ? 'signup-name-error' : undefined}
                />
                {errors.name && (
                  <p className="field-error" id="signup-name-error">
                    {errors.name}
                  </p>
                )}
              </div>

              {askStudentId && (
                <div className="field">
                  <label htmlFor="signup-student-id">Student ID</label>
                  <input
                    id="signup-student-id"
                    name="studentId"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    value={values.studentId}
                    onChange={change}
                    aria-invalid={errors.studentId ? true : undefined}
                    aria-describedby={errors.studentId ? 'signup-student-id-error' : undefined}
                  />
                  {errors.studentId && (
                    <p className="field-error" id="signup-student-id-error">
                      {errors.studentId}
                    </p>
                  )}
                </div>
              )}

              <div className="field">
                <label htmlFor="signup-faculty">Faculty</label>
                <SelectControl
                  id="signup-faculty"
                  name="faculty"
                  value={values.faculty}
                  onChange={change}
                  aria-invalid={errors.faculty ? true : undefined}
                  aria-describedby={errors.faculty ? 'signup-faculty-error' : undefined}
                >
                  <option value="">Select your faculty</option>
                  {FACULTIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </SelectControl>
                {errors.faculty && (
                  <p className="field-error" id="signup-faculty-error">
                    {errors.faculty}
                  </p>
                )}
              </div>

              <div className="field">
                <label htmlFor="signup-phone">Phone</label>
                <input
                  id="signup-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  value={values.phone}
                  onChange={change}
                  aria-invalid={errors.phone ? true : undefined}
                  aria-describedby={errors.phone ? 'signup-phone-error' : undefined}
                />
                {errors.phone && (
                  <p className="field-error" id="signup-phone-error">
                    {errors.phone}
                  </p>
                )}
              </div>

              <button className="btn btn-primary" type="submit" disabled={sending}>
                {sending ? 'Creating account…' : 'Create account'}
              </button>
            </form>
          )}

          <p className="auth-switch">
            Already have an account?{' '}
            <SlideLink to="/sign-in" back state={signInState}>
              Sign in
            </SlideLink>
          </p>
        </div>
      </div>
    </section>
  )
}
