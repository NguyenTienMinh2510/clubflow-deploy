import { Link } from 'react-router-dom'
import { EmptyState, ErrorState, Loading } from '../components/States.jsx'
import { t } from '../lib/i18n.js'
import { useApi } from '../lib/useApi.js'
import { ApplicationResult, ApplicationTime, InterviewSummary, ScreeningStatus } from './application-view.jsx'
import './ApplicantApplications.css'

export default function MyApplications() {
  const { data, loading, error, reload } = useApi('/api/applications')
  return (
    <section className="page applicant-applications">
      <div className="page-header">
        <h1>{t('My applications')}</h1>
        <Link className="btn" to="/campaign">
          {t('View recruitment campaign')}
        </Link>
      </div>
      <p>
        {t(
          'Each position has its own application, screening decision, interview and final result. All times use Vietnam time.',
        )}
      </p>
      {loading ? (
        <Loading label={t('Loading your applications')} />
      ) : error ? (
        <ErrorState title={t('Your applications could not be loaded')} error={error} onRetry={reload} />
      ) : !data.applications.length ? (
        <EmptyState title={t('No applications yet')}>
          <p>{t('Choose a position from the published campaign to apply.')}</p>
        </EmptyState>
      ) : (
        <div className="table-wrap" role="region" aria-label={t('Your applications')} tabIndex={0}>
          <table className="application-table">
            <caption>
              {data.applications.length === 1
                ? t('{count} application', { count: data.applications.length })
                : t('{count} applications', { count: data.applications.length })}
            </caption>
            <thead>
              <tr>
                <th scope="col">{t('Application')}</th>
                <th scope="col">{t('CV screening')}</th>
                <th scope="col">{t('Interview')}</th>
                <th scope="col">{t('Final result')}</th>
                <th scope="col">{t('Details')}</th>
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
                      {t('Submitted')} <ApplicationTime value={application.submittedAt} />
                    </p>
                  </th>
                  <td>
                    <span className="cell-label" aria-hidden="true">
                      {t('CV screening')}
                    </span>

                    <ScreeningStatus status={application.status} />
                  </td>
                  <td>
                    <span className="cell-label" aria-hidden="true">
                      {t('Interview')}
                    </span>
                    <InterviewSummary interview={application.interview} />
                  </td>
                  <td>
                    <span className="cell-label" aria-hidden="true">
                      {t('Final result')}
                    </span>
                    <ApplicationResult application={application} />
                  </td>
                  <td>
                    <span className="cell-label" aria-hidden="true">
                      {t('Details')}
                    </span>
                    <Link className="btn" to={`/applicant/applications/${encodeURIComponent(application.id)}`}>
                      {t('View {id}', { id: application.id })}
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
