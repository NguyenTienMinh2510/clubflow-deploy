import { Link, useSearchParams } from 'react-router-dom'
import { CommunityArt } from '../components/Illustrations.jsx'
import { EmptyState, ErrorState, Loading } from '../components/States.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { HOME, useAuth } from '../lib/auth.jsx'
import { useApi } from '../lib/useApi.js'
import './PublicCampaign.css'

const timestamp = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh',
  dateStyle: 'medium',
  timeStyle: 'short',
})
const day = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh',
  dateStyle: 'long',
})

// The coordinator supplies the agreed C5 route. This component never invents
// an API endpoint or navigates directly to sign-in and loses the intended position.
export default function PublicCampaign({ applicationPath = '/applicant/apply' }) {
  const { data, loading, error, reload } = useApi('/api/campaigns')
  const { user } = useAuth()
  const [params] = useSearchParams()
  const campaigns = data?.campaigns ?? []
  const campaign =
    campaigns.find((c) => c.id === params.get('campaignId')) ??
    campaigns.find((c) => c.acceptingApplications) ??
    campaigns[0]

  return (
    <section className="container page campaign-public on-photo">
      {loading ? (
        <>
          <h1>Recruitment campaign</h1>
          <Loading label="Loading the recruitment campaign" />
        </>
      ) : error ? (
        <>
          <h1>Recruitment campaign</h1>
          <ErrorState error={error} onRetry={reload} title="The campaign could not be loaded" />
        </>
      ) : !campaign ? (
        <>
          <h1>Recruitment campaign</h1>
          <EmptyState title="No published campaign">
            <p>Recruitment details will appear here when a campaign is published.</p>
          </EmptyState>
        </>
      ) : (
        <>
          {campaigns.length > 1 && (
            <nav className="campaign-switch" aria-label="Campaigns">
              {campaigns.map((c) => (
                <Link
                  key={c.id}
                  to={`/campaign?${new URLSearchParams({ campaignId: c.id })}`}
                  aria-current={c.id === campaign.id ? 'page' : undefined}
                >
                  {c.name}
                </Link>
              ))}
            </nav>
          )}
          <div className="campaign-hero">
            <div className="campaign-hero-copy">
              <div className="campaign-hero-meta">
                <span className="campaign-club">{campaign.club}</span>
                <StatusBadge
                  status={campaign.acceptingApplications ? 'shortlisted' : 'neutral'}
                  label={campaign.acceptingApplications ? 'Applications open' : 'Not accepting applications'}
                />
              </div>
              <h1>{campaign.name}</h1>
              <p className="campaign-copy lead">{campaign.description}</p>
              {!user && campaign.acceptingApplications && (
                <p className="campaign-hint">
                  Choose a position below. Sign in with an Applicant account to submit your application.
                </p>
              )}
              {user && user.role !== 'applicant' && (
                <p className="campaign-hint">
                  Applications are submitted from an Applicant account.{' '}
                  <Link to={HOME[user.role]}>Go to your home page</Link>.
                </p>
              )}
              {campaign.positions.length > 0 && (
                <a className="btn btn-primary" href="#campaign-positions">
                  Explore positions <span aria-hidden="true">↓</span>
                </a>
              )}
            </div>
            <div className="campaign-hero-visual">
              <CommunityArt />
            </div>
          </div>

          <div className="campaign-info-grid">
            <section className="card campaign-dates" aria-labelledby="campaign-timeline">
              <h2 id="campaign-timeline">Recruitment timeline</h2>
              <p className="muted">All dates and times use Vietnam time (UTC+7).</p>
              <dl>
                <div>
                  <dt>Applications open</dt>
                  <dd>
                    <time dateTime={campaign.opensAt}>{timestamp.format(new Date(campaign.opensAt))}</time>
                  </dd>
                </div>
                <div>
                  <dt>{campaign.closedEarlyAt ? 'Applications closed early' : 'Applications close'}</dt>
                  <dd>
                    <time dateTime={campaign.closedEarlyAt ?? campaign.closesAt}>
                      {timestamp.format(new Date(campaign.closedEarlyAt ?? campaign.closesAt))}
                    </time>
                  </dd>
                </div>
                <div>
                  <dt>Interview date</dt>
                  <dd>
                    {campaign.interviewDate ? (
                      <time dateTime={campaign.interviewDate}>
                        {day.format(new Date(`${campaign.interviewDate}T00:00:00+07:00`))}
                      </time>
                    ) : (
                      'Not configured'
                    )}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="campaign-instructions" aria-labelledby="application-instructions">
              <h2 id="application-instructions">How to apply</h2>
              <p className="campaign-copy">{campaign.instructions}</p>
            </section>
          </div>

          <section className="campaign-positions-section" aria-labelledby="campaign-positions">
            <div className="campaign-section-heading">
              <div>
                <h2 tabIndex={-1} id="campaign-positions">
                  Open positions
                </h2>
                <p className="muted">Review requirements and apply to the role that fits you best.</p>
              </div>
              <span className="badge badge-info">
                {campaign.positions.length} {campaign.positions.length === 1 ? 'position' : 'positions'}
              </span>
            </div>
            {campaign.positions.length ? (
              <div className="campaign-position-grid">
                {campaign.positions.map((position) => {
                  const query = new URLSearchParams({ campaignId: campaign.id, positionId: position.id })
                  return (
                    <article
                      className="card campaign-position"
                      key={position.id}
                      aria-labelledby={`position-${position.id}`}
                    >
                      <div className="campaign-position-top">
                        <span className="campaign-department">{position.department}</span>
                        <span className="badge badge-neutral">Target: {position.quota}</span>
                      </div>
                      <h3 id={`position-${position.id}`}>{position.title}</h3>
                      <p className="campaign-copy">{position.description}</p>
                      <div className="campaign-requirements">
                        <h4>Requirements</h4>
                        <p className="campaign-copy">{position.requirements}</p>
                      </div>
                      <div className="campaign-position-action">
                        {!campaign.acceptingApplications ? (
                          <button className="btn" type="button" disabled>
                            Applications unavailable
                          </button>
                        ) : !user || user.role === 'applicant' ? (
                          <Link
                            className="btn btn-primary"
                            to={`${applicationPath}?${query}`}
                            aria-label={`Apply for ${position.title}`}
                          >
                            Apply
                          </Link>
                        ) : (
                          <p className="muted">Use an Applicant account to apply.</p>
                        )}
                      </div>
                    </article>
                  )
                })}
              </div>
            ) : (
              <EmptyState title="No positions to display">
                <p>There are no published positions in this campaign.</p>
              </EmptyState>
            )}
          </section>
        </>
      )}
    </section>
  )
}
