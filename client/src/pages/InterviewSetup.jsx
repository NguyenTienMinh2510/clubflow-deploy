import { t } from '../lib/i18n.js'
import SelectControl from '../components/SelectControl.jsx'
import { revealFormErrors } from './revealFormErrors.js'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { EmptyState, ErrorState, Loading } from '../components/States.jsx'
import { api } from '../lib/api.js'
import { useAuth } from '../lib/auth.jsx'
import { useApi } from '../lib/useApi.js'
import { openCalendar } from '../lib/openCalendar.js'
import CampaignPicker from '../components/CampaignPicker.jsx'
import CampaignSteps from '../components/CampaignSteps.jsx'
import FormSection from '../components/FormSection.jsx'
import TimeGrid from '../components/TimeGrid.jsx'
import { coversRanges, mergeRanges, moveToDate, resizeWindows, setAvailability, setWindows } from '../lib/timeRanges.js'
import { useCampaign } from '../lib/useCampaign.js'
import './InterviewSetup.css'
import './CampaignSetupForms.css'

const localTime = (value) => (value ? new Date(Date.parse(value) + 7 * 60 * 60 * 1000).toISOString().slice(0, 19) : '')
const offsetTime = (value) => (value ? `${value.length === 16 ? value + ':00' : value}+07:00` : null)
const fieldId = (name) => `setup-${name.replace(/[^\w-]/g, '-')}`
function editable(setup) {
  const interviewWindows = setup.interviewWindows.map((w) => ({
    ...w,
    start: localTime(w.start),
    end: localTime(w.end),
  }))
  return {
    interviewDate: setup.interviewDate || '',
    slotMinutes: setup.slotMinutes,
    roomIds: [...setup.roomIds],
    interviewWindows,
    assignments: setup.assignments.map((a) => {
      const availability = a.availability.map((r) => ({ start: localTime(r.start), end: localTime(r.end) }))
      return {
        ...a,
        positionIds: [...a.positionIds],
        availability,
        allWindows: coversRanges(availability, interviewWindows),
      }
    }),
  }
}
function payload(form) {
  return {
    ...form,
    interviewWindows: form.interviewWindows.map((w) => ({ ...w, start: offsetTime(w.start), end: offsetTime(w.end) })),
    assignments: form.assignments.map(({ interviewerId, positionIds, availability }) => ({
      interviewerId,
      positionIds,
      availability: availability.map((r) => ({ start: offsetTime(r.start), end: offsetTime(r.end) })),
    })),
  }
}
const initialOpen = (assignments) =>
  new Set(assignments.filter((a) => !a.positionIds.length || !a.availability.length).map((a) => a.interviewerId))
