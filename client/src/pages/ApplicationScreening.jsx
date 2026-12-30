import ColumnFilter, { FilterSummary } from '../components/ColumnFilter.jsx'
import CampaignPicker from '../components/CampaignPicker.jsx'
import { useCampaign } from '../lib/useCampaign.js'
import SelectControl from '../components/SelectControl.jsx'
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Link, useSearchParams } from 'react-router-dom'
import { RequireRole, useAuth } from '../lib/auth.jsx'
import { api } from '../lib/api.js'
import StatusBadge from '../components/StatusBadge.jsx'
import { EmptyState, ErrorState, Loading } from '../components/States.jsx'
import { useScreeningResource } from './useScreeningResource.js'
import {
  codePoints,
  normalizeSearch,
  readScreeningQuery,
  screeningPath,
  validateNote,
  validateReason,
} from './screening-query.mjs'
import './ApplicationScreening.css'

const dateTime = (value) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(value),
  )
const emptyCounts = {
  totalApplications: 0,
  totalApplicants: 0,
  byStatus: { submitted: 0, shortlisted: 0, rejected: 0 },
}

export default function ApplicationScreening() {
  return (
    <RequireRole roles={['executive']}>
      <ScreeningCampaign />
    </RequireRole>
  )
}

function ScreeningCampaign() {
  const campaigns = useScreeningResource('/api/campaigns')
  const [params] = useSearchParams()
  const requested = params.get('campaignId')
  const [current, choose] = useCampaign(campaigns.data?.campaigns)
  const campaign = requested && current?.id !== requested ? null : current
  return (
    <section className="screening page form">
      <h1>Application screening</h1>
      {campaigns.loading ? (
        <Loading label="Loading campaigns" />
      ) : campaigns.error ? (
        <ErrorState error={campaigns.error} onRetry={campaigns.reload} title="Campaigns could not be loaded" />
      ) : campaign ? (
        <>
          <CampaignPicker campaigns={campaigns.data.campaigns} campaign={campaign} onChoose={choose} />
          <ScreeningWorkspace key={campaign.id} campaign={campaign} />
        </>
      ) : (
        <>
          <Statistics counts={emptyCounts} />
          <EmptyState
            title={requested && campaigns.data?.campaigns.length ? 'Campaign unavailable' : 'No published campaign'}
          >
            <p>Choose a published campaign before reviewing applications.</p>
            <Link className="btn" to="/executive/applications">
              View current campaign
            </Link>
          </EmptyState>
        </>
      )}
    </section>
  )
}

function Statistics({ counts }) {
  return (
    <dl className="screening-counts" aria-label="Application statistics">
      {[
        [counts.totalApplications, 'Applications'],
        [counts.totalApplicants, 'Distinct applicants'],
        [counts.byStatus.submitted, 'Pending Review'],
        [counts.byStatus.shortlisted, 'Shortlisted'],
        [counts.byStatus.rejected, 'Rejected'],
      ].map(([value, label]) => (
        <div className="card" key={label}>
          <dt>{label}</dt>
          <dd>
            {/* key: a changed count replays the fade */}
            <motion.span key={value} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
              {value}
            </motion.span>
          </dd>
        </div>
      ))}
    </dl>
  )
}

