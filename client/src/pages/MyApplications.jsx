import { Link } from 'react-router-dom'
import { EmptyState, ErrorState, Loading } from '../components/States.jsx'
import { useApi } from '../lib/useApi.js'
import { ApplicationResult, ApplicationTime, InterviewSummary, ScreeningStatus } from './application-view.jsx'
import './ApplicantApplications.css'

export default function MyApplications() {
  const { data, loading, error, reload } = useApi('/api/applications')
  return (
    <section className="page applicant-applications">
      <div className="page-header">
        <h1>My applications</h1>
        <Link className="btn" to="/campaign">
          View recruitment campaign
        </Link>
      </div>
      <p>
        Each position has its own application, screening decision, interview and final result. All times use Vietnam
        time.
      </p>
      {loading ? (
        <Loading label="Loading your applications" />
      ) : error ? (
        <ErrorState title="Your applications could not be loaded" error={error} onRetry={reload} />
      ) : !data.applications.length ? (
        <EmptyState title="No applications yet">
          <p>Choose a position from the published campaign to apply.</p>
        </EmptyState>
      ) : (
        <div className="table-wrap" role="region" aria-label="Your applications" tabIndex={0}>
          <table className="application-table">
            <caption>
              {data.applications.length} {data.applications.length === 1 ? 'application' : 'applications'}
            </caption>
            <thead>
              <tr>
                <th scope="col">Application</th>
                <th scope="col">CV screening</th>
                <th scope="col">Interview</th>
                <th scope="col">Final result</th>
                <th scope="col">Details</th>
              </tr>
            </thead>
            <tbody>
              {data.applications.map((application) => (
                <tr key={application.id}>
                  <th scope="row">
                    <strong>
                      {application.id} · {application.position.title}
                    </strong>
                    <p>{application.campaign.name}</p>
                    <p>
                      Submitted <ApplicationTime value={application.submittedAt} />
                    </p>
                  </th>
                  <td>
                    <span className="cell-label" aria-hidden="true">
                      CV screening
                    </span>

                    <ScreeningStatus status={application.status} />
                  </td>
                  <td>
                    <span className="cell-label" aria-hidden="true">
                      Interview
                    </span>
                    <InterviewSummary interview={application.interview} />
                  </td>
                  <td>
                    <span className="cell-label" aria-hidden="true">
                      Final result
                    </span>
                    <ApplicationResult application={application} />
                  </td>
                  <td>
                    <span className="cell-label" aria-hidden="true">
                      Details
                    </span>
                    <Link className="btn" to={`/applicant/applications/${encodeURIComponent(application.id)}`}>
                      View {application.id}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
