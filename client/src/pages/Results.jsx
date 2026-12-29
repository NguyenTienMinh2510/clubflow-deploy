import './ReviewPages.css'
import { useState } from 'react'
import StatusBadge from '../components/StatusBadge.jsx'
import { EmptyState, ErrorState, Loading } from '../components/States.jsx'
import { api } from '../lib/api.js'
import { useAuth } from '../lib/auth.jsx'
import { useApi } from '../lib/useApi.js'

const notificationTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh',
  dateStyle: 'medium',
  timeStyle: 'short',
})

export default function Results() {
  const { data, loading, error, reload } = useApi('/api/campaigns')
  const campaign = data?.campaigns[0]

  return (
    <section className="page results-page form">
      <h1>Recruitment results</h1>
      {loading ? (
        <Loading label="Loading campaigns" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} title="Campaigns could not be loaded" />
      ) : campaign ? (
        <CampaignResults campaign={campaign} />
      ) : (
        <EmptyState title="No published campaign">
          <p>Publish a campaign before recording its results.</p>
        </EmptyState>
      )}
    </section>
  )
}

function CampaignResults({ campaign }) {
  const { token } = useAuth()
  const path = `/api/campaigns/${encodeURIComponent(campaign.id)}/results`
  const { data, loading, error, reload, setData } = useApi(path)
  const [action, setAction] = useState(null)
  const [actionError, setActionError] = useState(null)

  async function update(decision, applicationId) {
    const publishing = decision === undefined
    setAction(publishing ? 'Publishing results…' : 'Saving decision…')
    setActionError(null)
    try {
      const next = publishing
        ? await api(`${path}/publish`, { method: 'POST', token })
        : await api(path, { method: 'PATCH', token, body: { rows: [{ applicationId, decision }] } })
      setData(next)
    } catch (err) {
      setActionError({
        error: err,
        title: publishing ? 'Results could not be published' : 'The decision could not be saved',
      })
    } finally {
      setAction(null)
    }
  }

  if (loading) return <Loading label="Loading recruitment results" />
  if (error) return <ErrorState error={error} onRetry={reload} title="Results could not be loaded" />

  const { status, rows } = data.results
  const published = status === 'published'
  const count = (type) => rows.filter((row) => row.decision === type).length
  const missing = rows.filter((row) => !row.hasAssessment).length

  return (
    <>
      <div className="card">
        <h2>{campaign.name}</h2>
        <p>
          <StatusBadge status={status} label={published ? 'Published' : 'Unpublished'} />
        </p>
        <div className="btn-row" role="group" aria-label="Results summary">
          <StatusBadge status="pass" label={`${count('pass')} Pass`} />
          <StatusBadge status="fail" label={`${count('fail')} Fail`} />
          <StatusBadge status="info" label={`${count(null)} Not decided`} />
          <StatusBadge status="unassigned" label={`${missing} Assessment missing`} />
        </div>
      </div>
      {published && <p role="status">Results are published and read-only.</p>}
      {rows.length > 0 ? (
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Application results">
          <table>
            <caption className="visually-hidden">Decisions by application</caption>
            <thead>
              <tr>
                <th scope="col">Application</th>
                <th scope="col">Assessment</th>
                <th scope="col">Decision</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.applicationId}>
                  <th scope="row">
                    {row.applicantName}
                    <br />
                    {row.applicationId} · {row.positionTitle}
                  </th>
                  <td>
                    {row.hasAssessment ? 'Received' : <StatusBadge status="unassigned" label="Assessment missing" />}
                  </td>
                  <td>
                    <StatusBadge status={row.decision ?? 'info'} label={row.decision ? undefined : 'Not decided'} />
                    {!published && (
                      <div className="btn-row">
                        <button
                          className="btn"
                          type="button"
                          data-decision="pass"
                          aria-pressed={row.decision === 'pass'}
                          disabled={Boolean(action)}
                          onClick={() => update('pass', row.applicationId)}
                        >
                          Pass
                        </button>
                        <button
                          className="btn"
                          type="button"
                          data-decision="fail"
                          aria-pressed={row.decision === 'fail'}
                          disabled={Boolean(action)}
                          onClick={() => update('fail', row.applicationId)}
                        >
                          Fail
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="No results to display">
          <p>
            {published
              ? 'There are no result rows to show.'
              : 'Confirm the interview schedule before recording results.'}
          </p>
        </EmptyState>
      )}
      {actionError && <ErrorState {...actionError} />}
      {action && <p role="status">{action}</p>}
      {!published && rows.length > 0 && (
        <div className="btn-row">
          <button
            className="btn btn-primary btn-success"
            type="button"
            onClick={() => update()}
            disabled={Boolean(action)}
          >
            Publish Results
          </button>
        </div>
      )}
    </>
  )
}

export function Notifications() {
  const { data, loading, error, reload } = useApi('/api/notifications')

  return (
    <section className="page form">
      <h1>Notifications</h1>
      {loading ? (
        <Loading label="Loading notifications" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} title="Notifications could not be loaded" />
      ) : data.notifications.length ? (
        data.notifications.map((notice) => (
          <article className="card" key={notice.id}>
            <h2>Application {notice.applicationId}</h2>
            <p>{notice.message}</p>
            <time dateTime={notice.createdAt}>
              {notificationTime.format(new Date(notice.createdAt))} (Vietnam time)
            </time>
          </article>
        ))
      ) : (
        <EmptyState icon="notifications" title="No notifications yet">
          <p>Your published results will appear here.</p>
        </EmptyState>
      )}
    </section>
  )
}
