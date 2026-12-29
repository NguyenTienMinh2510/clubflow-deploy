import { revealFormErrors } from './revealFormErrors.js'
import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { EmptyState, ErrorState, Loading } from '../components/States.jsx'
import { api } from '../lib/api.js'
import { useAuth } from '../lib/auth.jsx'
import { useApi } from '../lib/useApi.js'
import CampaignPicker from '../components/CampaignPicker.jsx'
import DateTimeField from '../components/DateTimeField.jsx'
import { useCampaign } from '../lib/useCampaign.js'
import './CampaignEditor.css'
import './CampaignSetupForms.css'

const inVietnam = (value) => (value ? new Date(Date.parse(value) + 7 * 60 * 60 * 1000).toISOString().slice(0, 19) : '')
const offsetTime = (value) => (value ? `${value.length === 16 ? value + ':00' : value}+07:00` : null)
const fieldId = (name) => `campaign-${name.replace(/[^\w-]/g, '-')}`
function formFrom(campaign) {
  return {
    club: campaign.club,
    name: campaign.name,
    description: campaign.description,
    instructions: campaign.instructions,
    opensAt: inVietnam(campaign.opensAt),
    closesAt: inVietnam(campaign.closesAt),
    interviewDate: campaign.interviewDate,
    interviewWindows: campaign.interviewWindows,
    positions: campaign.positions.map((p) => ({ ...p, rowKey: p.id, quota: p.quota ?? '' })),
  }
}
function payload(form) {
  return {
    ...form,
    opensAt: offsetTime(form.opensAt),
    closesAt: offsetTime(form.closesAt),
    positions: form.positions.map(({ rowKey: _rowKey, quota, ...position }) => ({
      ...position,
      quota: quota === '' ? null : Number(quota),
    })),
  }
}
function errorsFor(form, publish) {
  const errors = {}
  for (const [key, label] of [
    ['club', 'club name'],
    ['name', 'campaign name'],
    ['description', 'campaign description'],
    ['instructions', 'application instructions'],
  ]) {
    if (publish && !form[key].trim()) errors[key] = `Enter the ${label}.`
  }
  if (publish && !form.opensAt) errors.opensAt = 'Enter the opening date and time.'
  if (publish && !form.closesAt) errors.closesAt = 'Enter the closing date and time.'
  if (form.opensAt && form.closesAt && Date.parse(offsetTime(form.closesAt)) <= Date.parse(offsetTime(form.opensAt)))
    errors.closesAt = 'Closing must be after opening.'
  if (publish && !form.interviewDate) errors.interviewDate = 'Configure the interview date in Interview Setup.'
  if (form.interviewDate && form.closesAt && form.interviewDate <= form.closesAt.slice(0, 10))
    errors.interviewDate = 'Interview date must be after the acceptance period.'
  if (publish && !form.interviewWindows.length)
    errors.interviewWindows = 'Configure offered windows in Interview Setup.'
  if (publish && !form.positions.length) errors.positions = 'Add at least one position.'
  form.positions.forEach((p, i) => {
    for (const key of ['title', 'department', 'description', 'requirements'])
      if (publish && !p[key]?.trim()) errors[`positions[${i}].${key}`] = `Enter the position ${key}.`
    if ((publish || p.quota !== '') && !(Number.isInteger(Number(p.quota)) && Number(p.quota) > 0))
      errors[`positions[${i}].quota`] = 'Enter a positive whole-number quota.'
  })
  return errors
}

