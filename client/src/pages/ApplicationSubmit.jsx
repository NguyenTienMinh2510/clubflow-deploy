import { WorkspaceArt } from '../components/Illustrations.jsx'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { EmptyState, ErrorState, Loading } from '../components/States.jsx'
import '../components/TimeGrid.css'
import { api } from '../lib/api.js'
import { useAuth } from '../lib/auth.jsx'
import { dateFormat, t } from '../lib/i18n.js'
import { useApi } from '../lib/useApi.js'
import { pdfContentError, validateApplication, wordCount } from './application-form.mjs'
import { ApplicationTime } from './application-view.jsx'
import './ApplicantApplications.css'

export default function ApplicationSubmit() {
  const [query] = useSearchParams()
  const campaignId = query.get('campaignId'),
    positionId = query.get('positionId')
  if (
    !campaignId ||
    !positionId ||
    query.getAll('campaignId').length !== 1 ||
    query.getAll('positionId').length !== 1
  ) {
    return (
      <section className="page applicant-applications">
        <h1>{t('Apply for a position')}</h1>
        <EmptyState title={t('Choose a campaign position')}>
          <p>{t("Open a position's Apply link to start your application.")}</p>
        </EmptyState>
        <Link className="btn" to="/campaign">
          {t('View recruitment campaign')}
        </Link>
        <Link className="btn" to="/applicant/applications">
          {t('My applications')}
        </Link>
      </section>
    )
  }
  return <SubmissionContext key={`${campaignId}:${positionId}`} campaignId={campaignId} positionId={positionId} />
}

function SubmissionContext({ campaignId, positionId }) {
  const campaign = useApi(`/api/campaigns/${encodeURIComponent(campaignId)}`)
  const profile = useApi('/api/auth/me')
  const failed = [campaign, profile].filter((query) => query.error)
  const position = campaign.data?.campaign.positions.find((item) => item.id === positionId)
  return (
    <section className="page applicant-applications">
      <div className="page-header">
        <h1>{t('Apply for a position')}</h1>
        <Link className="btn" to="/applicant/applications">
          {t('My applications')}
        </Link>
      </div>
      {campaign.loading || profile.loading ? (
        <Loading label={t('Loading the application form')} />
      ) : failed.length ? (
        <ErrorState
          title={t('The application form could not be loaded')}
          error={failed[0].error}
          onRetry={() => failed.forEach((query) => query.reload())}
        />
      ) : !position ? (
        <EmptyState title={t('Position unavailable')}>
          <p>
            {t('This position is not in the published campaign.')}{' '}
            <Link to="/campaign">{t('Choose an available position')}</Link>.
          </p>
        </EmptyState>
      ) : (
        <SubmissionForm campaign={campaign.data.campaign} position={position} profile={profile.data.user} />
      )}
    </section>
  )
}

const steps = [
  { title: 'Your information', names: ['email', 'phone'] },
  { title: 'CV and motivation', names: ['cv', 'statement'] },
  { title: 'Availability', names: ['windowIds'] },
]

const day = dateFormat({ timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'medium' })
const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', timeStyle: 'short' })

function availability(windows, selected) {
  const days = new Map()
  const durations = new Set()
  const ranges = []
  for (const window of [...windows].sort((a, b) => Date.parse(a.start) - Date.parse(b.start))) {
    const start = Date.parse(window.start)
    const end = Date.parse(window.end)
    const date = day.format(start)
    const hour = clock.format(start).split(':')[0] + ':00'
    if (!days.has(date)) days.set(date, new Map())
    const hours = days.get(date)
    if (!hours.has(hour)) hours.set(hour, [])
    hours.get(hour).push(window)
    durations.add((end - start) / 60000)
    if (!selected.includes(window.id)) continue
    const last = ranges.at(-1)
    if (last?.end === start) last.end = end
    else ranges.push({ start, end })
  }
  const text = ranges.map(({ start, end }) => {
    const overnight = day.format(start) !== day.format(end)
    const prefix = days.size > 1 || overnight ? `${day.format(start)} ` : ''
    return `${prefix}${clock.format(start)} – ${overnight ? day.format(end) + ' ' : ''}${clock.format(end)}`
  })
  const count =
    selected.length === 1
      ? t('{count} window selected', { count: selected.length })
      : t('{count} windows selected', { count: selected.length })
  return {
    days,
    minutes: durations.size === 1 ? [...durations][0] : null,
    summary: text.length ? t('{count}: {ranges}', { count, ranges: text.join(', ') }) : count,
  }
}

