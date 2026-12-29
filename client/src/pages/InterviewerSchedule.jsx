import CampaignName from '../components/CampaignName.jsx'
import { Link } from 'react-router-dom'
import { EmptyState, ErrorState, Loading } from '../components/States.jsx'
import { useInterviewResource } from './useInterviewResource.js'
import { interviewTime } from './interview-assessment.js'
import './InterviewerSchedule.css'

export default function InterviewerSchedule() {
  const { data, loading, error, reload } = useInterviewResource('/api/interviews')
  return (
    <section className="page interview-page">
      <div className="page-header">
        <h1>My interview schedule</h1>
      </div>
      <p>Only Confirmed interviews assigned to you appear here. All times are Vietnam time (UTC+7).</p>
      {loading ? (
        <Loading label="Loading your assigned interviews" />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} title="Your interview schedule could not be loaded" />
      ) : !data.interviews.length ? (
        <EmptyState icon="schedule" title="No assigned Confirmed interviews">
          <p>Your interviews will appear after the Executive confirms the schedule and assigns you.</p>
        </EmptyState>
      ) : (
        <>
          <p role="status">{data.interviews.length} assigned interviews</p>
          <ul className="interview-list">
            {data.interviews.map((interview) => (
              <li className="card" key={interview.id}>
                <h2>{interview.applicant.name}</h2>
                <p>
                  {interview.position.title} · Application {interview.applicationId}
                </p>
                <p>
                  <time dateTime={interview.start}>{interviewTime(interview.start)}</time> –{' '}
                  <time dateTime={interview.end}>{interviewTime(interview.end)}</time>
                </p>
                <p>
                  {interview.room.name} · Campaign <CampaignName id={interview.campaignId} />
                </p>
                <div className="btn-row">
                  <span className="badge badge-success">Confirmed</span>
                  <span className="badge badge-neutral">
                    {interview.assessmentSubmitted ? 'Assessment submitted' : 'Assessment not submitted'}
                  </span>
                </div>
                <Link className="btn" to={`/interviewer/interviews/${encodeURIComponent(interview.id)}`}>
                  View interview {interview.applicationId}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
