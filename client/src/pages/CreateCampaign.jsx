import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import DateTimeField from '../components/DateTimeField.jsx'
import { ErrorState, Loading } from '../components/States.jsx'
import { api } from '../lib/api.js'
import { useAuth } from '../lib/auth.jsx'
import { openCalendar } from '../lib/openCalendar.js'
import { useApi } from '../lib/useApi.js'
import { rememberCampaign } from '../lib/useCampaign.js'
import { revealFormErrors } from './revealFormErrors.js'
import './CampaignEditor.css'
import './CampaignSetupForms.css'

const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'long', timeStyle: 'short' })
const vietnamDate = (value) => new Date(Date.parse(value) + 7 * 60 * 60 * 1000).toISOString().slice(0, 10)

export default function CreateCampaign() {
  const list = useApi('/api/executive/campaigns')
  return (
    <section className="page campaign-editor">
      <h1>Create recruitment campaign</h1>
      {list.loading ? (
        <Loading label="Loading campaigns" />
      ) : list.error ? (
        <ErrorState error={list.error} onRetry={list.reload} title="Campaigns could not be loaded" />
      ) : (
        <NewCampaignForm now={list.data.now} takenDates={list.data.campaigns.map((c) => c.interviewDate)} />
      )}
    </section>
  )
}

function check(values, takenDates) {
  const errors = {}
  if (!values.club.trim()) errors.club = 'Enter the club name.'
  if (!values.name.trim()) errors.name = 'Enter the campaign name.'
  if (!values.opensAt) errors.opensAt = 'Choose the opening date.'
  if (!values.closesAt) errors.closesAt = 'Choose the closing date.'
  else if (values.opensAt && values.closesAt <= values.opensAt) errors.closesAt = 'Closing must be after opening.'
  if (!values.interviewDate) errors.interviewDate = 'Choose the interview date.'
  else if (values.closesAt && values.interviewDate <= values.closesAt.slice(0, 10))
    errors.interviewDate = 'Interview date must be after the acceptance period.'
  else if (takenDates.includes(values.interviewDate))
    errors.interviewDate = 'Another campaign already interviews on this date.'
  return errors
}

function NewCampaignForm({ now, takenDates }) {
  const { token } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState({
    club: '',
    name: '',
    opensAt: `${vietnamDate(now)}T00:00:00`,
    closesAt: '',
    interviewDate: '',
  })
  const [tried, setTried] = useState(false)
  const [serverFields, setServerFields] = useState({})
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const errors = { ...(tried && check(values, takenDates)), ...serverFields }

  function change(name, value) {
    setValues((current) => ({ ...current, [name]: value }))
    setServerFields((current) => Object.fromEntries(Object.entries(current).filter(([key]) => key !== name)))
  }

  async function submit(event) {
    event.preventDefault()
    const element = event.currentTarget
    if (sending) return
    setTried(true)
    setMessage('')
    setServerFields({})
    if (Object.keys(check(values, takenDates)).length) return revealFormErrors(element)
    setSending(true)
    try {
      const { campaign } = await api('/api/executive/campaigns', {
        method: 'POST',
        token,
        body: { ...values, opensAt: `${values.opensAt}+07:00`, closesAt: `${values.closesAt}+07:00` },
      })
      rememberCampaign(campaign.id)
      navigate('/executive/campaign')
    } catch (error) {
      setServerFields(error.fields || {})
      if (error.fields) revealFormErrors(element)
      setMessage(error.message)
      setSending(false)
    }
  }

  const field = (name, label, props) => {
    const id = `new-campaign-${name}`
    return (
      <div className="field">
        <label htmlFor={id}>{label}</label>
        <input
          id={id}
          name={name}
          value={values[name]}
          onChange={(event) => change(name, event.target.value)}
          aria-invalid={errors[name] ? true : undefined}
          aria-describedby={errors[name] ? `${id}-error` : undefined}
          {...props}
        />
        {errors[name] && (
          <p className="field-error" id={`${id}-error`}>
            {errors[name]}
          </p>
        )}
      </div>
    )
  }

  return (
    <form className="card form" onSubmit={submit} noValidate>
      <p>
        This saves a private draft. Next, add positions, then interview times and interviewers, then publish. All times
        use Vietnam time; ClubFlow's clock now reads {clock.format(new Date(now))}.
      </p>
      <fieldset className="campaign-editor-grid new-campaign-fields" disabled={sending}>
        <legend className="visually-hidden">Campaign details</legend>
        {field('club', 'Club name')}
        {field('name', 'Campaign name')}
        {[
          ['opensAt', 'Applications open', '00:00:00'],
          ['closesAt', 'Applications close', '23:59:00'],
        ].map(([name, label, defaultTime]) => (
          <DateTimeField
            key={name}
            id={`new-campaign-${name}`}
            label={label}
            value={values[name]}
            error={errors[name]}
            defaultTime={defaultTime}
            onChange={(value) => change(name, value)}
          />
        ))}
        {field('interviewDate', 'Interview date', { type: 'date', onClick: openCalendar })}
      </fieldset>
      {message && (
        <p className="alert" role="alert">
          {message}
        </p>
      )}
      <div className="btn-row">
        <Link className="btn" to="/executive/campaign">
          Cancel
        </Link>
        <button className="btn btn-primary" type="submit" disabled={sending}>
          {sending ? 'Creating…' : 'Create campaign'}
        </button>
      </div>
    </form>
  )
}