const syncAllWindows = (assignments, windows) => {
  const merged = mergeRanges(windows)
  return assignments.map((a) => (a.allWindows ? { ...a, availability: merged } : a))
}
function validate(form, campaign) {
  const fields = {}
  if (!form.interviewDate) fields.interviewDate = t('Enter the interview date.')
  if (campaign.closesAt && form.interviewDate && form.interviewDate <= localTime(campaign.closesAt).slice(0, 10))
    fields.interviewDate = t('Interview date must be after the acceptance period.')
  if (![15, 20, 30].includes(form.slotMinutes)) fields.slotMinutes = t('Choose 15, 20 or 30 minutes.')
  if (!form.interviewWindows.length) fields.interviewWindows = t('Add at least one offered window.')
  function ranges(items, prefix) {
    const seen = []
    items.forEach((r, i) => {
      const key = `${prefix}[${i}]`
      for (const side of ['start', 'end']) {
        if (!r[side])
          fields[`${key}.${side}`] = side === 'start' ? t('Enter the start time.') : t('Enter the end time.')
        else if (form.interviewDate && r[side].slice(0, 10) !== form.interviewDate)
          fields[`${key}.${side}`] = t('Use the interview date.')
      }
      if (r.start && r.end) {
        const start = Date.parse(offsetTime(r.start)),
          end = Date.parse(offsetTime(r.end))
        if (end <= start) fields[`${key}.end`] = t('End must be after start.')
        if (seen.some((old) => start < old.end && end > old.start))
          fields[`${key}.start`] = t('Time ranges must not overlap.')
        seen.push({ start, end })
      }
    })
  }
  ranges(form.interviewWindows, 'interviewWindows')
  form.assignments.forEach((a, i) => ranges(a.availability, `assignments[${i}].availability`))
  return fields
}
export default function InterviewSetup({ campaignId: suppliedId }) {
  const params = useParams(),
    id = suppliedId || params.campaignId
  const list = useApi(id ? null : '/api/executive/campaigns')
  const [current, choose] = useCampaign(list.data?.campaigns)
  const selected = id || current?.id
  if (!selected)
    return (
      <section className="page">
        <h1>{t('Interview setup')}</h1>
        {list.loading ? (
          <Loading label={t('Loading campaigns')} />
        ) : list.error ? (
          <ErrorState error={list.error} onRetry={list.reload} />
        ) : (
          <EmptyState title={t('No campaign selected')}>
            <p>{t('Open the saved campaign from its Executive link to configure an unpublished draft.')}</p>
          </EmptyState>
        )}
      </section>
    )
  return (
    <LoadSetup
      key={selected}
      id={selected}
      picker={<CampaignPicker campaigns={list.data?.campaigns} campaign={current} onChoose={choose} />}
    />
  )
}
function LoadSetup({ id, picker }) {
  const path = `/api/executive/campaigns/${encodeURIComponent(id)}`
  const executive = useApi(path),
    published = useApi(`/api/campaigns/${encodeURIComponent(id)}`)
  const setup = useApi(`${path}/interview-setup`),
    interviewers = useApi(`${path}/interviewers`),
    rooms = useApi(`${path}/rooms`)
  const queries = [executive, published, setup, interviewers, rooms]
  const failed = queries.filter((q) => q.error && !(q === published && q.error.status === 404))
  const loading = queries.some((q) => q.loading)
  return (
    <section className="page interview-setup">
      <h1>{t('Interview setup')}</h1>
      {picker}
      {loading ? (
        <Loading label={t('Loading interview setup and resources')} />
      ) : failed.length ? (
        <ErrorState
          error={failed[0].error}
          onRetry={() => failed.forEach((q) => q.reload())}
          title={t('Interview setup could not be loaded')}
        />
      ) : (
        <SetupForm
          isDraft={executive.data.campaign.status === 'draft'}
          campaign={published.error ? executive.data.campaign : published.data.campaign}
          setup={setup.data.setup}
          path={`${path}/interview-setup`}
          interviewers={interviewers.data.interviewers}
          rooms={rooms.data.rooms}
          setSetup={(value) => setup.setData({ setup: value })}
        />
      )}
    </section>
  )
}
// isDraft: the campaign has unpublished changes, also when an earlier version is already public
function SetupForm({ isDraft, campaign, setup, path, interviewers, rooms, setSetup }) {
  const { token } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState(() => editable(setup))
  const [openCards, setOpenCards] = useState(() => initialOpen(editable(setup).assignments))
  const [tried, setTried] = useState(false),
    [serverFields, setServerFields] = useState({})
  const [message, setMessage] = useState(''),
    [notice, setNotice] = useState(''),
    [saving, setSaving] = useState(false)
  const [newInterviewer, setNewInterviewer] = useState('')
  const fields = { ...(tried ? validate(form, campaign) : {}), ...serverFields }
  const readOnly = setup.locks.configuration
  const update = (fn, prefix) => {
    setForm(fn)
    setNotice('')
    setServerFields((current) =>
      Object.fromEntries(
        Object.entries(current).filter(
          ([key]) => !(key === prefix || key.startsWith(prefix + '[') || key.startsWith(prefix + '.')),
        ),
      ),
    )
  }
  const change = (key, value) => update((current) => ({ ...current, [key]: value }), key)
  // Windows and availability follow the interview date
  function changeDate(date) {
    update((current) => {
      if (!date) return { ...current, interviewDate: '' }
      const interviewWindows = moveToDate(current.interviewWindows, date)
      const merged = mergeRanges(interviewWindows)
      return {
        ...current,
        interviewDate: date,
        interviewWindows,
        assignments: current.assignments.map((a) => ({
          ...a,
          availability: a.allWindows ? merged : moveToDate(a.availability, date),
        })),
      }
    }, 'interviewDate')
  }
  function changeLength(slotMinutes) {
    update((current) => {
      if (setup.locks.interviewWindows) return { ...current, slotMinutes }
      const interviewWindows = resizeWindows(current.interviewWindows, slotMinutes)
      return {
        ...current,
        slotMinutes,
        interviewWindows,
        assignments: syncAllWindows(current.assignments, interviewWindows),
      }
    }, 'slotMinutes')
  }
  const errorsUnder = (prefix) =>
    Object.entries(fields)
      .filter(([key]) => key === prefix || key.startsWith(prefix + '['))
      .map(([, message]) => message)
  function changeAssignment(i, fn, prefix = '') {
    update(
      (current) => ({ ...current, assignments: current.assignments.map((a, index) => (index === i ? fn(a) : a)) }),
      `assignments[${i}]${prefix}`,
    )
  }
  async function save(event) {
    event.preventDefault()
    const element = event.currentTarget
    const next = event.nativeEvent.submitter?.value === 'next'
    if (saving || readOnly) return
    setTried(true)
    setMessage('')
    setNotice('')
    setServerFields({})
    if (Object.keys(validate(form, campaign)).length) return revealFormErrors(element)
    setSaving(true)
    try {
      const result = await api(path, { method: 'PUT', token, body: payload(form) })
      if (next) return navigate(`/executive/campaigns/${encodeURIComponent(campaign.id)}/publish`)
      const saved = editable(result.setup)
      setSetup(result.setup)
      setForm(saved)
      setOpenCards(initialOpen(saved.assignments))
      setTried(false)
      setNotice('Interview setup saved. Campaign and scheduling reads use these saved values.')
    } catch (error) {
      setServerFields(error.fields || {})
      if (error.fields) revealFormErrors(element)
      setMessage(error.message)
    } finally {
      setSaving(false)
    }
  }
  async function reloadSaved() {
    if (saving) return
    setSaving(true)
    setMessage('')
    try {
      const result = await api(path, { token })
      const next = editable(result.setup)
      setSetup(result.setup)
      setForm(next)
      setOpenCards(initialOpen(next.assignments))
      setServerFields({})
      setTried(false)
      setNotice('Saved interview setup loaded.')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setSaving(false)
    }
  }
  const checked = (values, id) => (values.includes(id) ? values.filter((v) => v !== id) : [...values, id])
  return (
    <>
      {isDraft && <CampaignSteps campaignId={campaign.id} step={2} />}
      <p>
        {campaign.name} · {t('All times use Vietnam time.')}
      </p>
      {readOnly ? (
        <p role="status">{t('Interview setup is read-only after schedule confirmation.')}</p>
      ) : (
        setup.locks.interviewDate && (
          <p>
            {t(
              'Interview date and offered windows are locked after the first application. Availability, room and duration changes are still subject to schedule-state checks.',
            )}
          </p>
        )
      )}
      <form className="form" onSubmit={save} noValidate>
        <fieldset className="form" disabled={saving || readOnly}>
          <legend className="visually-hidden">{t('Interview resources')}</legend>
          <FormSection
            id="setup-times"
            icon="clock"
            title={t('Interview times')}
            hint={t('Applicants choose from these.')}
            state={
              form.interviewWindows.length
                ? t('{count} offered', { count: form.interviewWindows.length })
                : t('None yet')
            }
            done={form.interviewWindows.length > 0}
          >
            <div className="setup-field-grid">
              <SetupField
                name="interviewDate"
                label={t('Interview date')}
                type="date"
                value={form.interviewDate}
                error={fields.interviewDate}
                readOnly={setup.locks.interviewDate}
                onClick={openCalendar}
                onChange={(e) => changeDate(e.target.value)}
              />
              <div className="field">
                <label htmlFor="setup-slotMinutes">{t('Slot length (minutes)')}</label>
                <SelectControl
                  id="setup-slotMinutes"
                  value={form.slotMinutes}
                  aria-invalid={fields.slotMinutes ? true : undefined}
                  aria-describedby={fields.slotMinutes ? 'setup-slot-error' : undefined}
                  onChange={(e) => changeLength(Number(e.target.value))}
                >
                  {[15, 20, 30].map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </SelectControl>
                {fields.slotMinutes && (
                  <p className="field-error" id="setup-slot-error">
                    {fields.slotMinutes}
                  </p>
                )}
              </div>
            </div>
            {setup.locks.interviewWindows && !Object.keys(fields).some((key) => key.startsWith('interviewWindows[')) ? (
              <ol className="locked-windows" aria-label={t('Saved windows')}>
                {form.interviewWindows.map((w) => (
                  <li key={w.id}>
                    <time dateTime={w.start}>{w.start.slice(11, 16)}</time> –{' '}
                    <time dateTime={w.end}>{w.end.slice(11, 16)}</time>
                  </li>
                ))}
              </ol>
            ) : (
              <>
                <TimeGrid
                  id="setup-interviewWindows"
                  label={t('Offered windows')}
                  date={form.interviewDate}
                  step={form.slotMinutes}
                  ranges={form.interviewWindows}
                  errors={errorsUnder('interviewWindows')}
                  compactHours
                  onSet={(cells, on) =>
                    update((current) => {
                      const interviewWindows = setWindows(current.interviewWindows, cells, on)
                      return {
                        ...current,
                        interviewWindows,
                        assignments: syncAllWindows(current.assignments, interviewWindows),
                      }
                    }, 'interviewWindows')
                  }
                />
              </>
            )}
          </FormSection>
          <FormSection
            id="setup-rooms"
            icon="door"
            tone="green"
            title={t('Rooms')}
            state={
              form.roomIds.length
                ? t('{count} of {total} selected', { count: form.roomIds.length, total: rooms.length })
                : t('None yet')
            }
            done={form.roomIds.length > 0}
          >
            <fieldset
              className="bare form setup-rooms"
              aria-invalid={Object.keys(fields).some((key) => key.startsWith('roomIds')) ? true : undefined}
              aria-describedby={
                Object.keys(fields).some((key) => key.startsWith('roomIds')) ? 'setup-room-errors' : undefined
              }
            >
              <legend className="visually-hidden">{t('Rooms')}</legend>
              {!form.roomIds.length && <p>{t('Without a room, interviews stay unassigned.')}</p>}
              {!rooms.length && (
                <EmptyState title={t('No rooms available')}>
                  <p>{t('The room catalogue is empty.')}</p>
                </EmptyState>
              )}
              <div className="setup-options">
                {rooms.map((room) => (
                  <label className="setup-checkbox" key={room.id}>
                    <input
                      type="checkbox"
                      checked={form.roomIds.includes(room.id)}
                      onChange={() => change('roomIds', checked(form.roomIds, room.id))}
                    />
                    {room.name}
                  </label>
                ))}
              </div>
              <div id="setup-room-errors">
                {Object.entries(fields)
                  .filter(([key]) => key.startsWith('roomIds'))
                  .map(([key, value]) => (
                    <p className="field-error" key={key}>
                      {value}
                    </p>
                  ))}
              </div>
            </fieldset>
          </FormSection>
          <FormSection
            id="setup-interviewers"
            icon="people"
            tone="ink"
            title={t('Interviewers')}
            hint={t('Who interviews for which position, and when.')}
            state={form.assignments.length ? t('{count} added', { count: form.assignments.length }) : t('None yet')}
            done={form.assignments.length > 0}
          >
            {!form.assignments.length && (
              <EmptyState title={t('No assigned interviewers')}>
                <p>{t('Add an interviewer and select the positions they interview.')}</p>
              </EmptyState>
            )}
            {form.assignments.map((assignment, i) => {
              const person = interviewers.find((user) => user.id === assignment.interviewerId)
              const hasError = Object.keys(fields).some((key) => key.startsWith(`assignments[${i}]`))
              const availErrors = errorsUnder(`assignments[${i}].availability`)
              const availabilitySummary = !assignment.availability.length
                ? t('no availability')
                : assignment.allWindows
                  ? t('all offered windows')
                  : mergeRanges(assignment.availability)
                      .map((r) => `${r.start.slice(11, 16)}–${r.end.slice(11, 16)}`)
                      .join(', ')
              return (
                <details
                  className="card editor-group"
                  key={assignment.interviewerId}
                  open={hasError || openCards.has(assignment.interviewerId)}
                  onToggle={(e) => {
                    const isOpen = e.currentTarget.open
                    setOpenCards((prev) => {
                      if (prev.has(assignment.interviewerId) === isOpen) return prev
                      const next = new Set(prev)
                      if (isOpen) next.add(assignment.interviewerId)
                      else next.delete(assignment.interviewerId)
                      return next
                    })
                  }}
                >
                  <summary>
                    {person?.name || t('Interviewer account unavailable')} ·{' '}
                    {assignment.positionIds.length === 1
                      ? t('{count} position', { count: 1 })
                      : t('{count} positions', { count: assignment.positionIds.length })}{' '}
                    · {availabilitySummary}
                    {hasError && <span className="field-error"> · {t('Check fields')}</span>}
                  </summary>
                  <fieldset className="form">
                    <legend className="visually-hidden">{person?.name || t('Interviewer account unavailable')}</legend>
                    {fields[`assignments[${i}].interviewerId`] && (
                      <p className="field-error">{fields[`assignments[${i}].interviewerId`]}</p>
                    )}
                    <fieldset
                      className="form"
                      aria-invalid={
                        Object.keys(fields).some((key) => key.startsWith(`assignments[${i}].positionIds`))
                          ? true
                          : undefined
                      }
                      aria-describedby={
                        Object.keys(fields).some((key) => key.startsWith(`assignments[${i}].positionIds`))
                          ? `setup-position-errors-${i}`
                          : undefined
                      }
                    >
                      <legend>{t('Positions for {name}', { name: person?.name || assignment.interviewerId })}</legend>
                      {!campaign.positions.length && (
                        <p>{t('No saved positions are available in this campaign catalogue.')}</p>
                      )}
                      <div className="setup-options">
                        {campaign.positions.map((position) => (
                          <label className="setup-checkbox" key={position.id}>
                            <input
                              type="checkbox"
                              checked={assignment.positionIds.includes(position.id)}
                              onChange={() =>
                                changeAssignment(
                                  i,
                                  (a) => ({ ...a, positionIds: checked(a.positionIds, position.id) }),
                                  '.positionIds',
                                )
                              }
                            />
                            {position.title}
                          </label>
                        ))}
                      </div>
                      <div id={`setup-position-errors-${i}`}>
                        {Object.entries(fields)
                          .filter(([key]) => key.startsWith(`assignments[${i}].positionIds`))
                          .map(([key, value]) => (
                            <p className="field-error" key={key}>
                              {value}
                            </p>
                          ))}
                      </div>
                    </fieldset>
                    <h3>{t('Availability for {name}', { name: person?.name || assignment.interviewerId })}</h3>
                    <label className="setup-checkbox">
                      <input
                        type="checkbox"
                        checked={assignment.allWindows}
                        onChange={(e) =>
                          changeAssignment(
                            i,
                            (a) => ({
                              ...a,
                              allWindows: e.target.checked,
                              availability: e.target.checked ? mergeRanges(form.interviewWindows) : a.availability,
                            }),
                            '.availability',
                          )
                        }
                      />
                      {t('Available for all offered windows')}
                    </label>
                    {assignment.allWindows ? (
                      <>
                        {!form.interviewWindows.length && <p>{t('Add offered windows above to set availability.')}</p>}
                        {availErrors.length > 0 && (
                          <div id={`setup-availability-${i}-error`}>
                            {[...new Set(availErrors)].map((err) => (
                              <p className="field-error" key={err}>
                                {err}
                              </p>
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        {!assignment.availability.length && (
                          <p>{t('No availability entered. This interviewer cannot receive an appointment yet.')}</p>
                        )}
                        <TimeGrid
                          id={`setup-availability-${i}`}
                          label={t('Availability for {name}', { name: person?.name || assignment.interviewerId })}
                          date={form.interviewDate}
                          step={form.slotMinutes}
                          ranges={assignment.availability}
                          onlyHours={form.interviewWindows}
                          errors={availErrors}
                          onSet={(cells, on) =>
                            changeAssignment(
                              i,
                              (a) => ({ ...a, availability: setAvailability(a.availability, cells, on) }),
                              '.availability',
                            )
                          }
                        />
                      </>
                    )}
                    <div className="btn-row">
                      <button
                        className="btn btn-end btn-remove"
                        type="button"
                        onClick={() =>
                          change(
                            'assignments',
                            form.assignments.filter((_, index) => index !== i),
                          )
                        }
                      >
                        {t('Remove interviewer')}
                        <span className="visually-hidden"> {person?.name || assignment.interviewerId}</span>
                      </button>
                    </div>
                  </fieldset>
                </details>
              )
            })}
            <div className="setup-add">
              <div className="field">
                <label htmlFor="setup-add-interviewer">{t('Add interviewer')}</label>
                <SelectControl
                  id="setup-add-interviewer"
                  value={newInterviewer}
                  onChange={(e) => setNewInterviewer(e.target.value)}
                >
                  <option value="">{t('Choose an interviewer')}</option>
                  {interviewers
                    .filter((user) => !form.assignments.some((a) => a.interviewerId === user.id))
                    .map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.name}
                      </option>
                    ))}
                </SelectControl>
              </div>
              <button
                className="btn"
                type="button"
                disabled={!newInterviewer}
                onClick={() => {
                  const added = {
                    interviewerId: newInterviewer,
                    positionIds: campaign.positions.length === 1 ? [campaign.positions[0].id] : [],
                    availability: mergeRanges(form.interviewWindows),
                    allWindows: true,
                  }
                  change('assignments', [...form.assignments, added])
                  if (!added.positionIds.length || !added.availability.length) {
                    setOpenCards((prev) => new Set(prev).add(added.interviewerId))
                  }
                  setNewInterviewer('')
                }}
              >
                {t('Add selected interviewer')}
              </button>
            </div>
          </FormSection>
        </fieldset>
        {message && (
          <p className="alert" role="alert">
            {message}
          </p>
        )}
        {notice && <p role="status">{t(notice)}</p>}
        <div className="btn-row">
          {isDraft ? (
            <Link className="btn" to={`/executive/campaign?campaignId=${encodeURIComponent(campaign.id)}`}>
              {t('Back')}
            </Link>
          ) : (
            <button className="btn" type="button" disabled={saving} onClick={reloadSaved}>
              {t('Reload saved setup')}
            </button>
          )}
          <button className={`btn${isDraft ? '' : ' btn-primary'}`} type="submit" disabled={saving || readOnly}>
            {saving ? t('Working…') : t('Save Interview Setup')}
          </button>
          {isDraft && (
            <button className="btn btn-primary" type="submit" value="next" disabled={saving || readOnly}>
              {t('Next: review and publish')}
            </button>
          )}
        </div>
        {!isDraft && <p>{t('Reloading the saved setup replaces unsaved settings.')}</p>}
      </form>
    </>
  )
}
function SetupField({ name, label, error, type = 'text', ...props }) {
  const id = fieldId(name)
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={name}
        type={type}
        {...props}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error && (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  )
}
