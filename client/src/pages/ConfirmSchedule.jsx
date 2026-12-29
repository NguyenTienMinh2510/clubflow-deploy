import './ReviewPages.css'
import CampaignPicker from '../components/CampaignPicker.jsx'
import { useCampaign } from '../lib/useCampaign.js'
import { useState } from 'react'
import StatusBadge from '../components/StatusBadge.jsx'
import { EmptyState, ErrorState, Loading } from '../components/States.jsx'
import { api } from '../lib/api.js'
import { useAuth } from '../lib/auth.jsx'
import { useApi } from '../lib/useApi.js'

const timeInVietnam = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh',
  hour: '2-digit',
  minute: '2-digit',
})

export default function ConfirmSchedule() {
  const { data, loading, error, reload } = useApi('/api/campaigns')
  const [campaign, choose] = useCampaign(data?.campaigns)

  return (
    <section className="page confirm-page form">
      <h1>Confirm interview schedule</h1>
      {loading ? (
        <Loading label="Loading campaigns" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} title="Campaigns could not be loaded" />
      ) : campaign ? (
        <>
          <CampaignPicker campaigns={data.campaigns} campaign={campaign} onChoose={choose} />
          <ScheduleReview key={campaign.id} campaign={campaign} />
        </>
      ) : (
        <EmptyState title="No published campaign">
          <p>Publish a campaign before reviewing its schedule.</p>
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

  if (loading) return <Loading label="Loading the interview schedule" />
  if (error) return <ErrorState error={error} onRetry={reload} title="The schedule could not be loaded" />

  const { status, rows, params } = data.schedule
  if (status === 'none') {
    return (
      <EmptyState title="No schedule draft">
        <p>Generate a draft in Interview Scheduling before confirming it.</p>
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
            Interview date <time dateTime={params.date}>{params.date}</time> (Vietnam time)
          </p>
        )}
        <div className="btn-row" role="group" aria-label="Schedule summary">
          {confirmed ? (
            <strong>{rows.length} confirmed interviews</strong>
          ) : (
            <>
              <StatusBadge status="proposed" label={`${count('proposed')} Proposed`} />
              <StatusBadge status="conflict" label={`${count('conflict')} Conflict`} />
              <StatusBadge status="unassigned" label={`${count('unassigned')} Unassigned`} />
            </>
          )}
        </div>
      </div>
      {confirmed && <p role="status">The confirmed schedule is read-only.</p>}
      {rows.length > 0 ? (
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Interview schedule">
          <table>
            <caption className="visually-hidden">Interview schedule by application</caption>
            <thead>
              <tr>
                <th scope="col">Application</th>
                <th scope="col">Time</th>
                <th scope="col">Interviewer and room</th>
                <th scope="col">Status</th>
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
                    {row.reason && <div className="row-reason">{row.reason}</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="No interview rows">
          <p>There are no interviews to show.</p>
        </EmptyState>
      )}
      {confirmError && <ErrorState error={confirmError} title="The schedule could not be confirmed" />}
      {status === 'draft' && rows.length > 0 && (
        <div className="btn-row">
          <button className="btn btn-primary btn-success" type="button" onClick={confirm} disabled={saving}>
            {saving ? 'Confirming…' : 'Approve & Confirm Schedule'}
          </button>
        </div>
      )}
    </>
  )
}
