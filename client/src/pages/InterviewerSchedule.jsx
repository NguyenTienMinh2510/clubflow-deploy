import CampaignName from '../components/CampaignName.jsx'
import { Link } from 'react-router-dom'
import { EmptyState, ErrorState, Loading } from '../components/States.jsx'
import { t } from '../lib/i18n.js'
import { useInterviewResource } from './useInterviewResource.js'
import { interviewTime } from './interview-assessment.js'
import './InterviewerSchedule.css'

export default function InterviewerSchedule() {
  const { data, loading, error, reload } = useInterviewResource('/api/interviews')
  return (
    <section className="page interview-page">
      <div className="page-header">
        <h1>{t('My interview schedule')}</h1>
      </div>
      <p>{t('Only Confirmed interviews assigned to you appear here. All times are Vietnam time (UTC+7).')}</p>
      {loading ? (
        <Loading label={t('Loading your assigned interviews')} />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} title={t('Your interview schedule could not be loaded')} />
      ) : !data.interviews.length ? (
        <EmptyState icon="schedule" title={t('No assigned Confirmed interviews')}>
          <p>{t('Your interviews will appear after the Executive confirms the schedule and assigns you.')}</p>
        </EmptyState>
      ) : (
        <>
          <p role="status">{t('{count} assigned interviews', { count: data.interviews.length })}</p>
          <ul className="interview-list">
            {data.interviews.map((interview) => (
              <li className="card" key={interview.id}>
                <h2>{interview.applicant.name}</h2>
                <p>
                  {t('{position} · Application {id}', {
                    position: interview.position.title,
                    id: interview.applicationId,
                  })}
                </p>
                <p>
                  <time dateTime={interview.start}>{interviewTime(interview.start)}</time> –{' '}
                  <time dateTime={interview.end}>{interviewTime(interview.end)}</time>
                </p>
                <p>
                  {interview.room.name} · {t('Campaign')} <CampaignName id={interview.campaignId} />
                </p>
                <div className="btn-row">
                  <span className="badge badge-success">{t('Confirmed')}</span>
                  <span className="badge badge-neutral">
                    {interview.assessmentSubmitted ? t('Assessment submitted') : t('Assessment not submitted')}
                  </span>
                </div>
                <Link className="btn" to={`/interviewer/interviews/${encodeURIComponent(interview.id)}`}>
                  {t('View interview {id}', { id: interview.applicationId })}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
