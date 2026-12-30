import CampaignName from '../components/CampaignName.jsx'
import SelectControl from '../components/SelectControl.jsx'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ErrorState, Loading } from '../components/States.jsx'
import { api } from '../lib/api.js'
import { useAuth } from '../lib/auth.jsx'
import { t } from '../lib/i18n.js'
import { useInterviewResource } from './useInterviewResource.js'
import { assessmentBody, assessmentErrors, interviewTime, SCORE_METRICS } from './interview-assessment.js'
import './InterviewerSchedule.css'

const METRIC_LABELS = { fit: 'Fit', communication: 'Communication', motivation: 'Motivation' }

export default function InterviewAssessment() {
  const { interviewId } = useParams()
  const { token } = useAuth()
  // A new identity unmounts forms, in-flight requests and protected Blob URLs immediately.
  return <InterviewDetail key={`${token}:${interviewId}`} interviewId={interviewId} />
}

function InterviewDetail({ interviewId }) {
  const path = `/api/interviews/${encodeURIComponent(interviewId)}`
  const detail = useInterviewResource(path)
  return (
    <section className="page interview-page">
      <Link className="btn" to="/interviewer/interviews">
        {t('Back to my interviews')}
      </Link>
      <h1>{t('Interview detail and assessment')}</h1>
      {detail.loading ? (
        <Loading label={t('Loading interview detail')} />
      ) : detail.error ? (
        <ErrorState error={detail.error} onRetry={detail.reload} title={t('Interview unavailable')} />
      ) : (
        <div className="assessment-layout">
          <section className="card" aria-labelledby="interview-applicant">
            <h2 id="interview-applicant">{detail.data.interview.applicant.name}</h2>
            <InterviewInformation interview={detail.data.interview} />
            <InterviewCV applicationId={detail.data.interview.applicationId} />
          </section>
          <Assessment interview={detail.data.interview} path={path} />
        </div>
      )}
    </section>
  )
}

function InterviewInformation({ interview }) {
  return (
    <dl className="interview-information">
      <div>
        <dt>{t('Application')}</dt>
        <dd>{interview.applicationId}</dd>
      </div>
      <div>
        <dt>{t('Student ID')}</dt>
        <dd>{interview.applicant.studentId}</dd>
      </div>
      <div>
        <dt>{t('Campaign')}</dt>
        <dd>
          <CampaignName id={interview.campaignId} />
        </dd>
      </div>
      <div>
        <dt>{t('Position')}</dt>
        <dd>{interview.position.title}</dd>
      </div>
      <div>
        <dt>{t('Start (UTC+7)')}</dt>
        <dd>
          <time dateTime={interview.start}>{interviewTime(interview.start)}</time>
        </dd>
      </div>
      <div>
        <dt>{t('End (UTC+7)')}</dt>
        <dd>
          <time dateTime={interview.end}>{interviewTime(interview.end)}</time>
        </dd>
      </div>
      <div>
        <dt>{t('Room')}</dt>
        <dd>{interview.room.name}</dd>
      </div>
      <div>
        <dt>{t('Schedule')}</dt>
        <dd>
          <span className="badge badge-success">{t('Confirmed')}</span>
        </dd>
      </div>
    </dl>
  )
}

function InterviewCV({ applicationId }) {
  const { token } = useAuth()
  const [state, setState] = useState({})
  const request = useRef(null)
  const blobUrl = useRef(null)
  useEffect(
    () => () => {
      request.current?.abort()
      if (blobUrl.current) URL.revokeObjectURL(blobUrl.current)
    },
    [],
  )
  async function load() {
    if (request.current) return
    const controller = new AbortController()
    request.current = controller
    setState({ loading: true })
    try {
      const blob = await api(`/api/applications/${encodeURIComponent(applicationId)}/cv`, {
        token,
        signal: controller.signal,
      })
      if (controller.signal.aborted) return
      blobUrl.current = URL.createObjectURL(blob)
      setState({ url: blobUrl.current })
    } catch (error) {
      if (!controller.signal.aborted) setState({ error })
    } finally {
      if (request.current === controller) request.current = null
    }
  }
  return (
    <div className="interview-cv">
      <h3>{t('Applicant CV')}</h3>
      {state.error ? (
        <div role="alert">
          <p>{state.error.message}</p>
          <button className="btn" type="button" onClick={load}>
            {t('Retry CV')}
          </button>
        </div>
      ) : state.url ? (
        <a className="btn" href={state.url} download={`${applicationId}-CV.pdf`}>
          {t('Download CV (PDF)')}
        </a>
      ) : (
        <button className="btn" type="button" disabled={state.loading} onClick={load}>
          {state.loading ? t('Loading CV…') : t('Load CV')}
        </button>
      )}
      <p role="status">
        {state.loading
          ? t('Loading the protected PDF.')
          : t('CV access is checked against your assignment on every request.')}
      </p>
    </div>
  )
}

