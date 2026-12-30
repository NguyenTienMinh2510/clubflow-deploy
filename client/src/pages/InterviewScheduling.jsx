import ColumnFilter, { FilterSummary } from '../components/ColumnFilter.jsx'
import SelectControl from '../components/SelectControl.jsx'
import './ReviewPages.css'
import CampaignPicker from '../components/CampaignPicker.jsx'
import { useCampaign } from '../lib/useCampaign.js'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import StatusBadge from '../components/StatusBadge.jsx'
import { EmptyState, ErrorState, Loading } from '../components/States.jsx'
import { api } from '../lib/api.js'
import { dateFormat, fromServer, t } from '../lib/i18n.js'
import { useAuth } from '../lib/auth.jsx'
import { useApi } from '../lib/useApi.js'
import './InterviewScheduling.css'

const vietnamTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
const longDate = dateFormat({ timeZone: 'UTC', dateStyle: 'long' })
const clock = (value) => vietnamTime.format(new Date(value))
const statuses = { proposed: 'Proposed', conflict: 'Conflict', unassigned: 'Unassigned', confirmed: 'Confirmed' }
const editActions = { proposed: 'Edit', conflict: 'Resolve', unassigned: '+ Assign Slot' }
const requiredSlotMessages = {
  start: 'Choose an interview time.',
  interviewerId: 'Choose an interviewer.',
  roomId: 'Choose a selected room.',
}
const noFilters = { search: '', position: '', interviewer: '', room: '', status: '' }
// Without letter case and Vietnamese marks, so "do duc" finds "Đỗ Đức"
const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase().trim()
const slotFields = Object.keys(requiredSlotMessages)

// Each count is also the filter for its status
function ScheduleCounts({ rows, confirmed = false, picked, onPick }) {
  return (
    <div className="btn-row" role="group" aria-label={t('Schedule summary')}>
      {confirmed ? (
        <strong>{t('{count} confirmed interviews', { count: rows.length })}</strong>
      ) : (
        Object.entries(statuses)
          .filter(([status]) => status !== 'confirmed')
          .map(([status, label]) => (
            <button
              key={status}
              className="count-filter"
              type="button"
              disabled={!rows.length}
              aria-pressed={picked === status}
              onClick={() => onPick(picked === status ? '' : status)}
            >
              <StatusBadge
                status={status}
                label={`${rows.filter((row) => row.status === status).length} ${t(label)}`}
              />
            </button>
          ))
      )}
    </div>
  )
}

export default function InterviewScheduling() {
  const { data, loading, error, reload } = useApi('/api/campaigns')
  const [campaign, choose] = useCampaign(data?.campaigns)

  return (
    <section className="page schedule-page form">
      <h1>{t('Interview scheduling')}</h1>
      {loading ? (
        <Loading label={t('Loading campaigns')} />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} title={t('Campaigns could not be loaded')} />
      ) : campaign ? (
        <>
          <CampaignPicker campaigns={data.campaigns} campaign={campaign} onChoose={choose} />
          <CampaignSchedule key={campaign.id} campaign={campaign} />
        </>
      ) : (
        <>
          <ScheduleCounts rows={[]} />
          <EmptyState title={t('No published campaign')}>
            <p>{t('Publish a campaign before scheduling interviews.')}</p>
          </EmptyState>
        </>
      )}
    </section>
  )
}

function CampaignSchedule({ campaign }) {
  const id = encodeURIComponent(campaign.id)
  const path = `/api/campaigns/${id}/schedule`
  const setupPath = `/api/executive/campaigns/${id}`
  const schedule = useApi(path)
  const setup = useApi(`${setupPath}/interview-setup`)
  const interviewers = useApi(`${setupPath}/interviewers`)
  const rooms = useApi(`${setupPath}/rooms`)
  const queries = [schedule, setup, interviewers, rooms]
  const failed = queries.filter((query) => query.error)

  if (queries.some((query) => query.loading)) return <Loading label={t('Loading the schedule and interview setup')} />
  if (failed.length) {
    return (
      <ErrorState
        error={failed[0].error}
        onRetry={() => failed.forEach((query) => query.reload())}
        title={t('Scheduling data could not be loaded')}
      />
    )
  }

  return (
    <ScheduleWorkspace
      campaign={campaign}
      path={path}
      schedule={schedule.data.schedule}
      setSchedule={schedule.setData}
      setup={setup.data.setup}
      interviewers={interviewers.data.interviewers}
      rooms={rooms.data.rooms}
    />
  )
}