export default function CampaignEditor({ campaignId: suppliedId }) {
  const params = useParams()
  const campaignId = suppliedId || params.campaignId
  const list = useApi(campaignId ? null : '/api/executive/campaigns')
  const [current, choose] = useCampaign(list.data?.campaigns)
  const id = campaignId || current?.id
  if (!id)
    return (
      <section className="page">
        <h1>Recruitment campaign</h1>
        {list.loading ? (
          <Loading label="Loading campaigns" />
        ) : list.error ? (
          <ErrorState error={list.error} onRetry={list.reload} />
        ) : (
          <EmptyState title="No campaign yet">
            <p>Create a campaign to start recruiting.</p>
            <Link className="btn btn-primary" to="/executive/campaigns/new">
              New campaign
            </Link>
          </EmptyState>
        )}
      </section>
    )
  return (
    <LoadCampaign
      key={id}
      id={id}
      picker={<CampaignPicker campaigns={list.data?.campaigns} campaign={current} onChoose={choose} />}
    />
  )
}
function LoadCampaign({ id, picker }) {
  const path = `/api/executive/campaigns/${encodeURIComponent(id)}`
  const query = useApi(path)
  return (
    <section className="page campaign-editor">
      <div className="campaign-bar">
        <h1>Recruitment campaign</h1>
        {picker}
        <Link className="btn" to="/executive/campaigns/new">
          New campaign
        </Link>
      </div>
      {query.loading ? (
        <Loading label="Loading the campaign editor" />
      ) : query.error ? (
        <ErrorState error={query.error} onRetry={query.reload} />
      ) : (
        <Editor campaign={query.data.campaign} path={path} setCampaign={(campaign) => query.setData({ campaign })} />
      )}
    </section>
  )
}
function Editor({ campaign, path, setCampaign }) {
  const { token } = useAuth()
  const [form, setForm] = useState(() => formFrom(campaign))
  const [tried, setTried] = useState(null)
  const [serverFields, setServerFields] = useState({})
  const [message, setMessage] = useState('')
  const [notice, setNotice] = useState('')
  const [sending, setSending] = useState(null)
  const [preview, setPreview] = useState(null)
  const [closing, setClosing] = useState(false)
  const nextRow = useRef(0)
  const readOnly = campaign.locks.configuration || Boolean(campaign.closedEarlyAt)
  const fields = { ...(tried ? errorsFor(form, tried === 'publish') : {}), ...serverFields }
  function change(name, value) {
    setForm((current) => ({ ...current, [name]: value }))
    setPreview(null)
    setNotice('')
    setServerFields((current) => {
      const next = { ...current }
      delete next[name]
      return next
    })
  }
  function changePosition(index, key, value) {
    setForm((current) => ({
      ...current,
      positions: current.positions.map((p, i) => (i === index ? { ...p, [key]: value } : p)),
    }))
    setPreview(null)
    setNotice('')
    setServerFields((current) => {
      const next = { ...current }
      delete next[`positions[${index}].${key}`]
      return next
    })
  }
  function addPosition() {
    change('positions', [
      ...form.positions,
      {
        rowKey: `new-${nextRow.current++}`,
        title: '',
        shortName: '',
        department: '',
        quota: '',
        description: '',
        requirements: '',
      },
    ])
    setServerFields({})
  }
  function removePosition(index) {
    change(
      'positions',
      form.positions.filter((_, i) => i !== index),
    )
    setServerFields({})
  }
  async function submit(event) {
    event.preventDefault()
    const element = event.currentTarget
    const operation = event.nativeEvent.submitter?.value || 'draft'
    if (sending || readOnly) return
    setTried(operation)
    setMessage('')
    setNotice('')
    setServerFields({})
    if (Object.keys(errorsFor(form, operation === 'publish')).length) return revealFormErrors(element)
    setSending(operation)
    try {
      const result = await api(`${path}/${operation}`, {
        method: operation === 'draft' ? 'PUT' : 'POST',
        token,
        body: payload(form),
      })
      if (operation === 'preview') {
        setPreview(result.campaign)
        setNotice('Preview loaded from your unsaved form. Nothing has been published.')
      } else {
        setCampaign(result.campaign)
        setForm(formFrom(result.campaign))
        setPreview(null)
        setNotice(operation === 'publish' ? 'Campaign published.' : 'Draft saved.')
        setTried(null)
      }
    } catch (error) {
      setServerFields(error.fields || {})
      if (error.fields) revealFormErrors(element)
      setMessage(error.message)
    } finally {
      setSending(null)
    }
  }
  async function refreshSetup() {
    if (sending) return
    setSending('setup')
    setMessage('')
    try {
      const { campaign: current } = await api(path, { token })
      setCampaign(current)
      setForm((values) => ({
        ...values,
        interviewDate: current.interviewDate,
        interviewWindows: current.interviewWindows,
      }))
      setServerFields({})
      setPreview(null)
      setNotice('Saved interview setup refreshed. Your campaign edits are retained; review them before trying again.')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setSending(null)
    }
  }
  async function closeApplications() {
    if (sending || readOnly) return
    setSending('close')
    setMessage('')
    try {
      const result = await api(`${path}/close-applications`, { method: 'POST', token })
      setCampaign({ ...result.campaign, locks: campaign.locks })
      setClosing(false)
      setNotice('Applications closed. Existing applications are preserved; unsaved form changes were not published.')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setSending(null)
    }
  }
  const field = (name, label, options = {}) => (
    <CampaignField
      key={name}
      name={name}
      label={label}
      value={form[name] ?? ''}
      error={fields[name]}
      disabled={Boolean(sending) || readOnly}
      onChange={(e) => change(name, e.target.value)}
      {...options}
    />
  )
  return (
    <>
      <p>
        {campaign.status === 'published' ? 'Published campaign' : 'Saved working draft'} · {campaign.club}
      </p>
      {readOnly && (
        <p role="status">
          {campaign.locks.configuration
            ? 'The confirmed campaign is read-only.'
            : 'Applications have been closed. Campaign configuration is read-only.'}
        </p>
      )}
      <form className="form" onSubmit={submit} noValidate>
        <div className="editor-top">
          <fieldset disabled={Boolean(sending) || readOnly} className="card form">
            <legend>
              <span className="section-number">01</span> Campaign details
            </legend>
            <div className="campaign-editor-grid">
              {field('club', 'Club name')}
              {field('name', 'Campaign name')}

              {[
                ['opensAt', 'Applications open (Vietnam time)', '00:00:00'],
                ['closesAt', 'Applications close (Vietnam time)', '23:59:00'],
              ].map(([name, label, defaultTime]) => (
                <DateTimeField
                  key={name}
                  id={fieldId(name)}
                  label={label}
                  value={form[name]}
                  error={fields[name]}
                  defaultTime={defaultTime}
                  onChange={(value) => change(name, value)}
                />
              ))}
              {field('description', 'Campaign description', { multiline: true })}
              {field('instructions', 'Application instructions', { multiline: true })}
            </div>
          </fieldset>
          <fieldset className="card form editor-saved">
            <legend>Saved interview setup</legend>
            <p>
              <Link to={`/executive/campaigns/${encodeURIComponent(campaign.id)}/interview-setup`}>
                Open Interview Setup
              </Link>{' '}
              to change the date and offered windows.
            </p>
            <SavedWindows form={form} fields={fields} minutes={campaign.slotMinutes} />
            <button className="btn" type="button" onClick={refreshSetup} disabled={Boolean(sending)}>
              Refresh saved setup
            </button>
          </fieldset>
        </div>
        <section className="form" aria-labelledby="editor-positions">
          <h2 id="editor-positions">
            <span className="section-number">02</span> Positions
          </h2>
          {fields.positions && <p className="field-error">{fields.positions}</p>}
          {!form.positions.length && (
            <EmptyState title="No positions">
              <p>Add a position before publishing the campaign.</p>
            </EmptyState>
          )}
          {form.positions.map((position, i) => (
            <details className="card editor-group" key={position.rowKey} open={i === 0 || !position.id}>
              <summary>
                Position {i + 1} · {position.title || 'New position'}{' '}
                <span className="position-target">Target: {position.quota || '—'}</span>
                {Object.keys(fields).some((key) => key.startsWith(`positions[${i}]`)) && (
                  <span className="field-error"> · Check fields</span>
                )}
              </summary>
              <fieldset className="form" disabled={Boolean(sending) || readOnly}>
                <legend className="visually-hidden">Position {i + 1}</legend>
                <div className="campaign-editor-grid">
                  {['title', 'shortName', 'department', 'quota', 'description', 'requirements'].map((key) => (
                    <CampaignField
                      key={key}
                      name={`positions[${i}].${key}`}
                      label={
                        <>
                          {
                            {
                              title: 'Title',
                              shortName: 'Short name',
                              department: 'Department',
                              quota: 'Recruitment target',
                              description: 'Description',
                              requirements: 'Requirements',
                            }[key]
                          }
                          <span className="visually-hidden"> — position {i + 1}</span>
                        </>
                      }
                      type={key === 'quota' ? 'number' : 'text'}
                      {...(key === 'quota' ? { min: 1, step: 1 } : {})}
                      multiline={key === 'description' || key === 'requirements'}
                      value={position[key]}
                      error={fields[`positions[${i}].${key}`]}
                      onChange={(e) => changePosition(i, key, e.target.value)}
                    />
                  ))}
                </div>
                {fields[`positions[${i}].id`] && <p className="field-error">{fields[`positions[${i}].id`]}</p>}
                <button className="btn btn-end btn-remove" type="button" onClick={() => removePosition(i)}>
                  Remove position {i + 1}
                </button>
              </fieldset>
            </details>
          ))}
          <button className="btn" type="button" onClick={addPosition} disabled={Boolean(sending) || readOnly}>
            Add position
          </button>
        </section>
        {message && (
          <p className="alert" role="alert">
            {message}
          </p>
        )}
        {notice && <p role="status">{notice}</p>}
        <div className="btn-row">
          {[
            ['draft', 'Save as Draft'],
            ['preview', 'Preview Campaign'],
            ['publish', 'Publish Campaign'],
          ].map(([value, label]) => (
            <button
              className={`btn${value === 'publish' ? ' btn-primary btn-success' : ''}`}
              type="submit"
              value={value}
              key={value}
              disabled={Boolean(sending) || readOnly}
            >
              {sending === value ? 'Working…' : label}
            </button>
          ))}
        </div>
      </form>
      {preview && (
        <section className="card form" aria-labelledby="campaign-preview">
          <h2 id="campaign-preview">Campaign preview</h2>
          <h3>{preview.name || 'Untitled draft'}</h3>
          <p className="campaign-editor-copy">{preview.description}</p>
          <p className="campaign-editor-copy">{preview.instructions}</p>
          <ul>
            {preview.positions.map((p, i) => (
              <li key={p.id || i}>
                {p.title || 'Untitled position'} · target {p.quota ?? 'not set'}
              </li>
            ))}
          </ul>
        </section>
      )}
      {!readOnly && campaign.acceptingApplications && (
        <section className="card form" aria-labelledby="close-applications">
          <h2 id="close-applications">Close applications</h2>
          <p>
            Close recruitment early without deleting existing applications. This does not publish unsaved form changes.
          </p>
          {closing ? (
            <>
              <p>Close applications now? This API does not provide a reopen action.</p>
              <div className="btn-row">
                <button
                  className="btn btn-danger"
                  type="button"
                  onClick={closeApplications}
                  disabled={Boolean(sending)}
                >
                  Confirm close
                </button>
                <button className="btn" type="button" onClick={() => setClosing(false)} disabled={Boolean(sending)}>
                  Cancel
                </button>
              </div>
            </>
          ) : (
            <button
              className="btn"
              type="button"
              onClick={() => setClosing(true)}
              disabled={Boolean(sending) || !campaign.acceptingApplications}
            >
              Close Applications
            </button>
          )}
        </section>
      )}
    </>
  )
}
function CampaignField({ name, label, error, multiline, type = 'text', ...props }) {
  const id = fieldId(name)
  const attrs = {
    id,
    name,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-error` : undefined,
    ...props,
  }
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {multiline ? <textarea {...attrs} rows={3} /> : <input type={type} {...attrs} />}
      {error && (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  )
}

const dayFormat = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'long' })
const clockFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh',
  hour: '2-digit',
  minute: '2-digit',
})

function SavedWindows({ form, fields, minutes }) {
  const { interviewDate, interviewWindows } = form
  const day = interviewDate ? dayFormat.format(new Date(interviewDate + 'T00:00:00+07:00')) : null
  return (
    <>
      <dl className="setup-overview">
        <div>
          <dt>Interview date</dt>
          <dd
            id="campaign-interviewDate"
            tabIndex={-1}
            aria-invalid={fields.interviewDate ? true : undefined}
            aria-describedby={fields.interviewDate ? 'saved-date-error' : undefined}
          >
            {day || 'Not set'}
          </dd>
          {fields.interviewDate && (
            <dd className="field-error" id="saved-date-error">
              {fields.interviewDate}
            </dd>
          )}
        </div>
        <div>
          <dt>Slot length</dt>
          <dd>{minutes ? minutes + ' minutes' : 'Not set'}</dd>
        </div>
      </dl>
      {interviewWindows.length > 0 && (
        <details>
          <summary>{interviewWindows.length} offered windows</summary>
          <p>Vietnam time (UTC+7)</p>
          <ol className="locked-windows">
            {interviewWindows.map((window, i) => {
              const key = 'interviewWindows[' + i + ']'
              const errors = ['start', 'end'].filter((side) => fields[key + '.' + side])
              const id = 'saved-window-' + i
              return (
                <li
                  key={window.id}
                  tabIndex={-1}
                  aria-invalid={errors.length ? true : undefined}
                  aria-describedby={errors.length ? id : undefined}
                >
                  {['start', 'end'].map((side) => {
                    const value = new Date(window[side])
                    const date = dayFormat.format(value)
                    return (
                      <time key={side} dateTime={window[side]}>
                        {side === 'end' && ' – '}
                        {date !== day && date + ' '}
                        {clockFormat.format(value)}
                      </time>
                    )
                  })}
                  {errors.length > 0 && (
                    <div id={id}>
                      {errors.map((side) => (
                        <p key={side} className="field-error">
                          {side === 'start' ? 'Start' : 'End'} · {fields[key + '.' + side]}
                        </p>
                      ))}
                    </div>
                  )}
                </li>
              )
            })}
          </ol>
        </details>
      )}
      {fields.interviewWindows && <p className="field-error">{fields.interviewWindows}</p>}
    </>
  )
}
