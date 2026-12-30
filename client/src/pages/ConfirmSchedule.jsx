import './ReviewPages.css'
import CampaignPicker from '../components/CampaignPicker.jsx'
import { useCampaign } from '../lib/useCampaign.js'
import { useState } from 'react'
import StatusBadge from '../components/StatusBadge.jsx'
import { EmptyState, ErrorState, Loading } from '../components/States.jsx'
import { api } from '../lib/api.js'
import { dateFormat, fromServer, t } from '../lib/i18n.js'
import { useAuth } from '../lib/auth.jsx'
import { useApi } from '../lib/useApi.js'

const timeInVietnam = dateFormat({
  timeZone: 'Asia/Ho_Chi_Minh',
  hour: '2-digit',
  minute: '2-digit',
})

export default function ConfirmSchedule() {
  const { data, loading, error, reload } = useApi('/api/campaigns')
  const [campaign, choose] = useCampaign(data?.campaigns)

  return (
    <section className="page confirm-page form">
      <h1>{t('Confirm interview schedule')}</h1>
      {loading ? (
        <Loading label={t('Loading campaigns')} />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} title={t('Campaigns could not be loaded')} />
      ) : campaign ? (
        <>
          <CampaignPicker campaigns={data.campaigns} campaign={campaign} onChoose={choose} />
          <ScheduleReview key={campaign.id} campaign={campaign} />
        </>
      ) : (
        <EmptyState title={t('No published campaign')}>
          <p>{t('Publish a campaign before reviewing its schedule.')}</p>
        </EmptyState>
      )}
    </section>
  )
}

function ScheduleReview({ campaign }) {
  const { token } = useAuth()
  const path = `/api/campaigns/${encodeURIComponent(campaign.id)}/schedule`
  const { data, loading, error, reload, setData } = useApi(path)
  const [saving, setSaving] = useState(false)
  const [confirmError, setConfirmError] = useState(null)

  async function confirm() {
    setSaving(true)
    setConfirmError(null)
    try {
      setData(await api(`${path}/confirm`, { method: 'POST', token }))
    } catch (err) {
      setConfirmError(err)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loading label={t('Loading the interview schedule')} />
  if (error) return <ErrorState error={error} onRetry={reload} title={t('The schedule could not be loaded')} />

  const { status, rows, params } = data.schedule
  if (status === 'none') {
    return (
      <EmptyState title={t('No schedule draft')}>
        <p>{t('Generate a draft in Interview Scheduling before confirming it.')}</p>
      </EmptyState>
    )
  }

  const confirmed = status === 'confirmed'
  const count = (type) => rows.filter((row) => row.status === type).length

  return (
    <>
      <div className="card">
        <h2>{campaign.name}</h2>
        <p>
          <StatusBadge status={status} />
        </p>
        {params?.date && (
          <p>
            {t('Interview date (Vietnam time)')}: <time dateTime={params.date}>{params.date}</time>
          </p>
        )}
        <div className="btn-row" role="group" aria-label={t('Schedule summary')}>
          {confirmed ? (
            <strong>{t('{count} confirmed interviews', { count: rows.length })}</strong>
          ) : (
            <>
              <StatusBadge status="proposed" label={`${count('proposed')} ${t('Proposed')}`} />
              <StatusBadge status="conflict" label={`${count('conflict')} ${t('Conflict')}`} />
              <StatusBadge status="unassigned" label={`${count('unassigned')} ${t('Unassigned')}`} />
            </>
          )}
        </div>
      </div>
      {confirmed && <p role="status">{t('The confirmed schedule is read-only.')}</p>}
      {rows.length > 0 ? (
        <div className="table-wrap" tabIndex={0} role="region" aria-label={t('Interview schedule')}>
          <table>
            <caption className="visually-hidden">{t('Interview schedule by application')}</caption>
            <thead>
              <tr>
                <th scope="col">{t('Application')}</th>
                <th scope="col">{t('Time')}</th>
                <th scope="col">{t('Interviewer and room')}</th>
                <th scope="col">{t('Status')}</th>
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
                    {row.start ? (
                      <>
                        <time dateTime={row.start}>{timeInVietnam.format(new Date(row.start))}</time>–
                        <time dateTime={row.end}>{timeInVietnam.format(new Date(row.end))}</time>
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>
                    {row.interviewerName || '—'}
                    {row.roomName && (
                      <>
                        <br />
                        {row.roomName}
                      </>
                    )}
                  </td>
                  <td>
                    <StatusBadge status={confirmed ? 'confirmed' : row.status} />
                    {row.reason && <div className="row-reason">{fromServer(row.reason)}</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title={t('No interview rows')}>
          <p>{t('There are no interviews to show.')}</p>
        </EmptyState>
      )}
      {confirmError && <ErrorState error={confirmError} title={t('The schedule could not be confirmed')} />}
      {status === 'draft' && rows.length > 0 && (
        <div className="btn-row">
          <button className="btn btn-primary btn-success" type="button" onClick={confirm} disabled={saving}>
            {saving ? t('Confirming…') : t('Approve & Confirm Schedule')}
          </button>
        </div>
      )}
    </>
  )
}
