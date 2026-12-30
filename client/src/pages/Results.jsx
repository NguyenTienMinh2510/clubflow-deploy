import './ReviewPages.css'
import CampaignPicker from '../components/CampaignPicker.jsx'
import { useCampaign } from '../lib/useCampaign.js'
import { Fragment, useState } from 'react'
import StatusBadge from '../components/StatusBadge.jsx'
import { EmptyState, ErrorState, Loading } from '../components/States.jsx'
import { api } from '../lib/api.js'
import { dateFormat, fromServer, t } from '../lib/i18n.js'
import { useAuth } from '../lib/auth.jsx'
import { useApi } from '../lib/useApi.js'

const notificationTime = dateFormat({
  timeZone: 'Asia/Ho_Chi_Minh',
  dateStyle: 'medium',
  timeStyle: 'short',
})

export default function Results() {
  const { data, loading, error, reload } = useApi('/api/campaigns')
  const [campaign, choose] = useCampaign(data?.campaigns)

  return (
    <section className="page results-page form">
      <h1>{t('Recruitment results')}</h1>
      {loading ? (
        <Loading label={t('Loading campaigns')} />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} title={t('Campaigns could not be loaded')} />
      ) : campaign ? (
        <>
          <CampaignPicker campaigns={data.campaigns} campaign={campaign} onChoose={choose} />
          <CampaignResults key={campaign.id} campaign={campaign} />
        </>
      ) : (
        <EmptyState title={t('No published campaign')}>
          <p>{t('Publish a campaign before recording its results.')}</p>
        </EmptyState>
      )}
    </section>
  )
}

const CRITERIA = [
  ['fit', 'Role fit'],
  ['communication', 'Communication'],
  ['motivation', 'Motivation'],
]

function AssessmentDetails({ row }) {
  const { data, loading, error, reload } = useApi(`/api/interviews/${encodeURIComponent(row.interviewId)}/assessment`)
  if (loading) return <Loading label={t('Loading the assessment')} />
  if (error) return <ErrorState error={error} onRetry={reload} title={t('The assessment could not be loaded')} />
  const { assessment } = data
  if (!assessment) return <p>{t('No assessment has been submitted.')}</p>
  return (
    <section className="assessment-details" aria-label={t('Assessment of {id}', { id: row.applicationId })}>
      <dl>
        <div>
          <dt>{t('Recommendation')}</dt>
          <dd>{assessment.recommendation ? <StatusBadge status={assessment.recommendation} /> : t('Not given')}</dd>
        </div>
        {CRITERIA.map(([key, label]) => (
          <div key={key}>
            <dt>{t(label)}</dt>
            <dd>{assessment.scores[key] ? `${assessment.scores[key]} / 5` : t('Not scored')}</dd>
          </div>
        ))}
        <div>
          <dt>{t('Submitted')}</dt>
          <dd>
            <time dateTime={assessment.submittedAt}>{notificationTime.format(new Date(assessment.submittedAt))}</time>
          </dd>
        </div>
      </dl>
      <h3>{t('Interviewer comment')}</h3>
      <p className="assessment-comment">{assessment.comment}</p>
    </section>
  )
}

function CampaignResults({ campaign }) {
  const { token } = useAuth()
  const path = `/api/campaigns/${encodeURIComponent(campaign.id)}/results`
  const { data, loading, error, reload, setData } = useApi(path)
  const [action, setAction] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [reading, setReading] = useState(null) // the application whose assessment is open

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

  if (loading) return <Loading label={t('Loading recruitment results')} />
  if (error) return <ErrorState error={error} onRetry={reload} title={t('Results could not be loaded')} />

  const { status, rows } = data.results
  const published = status === 'published'
  const count = (type) => rows.filter((row) => row.decision === type).length
  const missing = rows.filter((row) => !row.hasAssessment).length

  return (
    <>
      <div className="card">
        <h2>{campaign.name}</h2>
        <p>
          <StatusBadge status={status} label={published ? t('Published') : t('Unpublished')} />
        </p>
        <div className="btn-row" role="group" aria-label={t('Results summary')}>
          <StatusBadge status="pass" label={`${count('pass')} ${t('Pass')}`} />
          <StatusBadge status="fail" label={`${count('fail')} ${t('Fail')}`} />
          <StatusBadge status="info" label={`${count(null)} ${t('Not decided')}`} />
          <StatusBadge status="unassigned" label={`${missing} ${t('Assessment missing')}`} />
        </div>
      </div>
      {published && <p role="status">{t('Results are published and read-only.')}</p>}
      {rows.length > 0 ? (
        <div className="table-wrap" tabIndex={0} role="region" aria-label={t('Application results')}>
          <table>
            <caption className="visually-hidden">{t('Decisions by application')}</caption>
            <thead>
              <tr>
                <th scope="col">{t('Application')}</th>
                <th scope="col">{t('Assessment')}</th>
                <th scope="col">{t('Decision')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <Fragment key={row.applicationId}>
                  <tr>
                    <th scope="row">
                      {row.applicantName}
                      <br />
                      {row.applicationId} · {row.positionTitle}
                    </th>
                    <td>
                      {row.hasAssessment ? (
                        <button
                          className="btn"
                          type="button"
                          aria-expanded={reading === row.applicationId}
                          aria-label={t(
                            reading === row.applicationId ? 'Hide assessment of {id}' : 'Read assessment of {id}',
                            {
                              id: row.applicationId,
                            },
                          )}
                          onClick={() => setReading(reading === row.applicationId ? null : row.applicationId)}
                        >
                          {reading === row.applicationId ? t('Hide assessment') : t('Read assessment')}
                        </button>
                      ) : (
                        <StatusBadge status="unassigned" label={t('Assessment missing')} />
                      )}
                    </td>
                    <td>
                      <StatusBadge
                        status={row.decision ?? 'info'}
                        label={row.decision ? undefined : t('Not decided')}
                      />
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
                            {t('Pass')}
                          </button>
                          <button
                            className="btn"
                            type="button"
                            data-decision="fail"
                            aria-pressed={row.decision === 'fail'}
                            disabled={Boolean(action)}
                            onClick={() => update('fail', row.applicationId)}
                          >
                            {t('Fail')}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                  {reading === row.applicationId && (
                    <tr>
                      <td colSpan={3}>
                        <AssessmentDetails row={row} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title={t('No results to display')}>
          <p>
            {published
              ? t('There are no result rows to show.')
              : t('Confirm the interview schedule before recording results.')}
          </p>
        </EmptyState>
      )}
      {actionError && <ErrorState error={actionError.error} title={t(actionError.title)} />}
      {action && <p role="status">{t(action)}</p>}
      {!published && rows.length > 0 && (
        <div className="btn-row">
          <button
            className="btn btn-primary btn-success"
            type="button"
            onClick={() => update()}
            disabled={Boolean(action)}
          >
            {t('Publish Results')}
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
      <h1>{t('Notifications')}</h1>
      {loading ? (
        <Loading label={t('Loading notifications')} />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} title={t('Notifications could not be loaded')} />
      ) : data.notifications.length ? (
        data.notifications.map((notice) => (
          <article className="card" key={notice.id}>
            <h2>{t('Application {id}', { id: notice.applicationId })}</h2>
            <p>{fromServer(notice.message)}</p>
            <time dateTime={notice.createdAt}>
              {notificationTime.format(new Date(notice.createdAt))} ({t('Vietnam time')})
            </time>
          </article>
        ))
      ) : (
        <EmptyState icon="notifications" title={t('No notifications yet')}>
          <p>{t('Your published results will appear here.')}</p>
        </EmptyState>
      )}
    </section>
  )
}
