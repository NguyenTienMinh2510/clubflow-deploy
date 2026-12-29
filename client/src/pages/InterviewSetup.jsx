import SelectControl from '../components/SelectControl.jsx'
import { revealFormErrors } from './revealFormErrors.js'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { EmptyState, ErrorState, Loading } from '../components/States.jsx'
import { api } from '../lib/api.js'
import { useAuth } from '../lib/auth.jsx'
import { useApi } from '../lib/useApi.js'
import { openCalendar } from '../lib/openCalendar.js'
import CampaignPicker from '../components/CampaignPicker.jsx'
import TimeGrid from '../components/TimeGrid.jsx'
import { mergeRanges, moveToDate, resizeWindows, setAvailability, setWindows } from '../lib/timeRanges.js'
import { useCampaign } from '../lib/useCampaign.js'
import './InterviewSetup.css'
import './CampaignSetupForms.css'

const localTime = (value) => (value ? new Date(Date.parse(value) + 7 * 60 * 60 * 1000).toISOString().slice(0, 19) : '')
const offsetTime = (value) => (value ? `${value.length === 16 ? value + ':00' : value}+07:00` : null)
const fieldId = (name) => `setup-${name.replace(/[^\w-]/g, '-')}`
function editable(setup) {
  return {
    interviewDate: setup.interviewDate || '',
    slotMinutes: setup.slotMinutes,
    roomIds: [...setup.roomIds],
    interviewWindows: setup.interviewWindows.map((w) => ({ ...w, start: localTime(w.start), end: localTime(w.end) })),
    assignments: setup.assignments.map((a) => ({
      ...a,
      positionIds: [...a.positionIds],
      availability: a.availability.map((r) => ({ start: localTime(r.start), end: localTime(r.end) })),
    })),
  }
}
function payload(form) {
  return {
    ...form,
    interviewWindows: form.interviewWindows.map((w) => ({ ...w, start: offsetTime(w.start), end: offsetTime(w.end) })),
    assignments: form.assignments.map((a) => ({
      ...a,
      availability: a.availability.map((r) => ({ start: offsetTime(r.start), end: offsetTime(r.end) })),
    })),
  }
}
function validate(form, campaign) {
  const fields = {}
  if (!form.interviewDate) fields.interviewDate = 'Enter the interview date.'
  if (campaign.closesAt && form.interviewDate && form.interviewDate <= localTime(campaign.closesAt).slice(0, 10))
    fields.interviewDate = 'Interview date must be after the acceptance period.'
  if (![15, 20, 30].includes(form.slotMinutes)) fields.slotMinutes = 'Choose 15, 20 or 30 minutes.'
  if (!form.interviewWindows.length) fields.interviewWindows = 'Add at least one offered window.'
  function ranges(items, prefix) {
    const seen = []
    items.forEach((r, i) => {
      const key = `${prefix}[${i}]`
      for (const side of ['start', 'end']) {
        if (!r[side]) fields[`${key}.${side}`] = `Enter the ${side} time.`
        else if (form.interviewDate && r[side].slice(0, 10) !== form.interviewDate)
          fields[`${key}.${side}`] = 'Use the interview date.'
      }
      if (r.start && r.end) {
        const start = Date.parse(offsetTime(r.start)),
          end = Date.parse(offsetTime(r.end))
        if (end <= start) fields[`${key}.end`] = 'End must be after start.'
        if (seen.some((old) => start < old.end && end > old.start))
          fields[`${key}.start`] = 'Time ranges must not overlap.'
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
        <h1>Interview setup</h1>
        {list.loading ? (
          <Loading label="Loading campaigns" />
        ) : list.error ? (
          <ErrorState error={list.error} onRetry={list.reload} />
        ) : (
          <EmptyState title="No campaign selected">
            <p>Open the saved campaign from its Executive link to configure an unpublished draft.</p>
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
      <h1>Interview setup</h1>
      {picker}
      {loading ? (
        <Loading label="Loading interview setup and resources" />
      ) : failed.length ? (
        <ErrorState
          error={failed[0].error}
          onRetry={() => failed.forEach((q) => q.reload())}
          title="Interview setup could not be loaded"
        />
      ) : (
        <SetupForm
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
function SetupForm({ campaign, setup, path, interviewers, rooms, setSetup }) {
  const { token } = useAuth()
  const [form, setForm] = useState(() => editable(setup))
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
    update(
      (current) =>
        date
          ? {
              ...current,
              interviewDate: date,
              interviewWindows: moveToDate(current.interviewWindows, date),
              assignments: current.assignments.map((a) => ({ ...a, availability: moveToDate(a.availability, date) })),
            }
          : { ...current, interviewDate: '' },
      'interviewDate',
    )
  }
  function changeLength(slotMinutes) {
    update(
      (current) => ({
        ...current,
        slotMinutes,
        interviewWindows: setup.locks.interviewWindows
          ? current.interviewWindows
          : resizeWindows(current.interviewWindows, slotMinutes),
      }),
      'slotMinutes',
    )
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
    if (saving || readOnly) return
    setTried(true)
    setMessage('')
    setNotice('')
    setServerFields({})
    if (Object.keys(validate(form, campaign)).length) return revealFormErrors(element)
    setSaving(true)
    try {
      const result = await api(path, { method: 'PUT', token, body: payload(form) })
      setSetup(result.setup)
      setForm(editable(result.setup))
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
      setSetup(result.setup)
      setForm(editable(result.setup))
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
      <p>{campaign.name} · All times use Vietnam time.</p>
      {readOnly ? (
        <p role="status">Interview setup is read-only after schedule confirmation.</p>
      ) : (
        setup.locks.interviewDate && (
          <p>
            Interview date and offered windows are locked after the first application. Availability, room and duration
            changes are still subject to schedule-state checks.
          </p>
        )
      )}
      <form className="form" onSubmit={save} noValidate>
        <fieldset className="form" disabled={saving || readOnly}>
          <legend className="visually-hidden">Interview resources</legend>
          <div className="card form">
            <h2>
              <span className="section-number">01</span> Interview configuration
            </h2>
            <div className="setup-field-grid">
              <SetupField
                name="interviewDate"
                label="Interview date"
                type="date"
                value={form.interviewDate}
                error={fields.interviewDate}
                readOnly={setup.locks.interviewDate}
                onClick={openCalendar}
                onChange={(e) => changeDate(e.target.value)}
              />
              <div className="field">
                <label htmlFor="setup-slotMinutes">Slot length (minutes)</label>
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
          </div>
          <div className="setup-columns">
            <section className="card form">
              <h2>
                <span className="section-number">02</span> Offered windows
              </h2>
              {setup.locks.interviewWindows &&
              !Object.keys(fields).some((key) => key.startsWith('interviewWindows[')) ? (
                <ol className="locked-windows" aria-label="Saved windows">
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
                    label="Offered windows"
                    date={form.interviewDate}
                    step={form.slotMinutes}
                    ranges={form.interviewWindows}
                    errors={errorsUnder('interviewWindows')}
                    onSet={(cells, on) =>
                      update(
                        (current) => ({
                          ...current,
                          interviewWindows: setWindows(current.interviewWindows, cells, on),
                        }),
                        'interviewWindows',
                      )
                    }
                  />
                </>
              )}
              <p>
                Appointments must fit a window selected by the applicant and the interviewer's availability; a longer
                slot may leave an application Unassigned.
              </p>
            </section>
            <fieldset
              className="card form setup-rooms"
              aria-invalid={Object.keys(fields).some((key) => key.startsWith('roomIds')) ? true : undefined}
              aria-describedby={
                Object.keys(fields).some((key) => key.startsWith('roomIds')) ? 'setup-room-errors' : undefined
              }
            >
              <legend>
                <span className="section-number">03</span> Selected rooms
              </legend>
              <strong>
                {form.roomIds.length} of {rooms.length} selected
              </strong>
              <p>With no rooms selected, interviews will remain unassigned.</p>
              {!rooms.length && (
                <EmptyState title="No rooms available">
                  <p>The room catalogue is empty.</p>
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
          </div>
          <section className="form" aria-labelledby="setup-interviewers">
            <h2 id="setup-interviewers">
              <span className="section-number">04</span> Interviewers and availability
            </h2>
            {!form.assignments.length && (
              <EmptyState title="No assigned interviewers">
                <p>Add an interviewer and select the positions they interview.</p>
              </EmptyState>
            )}
            {form.assignments.map((assignment, i) => {
              const person = interviewers.find((user) => user.id === assignment.interviewerId)
              return (
                <details
                  className="card editor-group"
                  key={assignment.interviewerId}
                  open={i === 0 || !setup.assignments.some((item) => item.interviewerId === assignment.interviewerId)}
                >
                  <summary>
                    {person?.name || 'Interviewer account unavailable'} · {assignment.positionIds.length}{' '}
                    {assignment.positionIds.length === 1 ? 'position' : 'positions'} · {assignment.availability.length}{' '}
                    {assignment.availability.length === 1 ? 'time range' : 'time ranges'}
                    {Object.keys(fields).some((key) => key.startsWith(`assignments[${i}]`)) && (
                      <span className="field-error"> · Check fields</span>
                    )}
                  </summary>
                  <fieldset className="form">
                    <legend className="visually-hidden">{person?.name || 'Interviewer account unavailable'}</legend>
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
                      <legend>Positions for {person?.name || assignment.interviewerId}</legend>
                      {!campaign.positions.length && (
                        <p>No saved positions are available in this campaign catalogue.</p>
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
                    <h3>Availability for {person?.name || assignment.interviewerId}</h3>
                    {!assignment.availability.length && (
                      <p>No availability entered. This interviewer cannot receive an appointment yet.</p>
                    )}
                    <TimeGrid
                      id={`setup-availability-${i}`}
                      label={`Availability for ${person?.name || assignment.interviewerId}`}
                      date={form.interviewDate}
                      step={form.slotMinutes}
                      ranges={assignment.availability}
                      errors={errorsUnder(`assignments[${i}].availability`)}
                      onSet={(cells, on) =>
                        changeAssignment(
                          i,
                          (a) => ({ ...a, availability: setAvailability(a.availability, cells, on) }),
                          '.availability',
                        )
                      }
                    />
                    <div className="btn-row">
                      <button
                        className="btn"
                        type="button"
                        disabled={!form.interviewWindows.length}
                        onClick={() =>
                          changeAssignment(
                            i,
                            (a) => ({ ...a, availability: mergeRanges(form.interviewWindows) }),
                            '.availability',
                          )
                        }
                      >
                        Available for all offered windows
                        <span className="visually-hidden"> ({person?.name || assignment.interviewerId})</span>
                      </button>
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
                        Remove interviewer
                        <span className="visually-hidden"> {person?.name || assignment.interviewerId}</span>
                      </button>
                    </div>
                  </fieldset>
                </details>
              )
            })}
            <div className="setup-add">
              <div className="field">
                <label htmlFor="setup-add-interviewer">Add interviewer</label>
                <SelectControl
                  id="setup-add-interviewer"
                  value={newInterviewer}
                  onChange={(e) => setNewInterviewer(e.target.value)}
                >
                  <option value="">Choose an interviewer</option>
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
                  change('assignments', [
                    ...form.assignments,
                    { interviewerId: newInterviewer, positionIds: [], availability: [] },
                  ])
                  setNewInterviewer('')
                }}
              >
                Add selected interviewer
              </button>
            </div>
          </section>
        </fieldset>
        {message && (
          <p className="alert" role="alert">
            {message}
          </p>
        )}
        {notice && <p role="status">{notice}</p>}
        <div className="btn-row">
          <button className="btn" type="button" disabled={saving} onClick={reloadSaved}>
            Reload saved setup
          </button>
          <button className="btn btn-primary" type="submit" disabled={saving || readOnly}>
            {saving ? 'Working…' : 'Save Interview Setup'}
          </button>
        </div>
        <p>Reloading the saved setup replaces unsaved settings.</p>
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
