import { t, dateFormat } from '../lib/i18n.js'
import { revealFormErrors } from './revealFormErrors.js'
import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { EmptyState, ErrorState, Loading } from '../components/States.jsx'
import { api } from '../lib/api.js'
import { useAuth } from '../lib/auth.jsx'
import { useApi } from '../lib/useApi.js'
import CampaignPicker from '../components/CampaignPicker.jsx'
import CampaignSteps from '../components/CampaignSteps.jsx'
import CampaignTimeline from '../components/CampaignTimeline.jsx'
import FormSection from '../components/FormSection.jsx'
import { useCampaign } from '../lib/useCampaign.js'
import { createPayload, errorsFor, formFrom, inOrder, newPosition, payload } from './campaign-form.js'
import './CampaignEditor.css'
import './CampaignSetupForms.css'

const fieldId = (name) => `campaign-${name.replace(/[^\w-]/g, '-')}`

export default function CampaignEditor({ campaignId: suppliedId }) {
  const params = useParams()
  const campaignId = suppliedId || params.campaignId
  const list = useApi(campaignId ? null : '/api/executive/campaigns')
  const [current, choose] = useCampaign(list.data?.campaigns)
  const id = campaignId || current?.id
  if (!id)
    return (
      <section className="page">
        <h1>{t('Recruitment campaign')}</h1>
        {list.loading ? (
          <Loading label={t('Loading campaigns')} />
        ) : list.error ? (
          <ErrorState error={list.error} onRetry={list.reload} />
        ) : (
          <EmptyState title={t('No campaign yet')}>
            <p>{t('Create a campaign to start recruiting.')}</p>
            <Link className="btn btn-primary" to="/executive/campaigns/new">
              {t('New campaign')}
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
        <h1>{t('Recruitment campaign')}</h1>
        {picker}
        <Link className="btn" to="/executive/campaigns/new">
          {t('New campaign')}
        </Link>
      </div>
      {query.loading ? (
        <Loading label={t('Loading the campaign editor')} />
      ) : query.error ? (
        <ErrorState error={query.error} onRetry={query.reload} />
      ) : (
        <>
          {query.data.campaign.status === 'draft' && <CampaignSteps campaignId={id} step={1} />}
          <Editor campaign={query.data.campaign} setCampaign={(campaign) => query.setData({ campaign })} />
        </>
      )}
    </section>
  )
}
// Without an id the campaign is new: the first save creates it. takenDates: interview dates of other campaigns.
export function Editor({ campaign, setCampaign, takenDates = [] }) {
  const { token } = useAuth()
  const navigate = useNavigate()
  const isNew = !campaign.id
  const isDraft = campaign.status === 'draft'
  const pathOf = (id) => `/api/executive/campaigns/${encodeURIComponent(id)}`
  const path = pathOf(campaign.id)
  const [input, setForm] = useState(() => {
    const values = formFrom(campaign)
    return isNew ? { ...inOrder(values, takenDates), positions: [newPosition('first')] } : values
  })
  // Only the untouched suggestion follows language changes. An empty edit stays empty.
  const form =
    input.instructions === null
      ? {
          ...input,
          instructions: t(
            'Attach your CV, write a short motivation statement and choose the interview times that suit you.',
          ),
        }
      : input
  const [tried, setTried] = useState(null)
  const [serverFields, setServerFields] = useState({})
  const [message, setMessage] = useState('')
  const [notice, setNotice] = useState('')
  const [sending, setSending] = useState(null)
  const [preview, setPreview] = useState(null)
  const [closing, setClosing] = useState(false)
  const nextRow = useRef(0)
  const readOnly = campaign.locks.configuration || Boolean(campaign.closedEarlyAt)
  function check(operation) {
    const errors = errorsFor(form, isNew && operation === 'draft' ? 'create' : operation)
    if (isNew && takenDates.includes(form.interviewDate))
      errors.interviewDate ??= t('Another campaign already interviews on this date.')
    return errors
  }
  const fields = { ...(tried && check(tried)), ...serverFields }
  function change(name, value) {
    setForm((current) => {
      const next = { ...current, [name]: value }
      return isNew && value && (name === 'opensAt' || name === 'closesAt') ? inOrder(next, takenDates) : next
    })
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
      positions: current.positions.map((p, i) =>
        i === index ? { ...p, [key]: value, ...(key === 'title' && !p.customShort && { shortName: value }) } : p,
      ),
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
    change('positions', [...form.positions, newPosition(`new-${nextRow.current++}`)])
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
    if (Object.keys(check(operation)).length) return revealFormErrors(element)
    setSending(operation)
    try {
      let id = campaign.id
      if (isNew) {
        const created = await api('/api/executive/campaigns', { method: 'POST', token, body: createPayload(form) })
        id = created.campaign.id
        // If saving the rest fails, the next try updates this campaign and does not create a second one
        setCampaign(created.campaign)
      }
      const saves = operation === 'draft' || operation === 'next'
      const result = await api(`${pathOf(id)}/${saves ? 'draft' : operation}`, {
        method: saves ? 'PUT' : 'POST',
        token,
        body: payload(form),
      })
      const query = `?campaignId=${encodeURIComponent(id)}`
      if (operation === 'next') return navigate(`/executive/interview-setup${query}`)
      if (isNew) return navigate(`/executive/campaign${query}`, { replace: true })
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
  // A draft shows per section how much is still missing before step 2
  const missing = isDraft ? Object.keys(errorsFor(form, 'next')) : []
  const progress = (keys) => {
    if (!isDraft) return {}
    const left = missing.filter((name) => keys.some((key) => name.startsWith(key))).length
    return left ? { state: t('{count} to fill in', { count: left }) } : { state: t('Complete'), done: true }
  }
  const setupLink = `/executive/campaigns/${encodeURIComponent(campaign.id)}/interview-setup`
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
      {!isNew && (
        <p>
          {isDraft ? t('Saved working draft') : t('Published campaign')} · {campaign.club}
        </p>
      )}
      {readOnly && (
        <p role="status">
          {campaign.locks.configuration
            ? t('The confirmed campaign is read-only.')
            : t('Applications have been closed. Campaign configuration is read-only.')}
        </p>
      )}
      <form className="form" onSubmit={submit} noValidate>
        <div className={isDraft ? undefined : 'editor-top'}>
          <FormSection
            id="editor-details"
            icon="text"
            title={t('Campaign details')}
            {...progress(['club', 'name', 'description', 'instructions'])}
          >
            <fieldset className="bare campaign-editor-grid" disabled={Boolean(sending) || readOnly}>
              <legend className="visually-hidden">{t('Campaign details')}</legend>
              {field('name', t('Campaign name'))}
              {field('club', t('Club name'))}
              {field('description', t('Campaign description'), { multiline: true })}
              <details className="editor-more">
                <summary>{t('Application instructions')}</summary>
                {field('instructions', <span className="visually-hidden">{t('Application instructions')}</span>, {
                  multiline: true,
                })}
              </details>
            </fieldset>
          </FormSection>
          {!isDraft && (
            <fieldset className="card form editor-saved">
              <legend>{t('Saved interview setup')}</legend>
              <p>
                <Link to={setupLink}>{t('Open Interview Setup')}</Link> {t('to change the date and offered windows.')}
              </p>
              <SavedWindows form={form} fields={fields} minutes={campaign.slotMinutes} />
              <button className="btn" type="button" onClick={refreshSetup} disabled={Boolean(sending)}>
                {t('Refresh saved setup')}
              </button>
            </fieldset>
          )}
        </div>
        <FormSection
          id="editor-dates"
          icon="calendar"
          tone="orange"
          title={t('Dates')}
          hint={t('When applications open and close, and the interview day.')}
          {...progress(['opensAt', 'closesAt', 'interviewDate'])}
        >
          <CampaignTimeline
            values={form}
            errors={fields}
            disabled={Boolean(sending) || readOnly}
            onChange={change}
            interviewLock={
              !isNew && (
                <>
                  {t('The interview date is set with the interview times.')}{' '}
                  <Link to={setupLink}>{t('Change it in Setup')}</Link>
                </>
              )
            }
          />
        </FormSection>
        <FormSection
          id="editor-positions"
          icon="people"
          tone="green"
          title={t('Positions')}
          hint={t('What people can apply for.')}
          {...progress(['positions'])}
        >
          {fields.positions && <p className="field-error">{fields.positions}</p>}
          {!form.positions.length && (
            <EmptyState title={t('No positions')}>
              <p>{t('Add a position before publishing the campaign.')}</p>
            </EmptyState>
          )}
          {form.positions.map((position, i) => (
            <details className="card editor-group" key={position.rowKey} open={i === 0 || !position.id}>
              <summary>
                {t('Position {number}', { number: i + 1 })} · {position.title || t('New position')}{' '}
                <span className="position-target">{t('Target: {quota}', { quota: position.quota || '—' })}</span>
                {Object.keys(fields).some((key) => key.startsWith(`positions[${i}]`)) && (
                  <span className="field-error"> · {t('Check fields')}</span>
                )}
              </summary>
              <fieldset className="form" disabled={Boolean(sending) || readOnly}>
                <legend className="visually-hidden">{t('Position {number}', { number: i + 1 })}</legend>
                <div className="campaign-editor-grid">
                  {[
                    'title',
                    ...(position.customShort ? ['shortName'] : []),
                    'department',
                    'quota',
                    'description',
                    'requirements',
                  ].map((key) => (
                    <CampaignField
                      key={key}
                      name={`positions[${i}].${key}`}
                      label={
                        <>
                          {t(
                            {
                              title: 'Title',
                              shortName: 'Short name',
                              department: 'Department',
                              quota: 'Recruitment target',
                              description: 'Description',
                              requirements: 'Requirements',
                            }[key],
                          )}
                          <span className="visually-hidden"> — {t('position {number}', { number: i + 1 })}</span>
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
                  {t('Remove position {number}', { number: i + 1 })}
                </button>
              </fieldset>
            </details>
          ))}
          <button className="btn" type="button" onClick={addPosition} disabled={Boolean(sending) || readOnly}>
            {t('Add position')}
          </button>
        </FormSection>
        {message && (
          <p className="alert" role="alert">
            {message}
          </p>
        )}
        {isDraft && !isNew && message && (
          <button className="btn" type="button" onClick={refreshSetup} disabled={Boolean(sending)}>
            {t('Refresh saved setup')}
          </button>
        )}
        {notice && <p role="status">{t(notice)}</p>}
        <div className="btn-row">
          {[
            ['draft', 'Save as Draft'],
            ...(isDraft
              ? [['next', 'Next: interview times']]
              : [
                  ['preview', 'Preview Campaign'],
                  ['publish', 'Publish Campaign'],
                ]),
          ].map(([value, label]) => (
            <button
              className={`btn${{ next: ' btn-primary', publish: ' btn-primary btn-success' }[value] ?? ''}`}
              type="submit"
              value={value}
              key={value}
              disabled={Boolean(sending) || readOnly}
            >
              {sending === value ? t('Working…') : t(label)}
            </button>
          ))}
        </div>
      </form>
      {preview && (
        <section className="card form" aria-labelledby="campaign-preview">
          <h2 id="campaign-preview">{t('Campaign preview')}</h2>
          <h3>{preview.name || 'Untitled draft'}</h3>
          <p className="campaign-editor-copy">{preview.description}</p>
          <p className="campaign-editor-copy">{preview.instructions}</p>
          <ul>
            {preview.positions.map((p, i) => (
              <li key={p.id || i}>
                {t('{title} · target {quota}', {
                  title: p.title || t('Untitled position'),
                  quota: p.quota ?? t('not set'),
                })}
              </li>
            ))}
          </ul>
        </section>
      )}
      {!readOnly && campaign.acceptingApplications && (
        <section className="card form" aria-labelledby="close-applications">
          <h2 id="close-applications">{t('Close applications')}</h2>
          <p>
            {t(
              'Close recruitment early without deleting existing applications. This does not publish unsaved form changes.',
            )}
          </p>
          {closing ? (
            <>
              <p>{t('Close applications now? This API does not provide a reopen action.')}</p>
              <div className="btn-row">
                <button
                  className="btn btn-danger"
                  type="button"
                  onClick={closeApplications}
                  disabled={Boolean(sending)}
                >
                  {t('Confirm close')}
                </button>
                <button className="btn" type="button" onClick={() => setClosing(false)} disabled={Boolean(sending)}>
                  {t('Cancel')}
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
              {t('Close Applications')}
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

const dayFormat = dateFormat({ timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'long' })
const clockFormat = dateFormat({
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
          <dt>{t('Interview date')}</dt>
          <dd
            id="campaign-interviewDate"
            tabIndex={-1}
            aria-invalid={fields.interviewDate ? true : undefined}
            aria-describedby={fields.interviewDate ? 'saved-date-error' : undefined}
          >
            {day || t('Not set')}
          </dd>
          {fields.interviewDate && (
            <dd className="field-error" id="saved-date-error">
              {fields.interviewDate}
            </dd>
          )}
        </div>
        <div>
          <dt>{t('Slot length')}</dt>
          <dd>{minutes ? t('{count} minutes', { count: minutes }) : t('Not set')}</dd>
        </div>
      </dl>
      {interviewWindows.length > 0 && (
        <details>
          <summary>{t('{count} offered windows', { count: interviewWindows.length })}</summary>
          <p>{t('Vietnam time (UTC+7)')}</p>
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
                          {side === 'start' ? t('Start') : t('End')} · {fields[key + '.' + side]}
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