function ScreeningWorkspace({ campaign }) {
  const { token } = useAuth()
  const [params, setParams] = useSearchParams()
  const query = readScreeningQuery(params)
  const [searchDraft, setSearchDraft] = useState({ query: query.q, value: query.q })
  const search = searchDraft.query === query.q ? searchDraft.value : query.q
  const setSearch = (value) => setSearchDraft({ query: query.q, value })
  const [busy, setBusy] = useState(false)
  const [exporting, setExporting] = useState(false)
  const exportLock = useRef(false)
  const [exportError, setExportError] = useState(null)
  const [notice, setNotice] = useState('')
  const searchError = codePoints(normalizeSearch(search)) > 100 ? 'Use at most 100 characters for search.' : ''
  const validSearch = codePoints(normalizeSearch(query.q)) <= 100
  const list = useScreeningResource(validSearch ? screeningPath('list', query, campaign.id) : null)
  const stats = useScreeningResource(validSearch ? screeningPath('statistics', query, campaign.id) : null)
  const schedule = useScreeningResource(`/api/campaigns/${encodeURIComponent(campaign.id)}/schedule`)
  const locked = schedule.data?.schedule.status === 'confirmed'
  const exportController = useRef(null)

  function change(values, { replace = false, resetPage = true } = {}) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.set('campaignId', campaign.id)
        if (resetPage) next.delete('page')
        for (const [key, value] of Object.entries(values)) {
          if (value === '') next.delete(key)
          else next.set(key, String(value))
        }
        return next
      },
      { replace, preventScrollReset: true },
    )
  }

  useEffect(() => {
    if (busy || searchError || normalizeSearch(search) === normalizeSearch(query.q)) return
    const timer = setTimeout(() => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current)
          next.set('campaignId', campaign.id)
          next.delete('page')
          const value = normalizeSearch(search)
          if (value) next.set('q', value)
          else next.delete('q')
          return next
        },
        { replace: true, preventScrollReset: true },
      )
    }, 350)
    return () => clearTimeout(timer)
  }, [search, searchError, query.q, campaign.id, setParams, busy])
  useEffect(() => () => exportController.current?.abort(), [])

  // A decision can remove the last result on a filtered page. Recover once from
  // the authoritative pagination answer, retaining every other list parameter.
  useEffect(() => {
    const pagination = list.data?.pagination
    if (!pagination || query.page <= Math.max(1, pagination.totalPages)) return
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.set('page', String(Math.max(1, pagination.totalPages)))
        return next
      },
      { replace: true, preventScrollReset: true },
    )
  }, [list.data, query.page, setParams])

  function closeDetail() {
    if (busy) return
    const id = query.applicationId
    change({ applicationId: '' }, { resetPage: false })
    requestAnimationFrame(() => document.getElementById(`screening-open-${id}`)?.focus())
  }

  function reviewed(application) {
    setNotice(`${application.id}: screening decision saved.`)
    // Apply the mutation answer immediately, then reconcile membership, order,
    // distinct applicants and pagination with the server's filtered relation.
    if (list.data)
      list.setData({
        ...list.data,
        applications: list.data.applications.map((row) =>
          row.id === application.id ? { ...row, ...application } : row,
        ),
      })
    list.reload()
    stats.reload()
  }

  async function exportCsv() {
    if (exportLock.current) return
    exportLock.current = true
    setExporting(true)
    setExportError(null)
    const controller = new AbortController()
    exportController.current = controller
    try {
      const blob = await api(screeningPath('export.csv', query, campaign.id), { token, signal: controller.signal })
      if (controller.signal.aborted) return
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'clubflow-applications.csv'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      setNotice('CSV exported: all matching applications, across every page.')
    } catch (error) {
      if (!controller.signal.aborted) setExportError(error)
    } finally {
      exportLock.current = false
      if (!controller.signal.aborted) setExporting(false)
    }
  }

  const positions = campaign.positions.map((item) => [item.id, item.title])
  const statuses = [
    ['submitted', 'Pending Review'],
    ['shortlisted', 'Shortlisted'],
    ['rejected', 'Rejected'],
  ]
  function sortHeader(key, label, filter) {
    const sorted = query.sortBy === key
    const ascending = query.sortOrder === 'asc'
    const title = (
      <button
        type="button"
        className="screening-sort"
        disabled={busy}
        aria-label={`Sort by ${label}`}
        onClick={() => change({ sortBy: key, sortOrder: sorted && ascending ? 'desc' : 'asc' })}
      >
        {label}
        <span aria-hidden="true">{sorted ? (ascending ? '↑' : '↓') : '↕'}</span>
      </button>
    )
    return (
      <th scope="col" aria-sort={sorted ? (ascending ? 'ascending' : 'descending') : undefined}>
        {filter ? <ColumnFilter label={label} title={title} disabled={busy} {...filter} /> : title}
      </th>
    )
  }
  const filtersSettled = !searchError && validSearch && normalizeSearch(search) === normalizeSearch(query.q)
  return (
    <>
      <div className="screening-heading">
        <div>
          <h2>{campaign.name}</h2>
          <p>
            Closes {dateTime(campaign.closesAt)} · Interview date {campaign.interviewDate} · Vietnam time (UTC+7)
          </p>
        </div>
        <Link className="btn" to={`/executive/schedule?campaignId=${encodeURIComponent(campaign.id)}`}>
          Continue to Interview Scheduling
        </Link>
      </div>
      <p>
        Draft scheduling uses Shortlisted applications. Confirmation requires closed intake and every application
        reviewed.
      </p>
      {schedule.loading ? (
        <Loading label="Checking schedule lock" lines={1} />
      ) : schedule.error ? (
        <ErrorState error={schedule.error} onRetry={schedule.reload} title="Review permissions could not be checked" />
      ) : locked ? (
        <p className="state" role="status">
          Schedule Confirmed. Application notes and screening decisions are read-only.
        </p>
      ) : (
        <p>Screening is editable until the schedule is Confirmed, including after intake closes.</p>
      )}
      <p>Statistics and CSV cover all matching applications in this campaign, before pagination.</p>
      {stats.loading ? (
        <Loading label="Loading application statistics" lines={2} />
      ) : stats.error ? (
        <ErrorState error={stats.error} onRetry={stats.reload} title="Statistics could not be loaded" />
      ) : (
        stats.data && <Statistics counts={stats.data} />
      )}
      <div className="screening-export btn-row">
        <h2>Applications</h2>
        <button
          className="btn"
          type="button"
          disabled={busy || exporting || !filtersSettled || list.loading || Boolean(list.error)}
          onClick={exportCsv}
        >
          {exporting ? 'Exporting…' : 'Export CSV'}
        </button>
      </div>
      {exportError && <ErrorState error={exportError} onRetry={exportCsv} title="CSV export failed" />}
      <p role="status" aria-live="polite">
        {notice}
      </p>
      <div className={`screening-workspace${query.applicationId ? ' screening-with-detail' : ''}`}>
        <section aria-label="Application list" className="screening-list" aria-busy={list.loading}>
          <FilterSummary
            filters={[
              ['q', 'Search', search || query.q],
              ['positionId', 'Position', positions.find(([id]) => id === query.positionId)?.[1] ?? query.positionId],
              ['status', 'Status', statuses.find(([id]) => id === query.status)?.[1] ?? query.status],
            ]}
            disabled={busy}
            onRemove={(key) => {
              if (key === 'q') setSearch('')
              change({ [key]: '' })
            }}
            onClear={() => {
              setSearch('')
              change({ q: '', positionId: '', status: '' })
            }}
          >
            {list.data && `Showing ${list.data.applications.length} of ${list.data.pagination.totalItems} applications`}
          </FilterSummary>
          <div
            className="table-wrap"
            role="region"
            aria-label="Applications table, scroll horizontally for more columns"
            tabIndex={0}
          >
            <table>
              <caption className="visually-hidden">Applications matching current filters</caption>
              <thead>
                <tr>
                  {sortHeader('applicantName', 'Applicant', {
                    active: search || query.q,
                    children: (
                      <div className="field">
                        <label htmlFor="screening-search">Search applications</label>
                        <input
                          id="screening-search"
                          type="search"
                          disabled={busy}
                          value={search}
                          onChange={(event) => setSearch(event.target.value)}
                          aria-invalid={Boolean(searchError || !validSearch || list.error?.fields?.q)}
                          aria-describedby="screening-search-help screening-search-error"
                        />
                        <span id="screening-search-help">Name, student ID, application ID or email</span>
                        <span id="screening-search-error" className="field-error">
                          {searchError ||
                            (!validSearch ? 'Use at most 100 characters for search.' : list.error?.fields?.q)}
                        </span>
                      </div>
                    ),
                  })}
                  {sortHeader('positionTitle', 'Position', {
                    active: query.positionId,
                    options: [['', 'All positions'], ...positions],
                    value: query.positionId,
                    error: list.error?.fields?.positionId,
                    onChange: (positionId) => change({ positionId }),
                  })}
                  {sortHeader('submittedAt', 'Submitted (UTC+7)')}
                  {sortHeader('status', 'Status', {
                    active: query.status,
                    options: [['', 'All statuses'], ...statuses],
                    value: query.status,
                    error: list.error?.fields?.status,
                    onChange: (status) => change({ status }),
                  })}
                  <th scope="col">Details</th>
                </tr>
              </thead>
              <tbody>
                {list.data?.applications.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.applicant.name}</strong>
                      <br />
                      {row.applicant.studentId}
                      <br />
                      {row.id}
                    </td>
                    <td>{row.position.title}</td>
                    <td>{dateTime(row.submittedAt)}</td>
                    <td>
                      <StatusBadge status={row.status} />
                    </td>
                    <td>
                      <button
                        id={`screening-open-${row.id}`}
                        className="btn"
                        type="button"
                        disabled={busy}
                        aria-expanded={query.applicationId === row.id}
                        aria-controls="screening-detail"
                        onClick={() => change({ applicationId: row.id }, { resetPage: false })}
                      >
                        View {row.id}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {list.loading && <Loading label="Loading applications" />}
          {list.error && (
            <ErrorState error={list.error} onRetry={list.reload} title="Applications could not be loaded" />
          )}
          {list.data && (
            <>
              {!list.data.applications.length && (
                <EmptyState title="No matching applications">
                  <p>Try clearing filters or return when applications have been submitted.</p>
                </EmptyState>
              )}
              <nav className="screening-pagination" aria-label="Application pages">
                <PageSize disabled={busy} value={query.pageSize} onChange={(pageSize) => change({ pageSize })} />
                <button
                  className="btn"
                  type="button"
                  disabled={busy || query.page <= 1}
                  onClick={() => change({ page: query.page - 1 }, { resetPage: false })}
                >
                  Previous page
                </button>
                <span>
                  {list.data.pagination.totalItems} applications · Page{' '}
                  {list.data.pagination.totalPages ? query.page : 0} of {list.data.pagination.totalPages}
                </span>
                <button
                  className="btn"
                  type="button"
                  disabled={busy || query.page >= list.data.pagination.totalPages}
                  onClick={() => change({ page: query.page + 1 }, { resetPage: false })}
                >
                  Next page
                </button>
              </nav>
            </>
          )}
        </section>
        {/* The wrapper stays for the closing fade; the keyed drawer inside resets per application */}
        <AnimatePresence>
          {query.applicationId && (
            <motion.div
              key="drawer"
              className="screening-drawer"
              exit={{ opacity: 0, x: 12 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              <ApplicationDrawer
                key={`${campaign.id}/${query.applicationId}`}
                id={query.applicationId}
                campaign={campaign}
                onClose={closeDetail}
                onReviewed={reviewed}
                onBusy={setBusy}
                busy={busy}
                locked={locked || schedule.loading || Boolean(schedule.error)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  )
}

function PageSize({ value, onChange, disabled }) {
  return (
    <div className="field">
      <label htmlFor="screening-page-size">Page size</label>
      <SelectControl
        id="screening-page-size"
        disabled={disabled}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {[10, 25, 50, 100].map((size) => (
          <option key={size}>{size}</option>
        ))}
      </SelectControl>
    </div>
  )
}

function ApplicationDrawer({ id, campaign, onClose, onReviewed, onBusy, locked, busy }) {
  const detail = useScreeningResource(`/api/applications/${encodeURIComponent(id)}`)
  // Detail reloads unmount the form. Keep only this application's unsaved text
  // in the drawer so a concurrent confirmation cannot discard the user's work.
  const [draft, setDraft] = useState({})
  const updateDraft = (field, value) => setDraft((current) => ({ ...current, [field]: value }))
  const heading = useRef(null)
  useEffect(() => {
    heading.current?.focus()
  }, [])
  return (
    <motion.aside
      id="screening-detail"
      className="screening-detail card"
      aria-labelledby="screening-detail-title"
      initial={{ opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          onClose()
        }
      }}
    >
      <h2 id="screening-detail-title" ref={heading} tabIndex={-1}>
        Application {id}
      </h2>
      <button className="btn" type="button" disabled={busy} onClick={onClose}>
        Close details
      </button>
      {detail.loading ? (
        <Loading label="Loading application details" />
      ) : detail.error ? (
        <ErrorState error={detail.error} onRetry={detail.reload} title="Application details could not be loaded" />
      ) : detail.data?.application.campaignId !== campaign.id ? (
        <p role="alert">This application does not belong to the selected campaign.</p>
      ) : (
        <ApplicationReview
          key={detail.data.application.id}
          application={detail.data.application}
          draft={draft}
          onDraft={updateDraft}
          campaign={campaign}
          locked={locked}
          onBusy={onBusy}
          onReviewed={onReviewed}
          onRefresh={detail.reload}
        />
      )}
    </motion.aside>
  )
}

function ApplicationReview({ application: initial, draft, onDraft, campaign, locked, onBusy, onReviewed, onRefresh }) {
  const { token } = useAuth()
  const [application, setApplication] = useState(initial)
  const [note, setNote] = useState(draft.note ?? initial.note)
  const [reason, setReason] = useState(draft.reason ?? '')
  const [attempted, setAttempted] = useState({})
  const [failure, setFailure] = useState(null)
  const [message, setMessage] = useState('')
  const [action, setAction] = useState('')
  const actionLock = useRef(false)
  const request = useRef(null)
  const [cvUrl, setCvUrl] = useState('')
  const [cvError, setCvError] = useState(null)
  const cvRequest = useRef(null)
  const cvLock = useRef(false)
  const [cvLoading, setCvLoading] = useState(false)
  useEffect(
    () => () => {
      request.current?.abort()
      cvRequest.current?.abort()
      onBusy(false)
    },
    [onBusy],
  )
  useEffect(
    () => () => {
      if (cvUrl) URL.revokeObjectURL(cvUrl)
    },
    [cvUrl],
  )
  const readOnly = locked || application.reviewLocked
  const noteError = attempted.note ? validateNote(note) || failure?.fields?.note : ''
  const reasonError = attempted.screening ? validateReason(reason) || failure?.fields?.rejectionReason : ''

  async function mutate(kind, status) {
    if (readOnly || actionLock.current || (kind === 'screening' && application.status !== 'submitted')) return
    setAttempted((current) => ({ ...current, [kind]: true }))
    if (kind === 'note' ? validateNote(note) : status === 'rejected' && validateReason(reason)) return
    actionLock.current = true
    setAction(kind)
    onBusy(true)
    setFailure(null)
    setMessage('')
    const controller = new AbortController()
    request.current = controller
    try {
      const body =
        kind === 'note'
          ? { note }
          : { status, ...(status === 'rejected' ? { rejectionReason: reason.trim() || null } : {}) }
      const response = await api(`/api/applications/${encodeURIComponent(application.id)}/${kind}`, {
        method: 'PATCH',
        body,
        token,
        signal: controller.signal,
      })
      if (controller.signal.aborted) return
      setApplication((current) => ({ ...current, ...response.application }))
      if (kind === 'note') {
        onDraft('note', undefined)
        setNote(response.application.note)
        setMessage('Internal note saved.')
      } else {
        setMessage('Screening decision saved.')
        onReviewed(response.application)
      }
    } catch (error) {
      if (controller.signal.aborted) return
      setFailure(error)
      // No automatic mutation retry: a concurrent confirmation/decision needs a
      // fresh detail read while preserving the Executive's unsaved text.
      if (error.status === 409 || error.status === 403 || error.status === 401)
        setApplication((current) => ({ ...current, reviewLocked: true }))
    } finally {
      actionLock.current = false
      if (!controller.signal.aborted) {
        setAction('')
        onBusy(false)
      }
    }
  }

  async function loadCv() {
    if (cvLock.current) return
    cvLock.current = true
    setCvLoading(true)
    setCvError(null)
    const controller = new AbortController()
    cvRequest.current = controller
    try {
      const blob = await api(`/api/applications/${encodeURIComponent(application.id)}/cv`, {
        token,
        signal: controller.signal,
      })
      if (!controller.signal.aborted) setCvUrl(URL.createObjectURL(blob))
    } catch (error) {
      if (!controller.signal.aborted) setCvError(error)
    } finally {
      cvLock.current = false
      if (!controller.signal.aborted) setCvLoading(false)
    }
  }

  function edit(field, value) {
    onDraft(field, value)
    if (field === 'note') setNote(value)
    else setReason(value)
    setFailure((current) =>
      current
        ? {
            ...current,
            message: current.message,
            fields: { ...current.fields, [field === 'note' ? 'note' : 'rejectionReason']: undefined },
          }
        : null,
    )
  }

  return (
    <div className="form">
      <h3>{application.applicant.name}</h3>
      <StatusBadge status={application.status} />
      <dl className="screening-profile">
        {[
          ['Student ID', application.applicant.studentId],
          ['Faculty', application.applicant.faculty],
          ['Email', application.email],
          ['Phone', application.phone],
          ['Position', application.position.title],
          ['Submitted (UTC+7)', dateTime(application.submittedAt)],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <h3>Statement of purpose</h3>
      <p className="screening-prose">{application.statement}</p>
      <h3>Availability (UTC+7)</h3>
      <ul>
        {application.windowIds.map((id) => {
          const window = campaign.interviewWindows.find((item) => item.id === id)
          return <li key={id}>{window ? `${dateTime(window.start)} – ${dateTime(window.end)}` : id}</li>
        })}
      </ul>
      <h3>CV</h3>
      {application.cv ? (
        <>
          <p>
            {application.cv.fileName} · {application.cv.sizeBytes.toLocaleString('en-GB')} bytes
          </p>
          {!cvUrl && (
            <button className="btn" type="button" disabled={cvLoading} onClick={loadCv}>
              {cvLoading ? 'Loading CV…' : 'Load CV'}
            </button>
          )}
          {cvUrl && (
            <>
              <a className="btn" href={cvUrl} target="_blank" rel="noopener noreferrer">
                Open CV PDF in new tab
              </a>
              <iframe className="screening-cv" title={`CV for application ${application.id}`} src={cvUrl} />
            </>
          )}
          {cvError && <ErrorState error={cvError} onRetry={loadCv} title="CV could not be loaded" />}
        </>
      ) : (
        <p>No CV available.</p>
      )}
      {readOnly && <p role="status">Review is read-only. A Confirmed schedule locks notes and screening decisions.</p>}
      {failure && (
        <div className="alert" role="alert">
          <p>{failure.message}</p>
          {readOnly && (
            <button className="btn" type="button" disabled={Boolean(action)} onClick={onRefresh}>
              Refresh application
            </button>
          )}
        </div>
      )}
      <p role="status" aria-live="polite">
        {message}
      </p>
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault()
          mutate('note')
        }}
        noValidate
      >
        <h3>Internal note</h3>
        <div className="field">
          <label htmlFor="screening-note">Private to the Executive</label>
          <textarea
            id="screening-note"
            rows={5}
            value={note}
            readOnly={readOnly}
            disabled={Boolean(action)}
            onChange={(event) => edit('note', event.target.value)}
            aria-invalid={Boolean(noteError)}
            aria-describedby="screening-note-count screening-note-error"
          />
          <span id="screening-note-count">{codePoints(note)} / 2,000 characters</span>
          <span id="screening-note-error" className="field-error">
            {noteError}
          </span>
        </div>
        <button className="btn" type="submit" disabled={readOnly || Boolean(action)}>
          {action === 'note' ? 'Saving…' : 'Save Changes'}
        </button>
      </form>
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault()
          mutate('screening', 'rejected')
        }}
        noValidate
      >
        <h3>CV screening decision</h3>
        {application.status === 'submitted' ? (
          <>
            <p>The decision applies only to {application.id} and cannot be reversed here.</p>
            <div className="field">
              <label htmlFor="screening-reason">Public rejection reason (optional)</label>
              <textarea
                id="screening-reason"
                rows={3}
                value={reason}
                readOnly={readOnly}
                disabled={Boolean(action)}
                onChange={(event) => edit('reason', event.target.value)}
                aria-invalid={Boolean(reasonError)}
                aria-describedby="screening-reason-help screening-reason-error"
              />
              <span id="screening-reason-help">
                Visible to the applicant only when rejected. Maximum 500 characters.
              </span>
              <span id="screening-reason-error" className="field-error">
                {reasonError}
              </span>
            </div>
            {failure?.fields?.status && (
              <p className="field-error" role="alert">
                {failure.fields.status}
              </p>
            )}
            <div className="btn-row">
              <button className="btn btn-danger" type="submit" disabled={readOnly || Boolean(action)}>
                Reject Candidate
              </button>
              <button
                className="btn btn-primary btn-success"
                type="button"
                disabled={readOnly || Boolean(action)}
                onClick={() => mutate('screening', 'shortlisted')}
              >
                Shortlist Candidate
              </button>
            </div>
          </>
        ) : (
          <p>
            This application's screening decision is final.{' '}
            {application.rejectionReason && <>Public reason: {application.rejectionReason}</>}
          </p>
        )}
      </form>
    </div>
  )
}