function SubmissionForm({ campaign, position, profile }) {
  const { token } = useAuth()
  const [values, setValues] = useState({
    email: profile.email,
    phone: profile.phone,
    statement: '',
    windowIds: [],
    cv: null,
  })
  const { days, minutes, summary } = availability(campaign.interviewWindows, values.windowIds)
  const [closedDuringSubmission, setClosedDuringSubmission] = useState(false)
  const [step, setStep] = useState(0)
  const [checkedThrough, setCheckedThrough] = useState(-1)
  const [serverFields, setServerFields] = useState({})
  const [fileError, setFileError] = useState(''),
    [error, setError] = useState(null)
  const [busy, setBusy] = useState(false),
    [created, setCreated] = useState(null)
  const [duplicate, setDuplicate] = useState(null),
    [duplicateError, setDuplicateError] = useState(null)
  const pending = useRef(false),
    fileVersion = useRef(0),
    formRef = useRef(null),
    painting = useRef(null),
    handled = useRef(false)
  useEffect(() => {
    const stop = () => {
      painting.current = null
    }
    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)
    window.addEventListener('blur', stop)
    return () => {
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('pointercancel', stop)
      window.removeEventListener('blur', stop)
    }
  }, [])
  const validation = validateApplication(values, campaign.interviewWindows)
  const visibleErrors = Object.fromEntries(
    steps
      .slice(0, checkedThrough + 1)
      .flatMap(({ names }) => names.filter((name) => validation[name]).map((name) => [name, validation[name]])),
  )
  const fields = { ...visibleErrors, ...(fileError ? { cv: fileError } : {}), ...serverFields }
  const disabled =
    busy || closedDuringSubmission || !campaign.acceptingApplications || campaign.interviewWindows.length < 3
  const allWindowIds = campaign.interviewWindows.map((w) => w.id)
  const allSelected = allWindowIds.length > 0 && allWindowIds.every((id) => values.windowIds.includes(id))
  function change(name, value) {
    setValues((current) => ({ ...current, [name]: value }))
    setServerFields((current) => {
      const next = { ...current }
      delete next[name]
      return next
    })
  }
  function setWindows(ids, on) {
    setValues((current) => ({
      ...current,
      windowIds: on
        ? [...new Set([...current.windowIds, ...ids])]
        : current.windowIds.filter((id) => !ids.includes(id)),
    }))
    setServerFields((current) => {
      if (!current.windowIds) return current
      const next = { ...current }
      delete next.windowIds
      return next
    })
  }
  async function chooseFile(file) {
    change('cv', file)
    setFileError('')
    const version = ++fileVersion.current
    if (checkedThrough >= 1 && file && !validateApplication({ ...values, cv: file }, campaign.interviewWindows).cv) {
      const message = await pdfContentError(file)
      if (fileVersion.current === version) setFileError(message)
    }
  }
  async function findDuplicate() {
    setDuplicateError(null)
    try {
      const { applications } = await api('/api/applications', { token })
      const existing = applications.find((item) => item.campaignId === campaign.id && item.positionId === position.id)
      if (!existing)
        throw new Error('The existing application could not be found. Open My applications or retry the lookup.')
      setDuplicate(existing)
    } catch (failure) {
      setDuplicateError(failure)
    }
  }
  function showStep(index, invalid = false) {
    setStep(index)
    requestAnimationFrame(() => {
      const panel = formRef.current?.querySelector('fieldset:not([hidden])')
      const target = invalid ? panel?.querySelector('[aria-invalid="true"]') : panel?.querySelector('legend')
      target?.focus()
    })
  }
  function firstError(errors) {
    return steps.findIndex(({ names }) => names.some((name) => errors[name]))
  }
  async function advance() {
    if (pending.current || disabled || created || duplicate) return
    pending.current = true
    setCheckedThrough((previous) => Math.max(previous, step))
    setError(null)
    setDuplicateError(null)
    const finalStep = step === steps.length - 1
    try {
      const invalid = { ...validation }
      if (step >= 1 && !invalid.cv) {
        setBusy(true)
        const message = await pdfContentError(values.cv)
        if (message) invalid.cv = message
        setFileError(message)
      }
      const index = firstError(invalid)
      if (index >= 0 && index <= step) {
        showStep(index, true)
        return
      }
      if (!finalStep) {
        showStep(step + 1)
        return
      }
      setBusy(true)
      setServerFields({})
      const body = new FormData()
      for (const key of ['email', 'phone', 'statement']) body.append(key, values[key])
      body.append('campaignId', campaign.id)
      body.append('positionId', position.id)
      body.append('windowIds', JSON.stringify(values.windowIds))
      body.append('cv', values.cv)
      const result = await api('/api/applications', { method: 'POST', token, body })
      setCreated(result.application)
    } catch (failure) {
      if (failure.status === 409 && failure.original === 'This campaign is not accepting applications.') {
        setClosedDuringSubmission(true)
      }
      setError(failure)
      setServerFields(failure.fields || {})
      const index = firstError(failure.fields || {})
      if (index >= 0) showStep(index, true)
      else requestAnimationFrame(() => formRef.current?.querySelector('[role="alert"]')?.focus())
      // The mock says it without the ID, the server adds it: "…position (A01)."
      if (failure.status === 409 && failure.original.startsWith('You already applied for this position'))
        await findDuplicate()
    } finally {
      pending.current = false
      setBusy(false)
    }
  }
  function submit(event) {
    event.preventDefault()
    if (step === steps.length - 1) advance()
  }
  const attrs = (name, help) => ({
    id: `application-${name}`,
    name,
    'aria-invalid': fields[name] ? true : undefined,
    'aria-describedby':
      [help, fields[name] ? `application-${name}-error` : null].filter(Boolean).join(' ') || undefined,
  })
  const fieldError = (name) =>
    fields[name] && (
      <p id={`application-${name}-error`} className="field-error">
        {t(fields[name])}
      </p>
    )
  if (created)
    return (
      <div className="card form">
        <div role="status">
          <h2>{t('Application submitted')}</h2>
          <p>{t('Application {id} for {position} has been received.', { id: created.id, position: position.title })}</p>
        </div>
        <p>{t('Your application and CV were saved together. Other applications remain separate.')}</p>
        <div className="btn-row">
          <Link className="btn" to="/campaign">
            {t('Explore other positions')}
          </Link>
          <Link className="btn btn-primary" to={`/applicant/applications/${encodeURIComponent(created.id)}`}>
            {t('View application {id}', { id: created.id })}
          </Link>
        </div>
      </div>
    )
  return (
    <div className="submission-layout">
      <aside className="card form application-intro">
        <h2>{position.title}</h2>
        <p>
          {campaign.name} · {position.department}
        </p>
        <p>
          {campaign.closedEarlyAt ? (
            <>
              {t('Applications closed early on')} <ApplicationTime value={campaign.closedEarlyAt} />{' '}
              {t('(Vietnam time).')}
            </>
          ) : closedDuringSubmission ? (
            t('Applications are closed.')
          ) : campaign.acceptingApplications ? (
            <>
              {t('Applications close')} <ApplicationTime value={campaign.closesAt} /> {t('(Vietnam time).')}
            </>
          ) : (
            t('Applications are not open.')
          )}
        </p>
        <details open className="application-directions">
          <summary>{t('Application instructions')}</summary>
          <p>{campaign.instructions}</p>
        </details>
        <ul>
          <li>{t('PDF CV up to 4 MB')}</li>
          <li>{t('Up to 300 words')}</li>
          <li>{t('At least 3 interview windows')}</li>
        </ul>
        <WorkspaceArt kind="document" />
      </aside>
      <div className="form submission-main">
        {!campaign.acceptingApplications && (
          <p className="alert" role="status">
            {t(
              'This campaign is not accepting applications. Existing applications remain available in My applications.',
            )}
          </p>
        )}
        {campaign.interviewWindows.length < 3 && (
          <p className="alert" role="status">
            {t(
              'There are fewer than three offered windows. Submission is unavailable until the campaign provides enough choices.',
            )}
          </p>
        )}
        {duplicate ? (
          <div className="card form" role="status">
            <h2>{t('You already applied for this position')}</h2>
            <p>{t('Your existing application {id} has been preserved.', { id: duplicate.id })}</p>
            <Link className="btn btn-primary" to={`/applicant/applications/${encodeURIComponent(duplicate.id)}`}>
              {t('Open existing application {id}', { id: duplicate.id })}
            </Link>
          </div>
        ) : null}
        <form ref={formRef} className="form" onSubmit={submit} noValidate aria-busy={busy}>
          <p className="application-step-label" aria-live="polite">
            {t('Step {current} of {total} · {title}', {
              current: step + 1,
              total: steps.length,
              title: t(steps[step].title),
            })}
          </p>
          <ol className="application-steps" aria-label={t('Application progress')}>
            {steps.map(({ title, names }, index) => (
              <li key={title} aria-current={index === step ? 'step' : undefined} className={index < step ? 'past' : ''}>
                <span className="progress-number">
                  {index < step ? (
                    <>
                      <span className="visually-hidden">{t('Completed step {step}', { step: index + 1 })}</span>
                      <span aria-hidden="true">✓</span>
                    </>
                  ) : (
                    <>
                      <span className="visually-hidden">{t('Step {step}', { step: index + 1 })}</span>
                      <span aria-hidden="true">{index + 1}</span>
                    </>
                  )}
                </span>
                <strong>{t(title)}</strong>
                {names.some((name) => fields[name]) && <span className="field-error">{t('Check this step')}</span>}
              </li>
            ))}
          </ol>
          <fieldset hidden={step !== 0} className="card form" disabled={busy || Boolean(duplicate)}>
            <legend tabIndex={-1}>{t('Applicant information')}</legend>
            <div className="application-form-grid application-identity">
              {[
                ['name', 'Full name'],
                ['studentId', 'Student ID'],
                ['faculty', 'Faculty'],
              ].map(([key, label]) => (
                <div className="field" key={key}>
                  <label htmlFor={`application-profile-${key}`}>{t(label)}</label>
                  <input id={`application-profile-${key}`} value={t(profile[key])} readOnly />
                </div>
              ))}
            </div>
            <div className="application-form-grid">
              <div className="field">
                <label htmlFor="application-email">{t('Email')}</label>
                <input
                  {...attrs('email')}
                  type="email"
                  autoComplete="email"
                  value={values.email}
                  onChange={(event) => change('email', event.target.value)}
                  required
                />
                {fieldError('email')}
              </div>
              <div className="field">
                <label htmlFor="application-phone">{t('Phone')}</label>
                <input
                  {...attrs('phone')}
                  type="tel"
                  autoComplete="tel"
                  value={values.phone}
                  onChange={(event) => change('phone', event.target.value)}
                  required
                />
                {fieldError('phone')}
              </div>
            </div>
            <p>
              {t('Only email and phone can be changed for this application. Your account profile stays unchanged.')}
            </p>
          </fieldset>
          <fieldset hidden={step !== 1} className="card form" disabled={busy || Boolean(duplicate)}>
            <legend tabIndex={-1}>{t('CV and motivation')}</legend>
            <div className="field">
              <label htmlFor="application-cv">{t('CV (PDF)')}</label>
              <p id="application-cv-help">
                {t('One nonempty PDF, at most 4 MB. Your CV is accessible only to authorized users.')}
              </p>
              <input
                {...attrs('cv', 'application-cv-help')}
                type="file"
                accept=".pdf,application/pdf"
                onChange={(event) => chooseFile(event.target.files[0] || null)}
                required
              />
              {fieldError('cv')}
            </div>
            <div className="field">
              <label htmlFor="application-statement">{t('Motivation statement')}</label>
              <p id="application-statement-help">{t('Required. At most 300 whitespace-separated words.')}</p>
              <textarea
                {...attrs('statement', 'application-statement-help application-word-count')}
                rows={7}
                value={values.statement}
                onChange={(event) => change('statement', event.target.value)}
                required
              />
              <p id="application-word-count">{t('{count} / 300 words', { count: wordCount(values.statement) })}</p>
              {fieldError('statement')}
            </div>
          </fieldset>
          <fieldset
            hidden={step !== 2}
            className="card form"
            disabled={busy || Boolean(duplicate)}
            aria-invalid={fields.windowIds ? true : undefined}
            aria-describedby={`application-windows-help${fields.windowIds ? ' application-windowIds-error' : ''}`}
          >
            <legend tabIndex={-1}>{t('Interview availability')}</legend>
            <p id="application-windows-help">
              {t(
                'Choose at least three distinct windows. All times are Vietnam time; your interview is assigned later.',
              )}
            </p>

            <div className="time-grid">
              <div className="btn-row">
                <button
                  className="btn"
                  type="button"
                  disabled={allSelected}
                  onClick={() => setWindows(allWindowIds, true)}
                >
                  {t('Select all')}
                </button>
                <button
                  className="btn btn-end"
                  type="button"
                  disabled={!values.windowIds.length}
                  onClick={() => change('windowIds', [])}
                >
                  {t('Clear all')}
                </button>
              </div>
              <p className="time-grid-hint">
                {t('Click a time, drag over several, or click an hour for the whole row.')}
              </p>
              {[...days].map(([date, hours], index) => (
                <div className="availability-day" key={date}>
                  <strong>{t('{date} · Vietnam time', { date })}</strong>
                  {index === 0 && minutes !== null && (
                    <p className="availability-duration">
                      {minutes === 1
                        ? t('Times shown are start times. Each window lasts {minutes} minute.', { minutes })
                        : t('Times shown are start times. Each window lasts {minutes} minutes.', { minutes })}
                    </p>
                  )}
                  <div
                    className={minutes === null ? 'time-grid-rows full-ranges' : 'time-grid-rows'}
                    role="group"
                    aria-label={t('Interview times on {date}', { date })}
                    tabIndex={index === 0 && fields.windowIds ? -1 : undefined}
                    aria-invalid={fields.windowIds ? true : undefined}
                    aria-describedby={fields.windowIds ? 'application-windowIds-error' : undefined}
                  >
                    {[...hours].map(([hour, windows]) => {
                      const ids = windows.map((w) => w.id)
                      const all = ids.every((id) => values.windowIds.includes(id))
                      return (
                        <div className="time-grid-row" key={hour}>
                          <button
                            className="time-grid-hour"
                            type="button"
                            aria-label={
                              all
                                ? t('Clear {hour} windows on {date}', { hour, date })
                                : t('Select {hour} windows on {date}', { hour, date })
                            }
                            onClick={() => setWindows(ids, !all)}
                          >
                            {hour}
                          </button>
                          {windows.map((window) => {
                            const start = clock.format(Date.parse(window.start))
                            const range = `${start} – ${clock.format(Date.parse(window.end))}`
                            const on = values.windowIds.includes(window.id)
                            return (
                              <button
                                key={window.id}
                                className="time-grid-cell"
                                type="button"
                                aria-pressed={on}
                                aria-label={days.size > 1 ? `${date}, ${range}` : range}
                                onPointerDown={(event) => {
                                  handled.current = event.pointerType === 'mouse' && event.button === 0
                                  if (!handled.current) return
                                  painting.current = !on
                                  setWindows([window.id], !on)
                                }}
                                onPointerEnter={(event) => {
                                  if (painting.current === null) return
                                  if (event.pointerType !== 'mouse' || !(event.buttons & 1)) {
                                    painting.current = null
                                    return
                                  }
                                  setWindows([window.id], painting.current)
                                }}
                                onClick={(event) => {
                                  // detail 0: keyboard or assistive technology
                                  if (event.detail && handled.current) return
                                  setWindows([window.id], !on)
                                }}
                              >
                                {minutes === null ? range : start}
                              </button>
                            )
                          })}
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
            <p className="selection-total" role="status">
              {summary}
            </p>
            {fieldError('windowIds')}
            <div className="application-summary">
              <strong>{t('Application summary')}</strong>
              <p>
                {position.title} · {values.cv?.name} · {t('{count} words', { count: wordCount(values.statement) })} ·{' '}
                {summary}
              </p>
            </div>
          </fieldset>
          {error && !duplicate && (
            <div className="alert" role="alert" tabIndex={-1}>
              <p>{error.message}</p>
              {Object.entries(serverFields)
                .filter(([key]) => !['email', 'phone', 'cv', 'statement', 'windowIds'].includes(key))
                .map(([key, message]) => (
                  <p key={key}>{message}</p>
                ))}
              <p>{t('Your entered information and selected file have been retained.')}</p>
            </div>
          )}
          {duplicateError && (
            <ErrorState
              title={t('The existing application could not be loaded')}
              error={{ ...duplicateError, message: t(duplicateError.message) }}
              onRetry={findDuplicate}
            />
          )}
          {busy && (
            <p role="status">{step === 2 ? t('Submitting your application. Please wait.') : t('Checking your CV…')}</p>
          )}
          <div className="btn-row">
            {step > 0 && (
              <button
                className="btn"
                type="button"
                disabled={busy || Boolean(duplicate)}
                onClick={() => showStep(step - 1)}
              >
                {t('Back')}
              </button>
            )}
            {step < 2 ? (
              <button
                key="next"
                className="btn btn-primary"
                type="button"
                disabled={disabled || Boolean(duplicate)}
                onClick={advance}
              >
                {t('Next')}
              </button>
            ) : (
              <button
                key="submit"
                className="btn btn-primary btn-success"
                type="submit"
                disabled={disabled || Boolean(duplicate)}
              >
                {busy
                  ? t('Submitting…')
                  : error && error.status !== 400 && error.status !== 409
                    ? t('Retry submission')
                    : t('Submit application')}
              </button>
            )}
          </div>
          <Link className="application-return" to="/applicant/applications">
            {t('Back to My applications')}
          </Link>
        </form>
      </div>
    </div>
  )
}
