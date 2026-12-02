import { Link } from 'react-router-dom'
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
  const campaign = data?.campaigns[0]

  return (
    <section className="page campaign-public">
      <h1>{campaign?.name || 'Recruitment campaign'}</h1>
      {loading ? (
        <Loading label="Loading the recruitment campaign" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} title="The campaign could not be loaded" />
      ) : !campaign ? (
        <EmptyState title="No published campaign">
          <p>Recruitment details will appear here when a campaign is published.</p>
        </EmptyState>
      ) : (
        <>
          <div className="campaign-overview">
            <div className="campaign-introduction">
              <p className="campaign-club">{campaign.club}</p>
              <p>
                <StatusBadge
                  status={campaign.acceptingApplications ? 'shortlisted' : 'neutral'}
                  label={campaign.acceptingApplications ? 'Applications open' : 'Not accepting applications'}
                />
              </p>
              <p className="campaign-copy">{campaign.description}</p>
              {!user && campaign.acceptingApplications && (
                <p>Choose a position below. Sign in with an Applicant account to continue your application.</p>
              )}
              {user && user.role !== 'applicant' && (
                <p>
                  Applications are submitted from an Applicant account.{' '}
                  <Link to={HOME[user.role]}>Go to your home page</Link>.
                </p>
              )}
            </div>
            <section className="card campaign-dates" aria-labelledby="campaign-timeline">
              <h2 id="campaign-timeline">Recruitment timeline</h2>
              <p>All dates and times use Vietnam time.</p>
              <dl>
                <div>
                  <dt>Applications open</dt>
                  <dd>
                    <time dateTime={campaign.opensAt}>{timestamp.format(new Date(campaign.opensAt))}</time>
                  </dd>
                </div>
                <div>
                  <dt>Applications close</dt>
                  <dd>
                    <time dateTime={campaign.closesAt}>{timestamp.format(new Date(campaign.closesAt))}</time>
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
          </div>
          <section className="campaign-instructions" aria-labelledby="application-instructions">
            <h2 id="application-instructions">How to apply</h2>
            <p className="campaign-copy">{campaign.instructions}</p>
          </section>
          <section aria-labelledby="campaign-positions">
            <div className="campaign-section-heading">
              <h2 id="campaign-positions">Open positions</h2>
              <p>
                {campaign.positions.length} {campaign.positions.length === 1 ? 'position' : 'positions'}
              </p>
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
                      <p className="campaign-department">{position.department}</p>
                      <h3 id={`position-${position.id}`}>{position.title}</h3>
                      <p>
                        Recruitment target: <strong>{position.quota}</strong>
                      </p>
                      <p className="campaign-copy">{position.description}</p>
                      <h4>Requirements</h4>
                      <p className="campaign-copy">{position.requirements}</p>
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
                          <p>Use an Applicant account to apply.</p>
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
