import { t, dateFormat } from '../lib/i18n.js'
// Step 3: everything the campaign will publish on one page, what is still missing, and the Publish button.
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import CampaignSteps from '../components/CampaignSteps.jsx'
import { ErrorState, Loading } from '../components/States.jsx'
import { api } from '../lib/api.js'
import { useAuth } from '../lib/auth.jsx'
import { mergeRanges } from '../lib/timeRanges.js'
import { useApi } from '../lib/useApi.js'
import { errorsFor, formFrom, payload } from './campaign-form.js'
import './CampaignEditor.css'
import './CampaignSetupForms.css'

const zone = { timeZone: 'Asia/Ho_Chi_Minh' }
const moment = dateFormat({ ...zone, dateStyle: 'long', timeStyle: 'short' })
const day = dateFormat({ ...zone, dateStyle: 'long' })
const clock = dateFormat({ ...zone, hour: '2-digit', minute: '2-digit' })

export default function PublishCampaign() {
  const { campaignId } = useParams()
  const path = `/api/executive/campaigns/${encodeURIComponent(campaignId)}`
  const campaign = useApi(path)
  const setup = useApi(`${path}/interview-setup`)
  const interviewers = useApi(`${path}/interviewers`)
  const queries = [campaign, setup, interviewers]
  const failed = queries.filter((query) => query.error)
  return (
    <section className="page campaign-editor">
      <h1>{t('Review and publish')}</h1>
      <CampaignSteps campaignId={campaignId} step={3} />
      {queries.some((query) => query.loading) ? (
        <Loading label={t('Loading the campaign')} />
      ) : failed.length ? (
        <ErrorState error={failed[0].error} onRetry={() => failed.forEach((query) => query.reload())} />
      ) : (
        <Review
          campaign={campaign.data.campaign}
          setup={setup.data.setup}
          interviewers={interviewers.data.interviewers}
          path={path}
          setCampaign={(value) => campaign.setData({ campaign: value })}
        />
      )}
    </section>
  )
}

function Review({ campaign, setup, interviewers, path, setCampaign }) {
  const { token } = useAuth()
  const [sending, setSending] = useState(false)
  const [failure, setFailure] = useState(null)
  const query = `?campaignId=${encodeURIComponent(campaign.id)}`
  const form = formFrom(campaign)
  const missing = Object.entries({ ...errorsFor(form, 'publish'), ...failure?.fields })
  const uncovered = campaign.positions.filter(
    ({ id }) => !setup.assignments.some((a) => a.positionIds.includes(id) && a.availability.length),
  )

  async function publish() {
    setSending(true)
    setFailure(null)
    try {
      setCampaign((await api(`${path}/publish`, { method: 'POST', token, body: payload(form) })).campaign)
    } catch (error) {
      setFailure(error)
    } finally {
      setSending(false)
    }
  }

  if (campaign.status === 'published')
    return (
      <div className="card form">
        <h2 role="status">{t('Campaign published.')}</h2>
        <p>{t('{name} is on the public campaign page.', { name: campaign.name })}</p>
        <div className="btn-row">
          <Link className="btn" to={`/executive/campaign${query}`}>
            {t('Edit campaign')}
          </Link>
          <Link className="btn btn-primary" to={`/executive/applications${query}`}>
            {t('View applications')}
          </Link>
        </div>
      </div>
    )
  return (
    <>
      <section className="card form" aria-labelledby="review-details">
        <div className="campaign-bar">
          <h2 id="review-details">{campaign.name}</h2>
          <Link to={`/executive/campaign${query}`}>{t('Edit details')}</Link>
        </div>
        <p className="campaign-editor-copy">{campaign.description}</p>
        <p className="campaign-editor-copy">{campaign.instructions}</p>
        <dl className="setup-overview review-facts">
          <div>
            <dt>{t('Applications open')}</dt>
            <dd>{moment.format(new Date(campaign.opensAt))}</dd>
          </div>
          <div>
            <dt>{t('Applications close')}</dt>
            <dd>{moment.format(new Date(campaign.closesAt))}</dd>
          </div>
        </dl>
        <ul>
          {campaign.positions.map((position) => (
            <li key={position.id}>
              {t('{title}, target {quota}', {
                title: position.title || t('Untitled position'),
                quota: position.quota ?? t('not set'),
              })}
            </li>
          ))}
        </ul>
      </section>
      <section className="card form" aria-labelledby="review-interviews">
        <div className="campaign-bar">
          <h2 id="review-interviews">{t('Interviews')}</h2>
          <Link to={`/executive/interview-setup${query}`}>{t('Edit interviews')}</Link>
        </div>
        <dl className="setup-overview review-facts">
          <div>
            <dt>{t('Date')}</dt>
            <dd>{day.format(new Date(`${campaign.interviewDate}T00:00:00+07:00`))}</dd>
          </div>
          <div>
            <dt>{t('Times')}</dt>
            <dd>
              {mergeRanges(campaign.interviewWindows)
                .map((r) => `${clock.format(new Date(r.start))}–${clock.format(new Date(r.end))}`)
                .join(', ') || t('Not set')}
            </dd>
          </div>
          <div>
            <dt>{t('Each interview')}</dt>
            <dd>{t('{count} minutes', { count: setup.slotMinutes })}</dd>
          </div>
          <div>
            <dt>{t('Rooms')}</dt>
            <dd>{setup.roomIds.length}</dd>
          </div>
          <div>
            <dt>{t('Interviewers')}</dt>
            <dd>
              {setup.assignments
                .map((a) => interviewers.find(({ id }) => id === a.interviewerId)?.name ?? a.interviewerId)
                .join(', ') || t('None')}
            </dd>
          </div>
        </dl>
        {(uncovered.length > 0 || !setup.roomIds.length) && (
          <p>
            {!uncovered.length
              ? t('You can publish now, but interviews need a room.')
              : t(
                  setup.roomIds.length
                    ? 'You can publish now, but interviews need an available interviewer for {positions}.'
                    : 'You can publish now, but interviews need a room and an available interviewer for {positions}.',
                  { positions: uncovered.map(({ title }) => title).join(', ') },
                )}
          </p>
        )}
      </section>
      {missing.length > 0 && (
        <section className="card form" aria-labelledby="review-missing">
          <h2 id="review-missing">{t('Before you publish')}</h2>
          <ul>
            {missing.map(([key, text]) => (
              <li key={key}>
                <Link to={`/executive/${key.startsWith('interview') ? 'interview-setup' : 'campaign'}${query}`}>
                  {text}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {failure && (
        <p className="alert" role="alert">
          {failure.message}
        </p>
      )}
      <div className="btn-row">
        <Link className="btn" to={`/executive/interview-setup${query}`}>
          {t('Back')}
        </Link>
        <button
          className="btn btn-primary btn-success"
          type="button"
          onClick={publish}
          disabled={sending || (missing.length > 0 && !failure)}
        >
          {sending ? t('Publishing…') : t('Publish Campaign')}
        </button>
      </div>
    </>
  )
}