function Assessment({ interview, path }) {
  const resource = useInterviewResource(`${path}/assessment`)
  return (
    <section className="card" aria-labelledby="assessment-heading">
      <h2 id="assessment-heading">{t('Assessment')}</h2>
      {resource.loading ? (
        <Loading label={t('Loading existing assessment')} />
      ) : resource.error ? (
        <ErrorState error={resource.error} onRetry={resource.reload} title={t('Assessment could not be loaded')} />
      ) : (
        <AssessmentForm key={resource.key} interview={interview} path={path} initial={resource.data.assessment} />
      )}
    </section>
  )
}

function AssessmentForm({ interview, path, initial }) {
  const { token } = useAuth()
  const [assessment, setAssessment] = useState(initial)
  const [values, setValues] = useState({ comment: '', fit: '', communication: '', motivation: '', recommendation: '' })
  const [badInput, setBadInput] = useState({})
  const [attempted, setAttempted] = useState(false)
  const [serverFields, setServerFields] = useState({})
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [needsReconcile, setNeedsReconcile] = useState(false)
  const lock = useRef(false)
  const controller = useRef(null)
  const form = useRef(null)
  useEffect(() => () => controller.current?.abort(), [])
  const errors = { ...(attempted ? assessmentErrors(values, badInput) : {}), ...serverFields }
  const fieldProps = (name) => ({
    'aria-invalid': !!(errors[name] || (name.startsWith('scores.') && errors.scores)),
    'aria-describedby': errors[name]
      ? `assessment-${name}-error`
      : name.startsWith('scores.') && errors.scores
        ? 'assessment-scores-error'
        : undefined,
  })
  const fieldError = (name) =>
    errors[name] && (
      <p className="field-error" id={`assessment-${name}-error`}>
        {errors[name]}
      </p>
    )
  function change(name, value, invalidNumber = false) {
    setValues((current) => ({ ...current, [name]: value }))
    if (SCORE_METRICS.includes(name)) setBadInput((current) => ({ ...current, [name]: invalidNumber }))
    const field = SCORE_METRICS.includes(name) ? `scores.${name}` : name
    setServerFields((current) => {
      const next = { ...current }
      delete next[field]
      if (SCORE_METRICS.includes(name)) delete next.scores
      return next
    })
  }
  async function reconcile(signal) {
    setNeedsReconcile(true)
    const result = await api(`${path}/assessment`, { token, signal })
    if (signal.aborted) return
    setAssessment(result.assessment)
    setNeedsReconcile(false)
    if (result.assessment)
      setNotice('The saved assessment is shown below. Only one assessment is permitted per interview.')
  }
  async function recover() {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    const active = new AbortController()
    controller.current = active
    try {
      await reconcile(active.signal)
    } catch (failure) {
      if (!active.signal.aborted) setError(failure)
    } finally {
      if (!active.signal.aborted) {
        lock.current = false
        setBusy(false)
      }
    }
  }
  async function submit(event) {
    event.preventDefault()
    if (lock.current || assessment || needsReconcile) return
    setAttempted(true)
    setServerFields({})
    const invalidNumbers = Object.fromEntries(
      SCORE_METRICS.map((metric) => [metric, form.current.querySelector(`#assessment-${metric}`).validity.badInput]),
    )
    setBadInput(invalidNumbers)
    if (Object.keys(assessmentErrors(values, invalidNumbers)).length) {
      requestAnimationFrame(() => form.current?.querySelector('[aria-invalid="true"]')?.focus())
      return
    }
    lock.current = true
    setBusy(true)
    setError(null)
    setNotice('')
    const active = new AbortController()
    controller.current = active
    try {
      const result = await api(`${path}/assessment`, {
        token,
        method: 'POST',
        body: assessmentBody(values),
        signal: active.signal,
      })
      if (!result?.assessment) throw new Error('The assessment response could not be read. Checking the saved record.')
      if (!active.signal.aborted) {
        setAssessment(result.assessment)
        setNotice('Assessment submitted.')
      }
    } catch (failure) {
      if (active.signal.aborted) return
      setError(failure)
      if (failure.status === 400) {
        setServerFields(failure.fields || {})
        requestAnimationFrame(() => form.current?.querySelector('[aria-invalid="true"]')?.focus())
      }
      // A successful write may lose its response or fail during body decoding.
      // Treat all 5xx and statusless decode failures as uncertain outcomes too.
      if (failure.status == null || failure.status === 0 || failure.status === 409 || failure.status >= 500) {
        try {
          await reconcile(active.signal)
        } catch (readError) {
          if (!active.signal.aborted) setError(readError)
        }
      }
    } finally {
      if (!active.signal.aborted) {
        lock.current = false
        setBusy(false)
      }
    }
  }
  if (assessment)
    return (
      <>
        {notice && <p role="status">{t(notice)}</p>}
        <p>
          <span className="badge badge-success">{t('Assessment submitted')}</span>
        </p>
        <p>
          {t('Submitted')} <time dateTime={assessment.submittedAt}>{interviewTime(assessment.submittedAt)}</time>
        </p>
        <h3>{t('Written assessment')}</h3>
        <p className="interview-comment">{assessment.comment}</p>
        <dl className="interview-information">
          {SCORE_METRICS.map((metric) => (
            <div key={metric}>
              <dt className="interview-capitalize">{t(METRIC_LABELS[metric])}</dt>
              <dd>{assessment.scores[metric] ?? t('Not provided')}</dd>
            </div>
          ))}
          <div>
            <dt>{t('Recommendation')}</dt>
            <dd>
              {assessment.recommendation
                ? assessment.recommendation === 'pass'
                  ? t('Pass')
                  : t('Fail')
                : t('Not provided')}
            </dd>
          </div>
        </dl>
        <p>
          {t('Recommendations are internal. Final recruitment decisions are recorded separately by the Executive.')}
        </p>
      </>
    )
  // A true schedule flag with a null read is inconsistent; never offer a second create.
  if (interview.assessmentSubmitted && !initial)
    return (
      <div role="alert">
        <p>{t('The schedule reports an existing assessment. Check the saved assessment before continuing.')}</p>
        <button className="btn" type="button" disabled={busy} onClick={recover}>
          {t('Check saved assessment')}
        </button>
      </div>
    )
  return (
    <form className="form interview-form" ref={form} onSubmit={submit} noValidate aria-busy={busy}>
      <p>
        {t(
          'Submit once. A submitted assessment cannot be changed. The server decides whether it accepts it. Scores and a recommendation are optional.',
        )}
      </p>
      {error && (
        <p className="alert" role="alert">
          {t(error.message)}
        </p>
      )}
      {needsReconcile && (
        <div role="alert">
          <p>{t('Check whether an assessment was saved before submitting again. Your draft is retained.')}</p>
          <button className="btn" type="button" disabled={busy} onClick={recover}>
            {t('Check saved assessment')}
          </button>
        </div>
      )}
      <div className="field">
        <label htmlFor="assessment-comment">{t('Written assessment (required)')}</label>
        <textarea
          id="assessment-comment"
          required
          rows={6}
          value={values.comment}
          disabled={busy}
          onChange={(event) => change('comment', event.target.value)}
          {...fieldProps('comment')}
        />
        {fieldError('comment')}
      </div>
      <fieldset disabled={busy}>
        <legend>{t('Optional scores (1–5)')}</legend>
        {SCORE_METRICS.map((metric) => (
          <div className="field" key={metric}>
            <label htmlFor={`assessment-${metric}`}>{t(METRIC_LABELS[metric])}</label>
            <input
              id={`assessment-${metric}`}
              type="number"
              min="1"
              max="5"
              step="1"
              value={values[metric]}
              onChange={(event) => change(metric, event.target.value, event.target.validity.badInput)}
              {...fieldProps(`scores.${metric}`)}
            />
            {fieldError(`scores.${metric}`)}
          </div>
        ))}
        {errors.scores && (
          <p className="field-error" id="assessment-scores-error" role="alert">
            {errors.scores}
          </p>
        )}
      </fieldset>
      <div className="field">
        <label htmlFor="assessment-recommendation">{t('Recommendation (optional)')}</label>
        <SelectControl
          id="assessment-recommendation"
          value={values.recommendation}
          disabled={busy}
          onChange={(event) => change('recommendation', event.target.value)}
          {...fieldProps('recommendation')}
        >
          <option value="">{t('No recommendation')}</option>
          <option value="pass">{t('Pass')}</option>
          <option value="fail">{t('Fail')}</option>
        </SelectControl>
        {fieldError('recommendation')}
      </div>
      <button className="btn btn-primary btn-success" type="submit" disabled={busy || needsReconcile}>
        {busy ? t('Checking assessment…') : t('Submit Assessment')}
      </button>
    </form>
  )
}