function ScheduleWorkspace({ campaign, path, schedule, setSchedule, setup, interviewers, rooms }) {
  const { token } = useAuth()
  const { rows, status, params } = schedule
  const confirmed = status === 'confirmed'
  const [range, setRange] = useState(() => {
    const first = setup.interviewWindows.map((window) => clock(window.start)).sort()[0] ?? ''
    const last =
      setup.interviewWindows
        .map((window) => clock(window.end))
        .sort()
        .at(-1) ?? ''
    return { start: params?.start ?? first, end: params?.end ?? last }
  })
  const [edits, setEdits] = useState({})
  const [filters, setFilters] = useState(noFilters)
  const [action, setAction] = useState(null)
  const [generateError, setGenerateError] = useState(null)
  const [showRequiredErrors, setShowRequiredErrors] = useState(false)
  const [saveFeedback, setSaveFeedback] = useState(null)

  const pending = rows.flatMap((row) => {
    const draft = edits[row.applicationId]
    return draft && slotFields.some((key) => draft[key] !== (row[key] ?? ''))
      ? [{ applicationId: row.applicationId, ...draft }]
      : []
  })
  const updateFilter = (key, value) => setFilters({ ...filters, [key]: value })
  const choices = (key) => [['', t('All')], ...valuesOf(key).map((value) => [value, value])]
  // A row being edited stays in view, so an unsaved change is never hidden
  const visibleRows = rows.filter(
    (row) =>
      edits[row.applicationId] ||
      (plain(`${row.applicantName} ${row.applicationId}`).includes(plain(filters.search)) &&
        (!filters.position || row.positionTitle === filters.position) &&
        (!filters.interviewer || row.interviewerName === filters.interviewer) &&
        (!filters.room || row.roomName === filters.room) &&
        (!filters.status || row.status === filters.status)),
  )
  const valuesOf = (key) => [...new Set(rows.map((row) => row[key]).filter(Boolean))].sort((a, b) => a.localeCompare(b))
  const incompleteRows = new Set(
    pending.filter((row) => slotFields.some((field) => !row[field])).map((row) => row.applicationId),
  )
  const timeOptions = setup.interviewWindows
    .filter((window) => Date.parse(window.end) - Date.parse(window.start) >= setup.slotMinutes * 60_000)
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
    .map((window) => ({ value: window.start, label: clock(window.start) }))
  // Interviews only fit inside offered windows, so their edges are the only useful limits
  const rangeOptions = (side) =>
    [...new Set([...setup.interviewWindows.map((window) => clock(window[side])), range[side]])]
      .filter(Boolean)
      .sort()
      .map((value) => ({ value, label: value }))
  const roomOptions = rooms
    .filter((room) => setup.roomIds.includes(room.id))
    .map(({ id, name }) => ({ value: id, label: name }))

  function changeRange(key, value) {
    setRange((current) => ({ ...current, [key]: value }))
    setGenerateError(null)
  }

  function startEditing(row) {
    const { start, interviewerId, roomId, applicationId } = row
    setEdits((current) => ({
      ...current,
      [applicationId]: {
        start: start ?? '',
        interviewerId: interviewerId ?? '',
        roomId: roomId ?? '',
      },
    }))
  }

  function editField(id, field, value) {
    setEdits((current) => ({ ...current, [id]: { ...current[id], [field]: value } }))
    clearSaveErrors(id, field)
  }

  function cancelEdit(id) {
    setEdits((current) => {
      const next = { ...current }
      delete next[id]
      return next
    })
    clearSaveErrors(id)
  }

  function clearSaveErrors(id, field) {
    setSaveFeedback((current) => {
      if (!current) return null
      const prefix = `rows[${current.ids.indexOf(id)}].`
      const fields = Object.fromEntries(
        Object.entries(current.error.fields ?? {}).filter(([key]) =>
          field ? key !== prefix + field : !key.startsWith(prefix),
        ),
      )
      return Object.keys(fields).length ? { ...current, error: { message: current.error.message, fields } } : null
    })
  }

  async function generate(event) {
    event.preventDefault()
    if (action || confirmed || pending.length) return
    const errors = {}
    if (!range.start) errors.start = 'Enter the earliest start time.'
    if (!range.end) errors.end = 'Enter the latest end time.'
    else if (range.start && range.end <= range.start) errors.end = 'The end must be after the start.'
    setGenerateError(null)
    if (Object.keys(errors).length) {
      setGenerateError({ fields: errors })
      return
    }
    setAction('generate')
    try {
      const body = { date: setup.interviewDate, ...range, slotMinutes: setup.slotMinutes }
      setSchedule(await api(`${path}/generate`, { method: 'POST', token, body }))
      setEdits({})
      setShowRequiredErrors(false)
      setSaveFeedback(null)
    } catch (error) {
      setGenerateError(error)
    } finally {
      setAction(null)
    }
  }

  async function save(event) {
    event.preventDefault()
    if (action || confirmed || !pending.length) return
    setShowRequiredErrors(true)
    setSaveFeedback(null)
    if (incompleteRows.size) return
    setAction('save')
    try {
      setSchedule(await api(path, { method: 'PATCH', token, body: { rows: pending } }))
      setEdits({})
      setShowRequiredErrors(false)
    } catch (error) {
      setSaveFeedback({ ids: pending.map((row) => row.applicationId), error })
    } finally {
      setAction(null)
    }
  }

  return (
    <>
      <div className="card schedule-summary">
        <div className="schedule-title">
          <h2>{campaign.name}</h2>
          {status !== 'none' && <StatusBadge status={status} />}
        </div>
        <p>
          {t('Interviews on {date}, {minutes} minutes each, Vietnam time.', {
            date: longDate.format(new Date(`${setup.interviewDate}T00:00:00Z`)),
            minutes: setup.slotMinutes,
          })}{' '}
          {!confirmed && (
            <Link to={`/executive/campaigns/${encodeURIComponent(campaign.id)}/interview-setup`}>
              {t('Change in Setup')}
            </Link>
          )}
        </p>
        {!confirmed && (
          <form className="schedule-fields" onSubmit={generate} noValidate>
            <Field
              id="schedule-start"
              label={t('Earliest start')}
              options={rangeOptions('start')}
              disabled={Boolean(action)}
              value={range.start}
              onChange={(e) => changeRange('start', e.target.value)}
              error={t(generateError?.fields?.start)}
            />
            <Field
              id="schedule-end"
              label={t('Latest end')}
              options={rangeOptions('end')}
              disabled={Boolean(action)}
              value={range.end}
              onChange={(e) => changeRange('end', e.target.value)}
              error={t(generateError?.fields?.end)}
            />
            <button className="btn btn-primary" disabled={Boolean(action) || pending.length > 0}>
              {action === 'generate' ? t('Generating…') : t('Generate Draft')}
            </button>
          </form>
        )}
        {generateError?.message && (
          <p className="alert" role="alert">
            {[generateError.message, generateError.fields?.date, generateError.fields?.slotMinutes]
              .filter(Boolean)
              .join(' ')}
          </p>
        )}
        {!confirmed && pending.length > 0 && (
          <p>{t('Save or cancel your slot edits before generating another draft.')}</p>
        )}
        <ScheduleCounts
          rows={rows}
          confirmed={confirmed}
          picked={filters.status}
          onPick={(value) => setFilters({ ...filters, status: value })}
        />
      </div>
      {confirmed && <p role="status">{t('The confirmed schedule is read-only.')}</p>}
      {rows.length > 0 && (
        <FilterSummary
          filters={[
            ['search', t('Search'), filters.search],
            ['position', t('Position'), filters.position],
            ['interviewer', t('Interviewer'), filters.interviewer],
            ['room', t('Room'), filters.room],
            ['status', t('Status'), t(statuses[filters.status])],
          ]}
          onRemove={(key) => updateFilter(key, '')}
          onClear={() => setFilters(noFilters)}
        >
          {t('Showing {shown} of {total} interviews', { shown: visibleRows.length, total: rows.length })}
        </FilterSummary>
      )}
      {rows.length ? (
        <form className="form" onSubmit={save} noValidate>
          <div className="table-wrap schedule-slots" tabIndex={0} role="region" aria-label={t('Interview slots')}>
            <table>
              <caption className="visually-hidden">{t('Interview slots grouped by application')}</caption>
              <thead>
                <tr>
                  <th scope="col">
                    <ColumnFilter
                      label={t('Application')}
                      active={filters.search || filters.position}
                      options={choices('positionTitle')}
                      value={filters.position}
                      onChange={(value) => updateFilter('position', value)}
                    >
                      <div className="field">
                        <label htmlFor="slots-search">{t('Search')}</label>
                        <input
                          id="slots-search"
                          type="search"
                          placeholder={t('Name or application ID')}
                          value={filters.search}
                          onChange={(e) => updateFilter('search', e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') e.preventDefault()
                          }}
                        />
                      </div>
                      <strong>{t('Position')}</strong>
                    </ColumnFilter>
                  </th>
                  <th scope="col">{t('Time')}</th>
                  <th scope="col">
                    <ColumnFilter
                      label={t('Interviewer')}
                      active={filters.interviewer}
                      options={choices('interviewerName')}
                      value={filters.interviewer}
                      onChange={(value) => updateFilter('interviewer', value)}
                    />
                  </th>
                  <th scope="col">
                    <ColumnFilter
                      label={t('Room')}
                      active={filters.room}
                      options={choices('roomName')}
                      value={filters.room}
                      onChange={(value) => updateFilter('room', value)}
                    />
                  </th>
                  <th scope="col">
                    <ColumnFilter
                      label={t('Status')}
                      active={filters.status}
                      options={[
                        ['', t('All statuses')],
                        ...Object.entries(statuses)
                          .filter(([key]) => confirmed === (key === 'confirmed'))
                          .map(([key, text]) => [key, t(text)]),
                      ]}
                      value={filters.status}
                      onChange={(value) => updateFilter('status', value)}
                    />
                  </th>
                  {!confirmed && <th scope="col">{t('Actions')}</th>}
                </tr>
              </thead>
              <tbody>
                {visibleRows.length === 0 && (
                  <tr>
                    <td colSpan={confirmed ? 5 : 6}>{t('No interview matches these filters.')}</td>
                  </tr>
                )}
                {visibleRows.map((row) => {
                  const { applicationId } = row
                  const edit = !confirmed && edits[applicationId]
                  const index = saveFeedback?.ids.indexOf(applicationId)
                  const rowError = (field) => {
                    if (showRequiredErrors && incompleteRows.has(applicationId) && !edit[field]) {
                      return t(requiredSlotMessages[field])
                    }
                    return saveFeedback?.error.fields?.[`rows[${index}].${field}`]
                  }
                  const qualified = setup.assignments.filter((assignment) =>
                    assignment.positionIds.includes(row.positionId),
                  )
                  const interviewerOptions = interviewers
                    .filter(({ id }) => qualified.some((a) => a.interviewerId === id))
                    .map(({ id, name }) => ({ value: id, label: name }))

                  return (
                    <tr key={applicationId}>
                      <th scope="row">
                        {row.applicantName}
                        <br />
                        {applicationId} · {row.positionTitle}
                      </th>
                      <td>
                        {edit ? (
                          <Field
                            id={`time-${applicationId}`}
                            label={t('Start time')}
                            disabled={Boolean(action)}
                            value={edit.start}
                            options={timeOptions}
                            onChange={(e) => editField(applicationId, 'start', e.target.value)}
                            error={rowError('start')}
                          />
                        ) : row.start ? (
                          `${clock(row.start)}–${clock(row.end)}`
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        {edit ? (
                          <Field
                            id={`interviewer-${applicationId}`}
                            label={t('Interviewer')}
                            disabled={Boolean(action)}
                            value={edit.interviewerId}
                            options={interviewerOptions}
                            onChange={(e) => editField(applicationId, 'interviewerId', e.target.value)}
                            error={rowError('interviewerId')}
                          />
                        ) : (
                          (row.interviewerName ?? '—')
                        )}
                      </td>
                      <td>
                        {edit ? (
                          <Field
                            id={`room-${applicationId}`}
                            label={t('Room')}
                            disabled={Boolean(action)}
                            value={edit.roomId}
                            options={roomOptions}
                            onChange={(e) => editField(applicationId, 'roomId', e.target.value)}
                            error={rowError('roomId')}
                          />
                        ) : (
                          (row.roomName ?? '—')
                        )}
                      </td>
                      <td>
                        <StatusBadge status={confirmed ? 'confirmed' : row.status} />
                        {row.reason && <div className="row-reason">{fromServer(row.reason)}</div>}
                      </td>
                      {!confirmed && (
                        <td>
                          <button
                            className="btn"
                            type="button"
                            disabled={Boolean(action)}
                            onClick={() => (edit ? cancelEdit(applicationId) : startEditing(row))}
                          >
                            {edit ? t('Cancel edit') : t(editActions[row.status])}
                          </button>
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {showRequiredErrors && incompleteRows.size > 0 ? (
            <ErrorState
              error={{ message: t('Complete the selected slots before saving.') }}
              title={t('Changes could not be saved')}
            />
          ) : (
            saveFeedback && <ErrorState error={saveFeedback.error} title={t('Changes could not be saved')} />
          )}
          <div className="btn-row">
            <button className="btn" type="button" onClick={() => exportSchedule(schedule)} disabled={Boolean(action)}>
              {t('Export CSV')}
            </button>
            {!action && pending.length === 0 && (
              <Link
                className="btn btn-end"
                to={`/executive/schedule/confirm?campaignId=${encodeURIComponent(campaign.id)}`}
              >
                {confirmed ? t('View confirmed schedule') : t('Continue to schedule confirmation')}
              </Link>
            )}
            {!confirmed && (
              <button className="btn btn-primary" disabled={Boolean(action) || !pending.length}>
                {action === 'save' ? t('Saving…') : t('Save Changes')}
              </button>
            )}
          </div>
        </form>
      ) : (
        <EmptyState title={t('No interview slots')}>
          <p>
            {status === 'none'
              ? t('Generate a draft to see the interview schedule.')
              : t('There are no interviews to show.')}
          </p>
        </EmptyState>
      )}
    </>
  )
}

function Field({ id, label, error, options, ...props }) {
  const aria = { 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? `${id}-error` : undefined }

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {options ? (
        <SelectControl id={id} {...aria} {...props}>
          <option value="">{t('Select {field}', { field: label.toLowerCase() })}</option>
          {options.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectControl>
      ) : (
        <input id={id} {...aria} {...props} />
      )}
      {error && (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  )
}

function exportSchedule({ campaignId, status, rows }) {
  const table = [
    [
      'Application',
      'Applicant',
      'Position',
      'Start (Vietnam time)',
      'End (Vietnam time)',
      'Interviewer',
      'Room',
      'Status',
      'Reason',
    ].map((heading) => t(heading)),
    ...rows.map((row) => [
      row.applicationId,
      row.applicantName,
      row.positionTitle,
      row.start,
      row.end,
      row.interviewerName,
      row.roomName,
      t(statuses[status === 'confirmed' ? 'confirmed' : row.status]),
      fromServer(row.reason),
    ]),
  ]
  const csv = table
    .map((row) =>
      row
        .map((cell) => {
          const value = String(cell ?? '')
          const text = /^[\t\r\n]/.test(value) || /^\s*[=+\-@]/.test(value) ? `'${value}` : value
          return `"${text.replaceAll('"', '""')}"`
        })
        .join(','),
    )
    .join('\r\n')
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv, '\r\n'], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `interview-schedule-${campaignId}.csv`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
