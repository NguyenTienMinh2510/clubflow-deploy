import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ErrorState, Loading } from '../components/States.jsx'
import { api } from '../lib/api.js'
import { useAuth } from '../lib/auth.jsx'
import { useApi } from '../lib/useApi.js'
import { ApplicationResult, ApplicationTime, InterviewSummary, ScreeningStatus } from './application-view.jsx'
import './ApplicantApplications.css'

export default function ApplicationDetail() {
  const { applicationId } = useParams()
  return <Detail key={applicationId} id={applicationId} />
}

function Detail({ id }) {
  const path = `/api/applications/${encodeURIComponent(id)}`
  const { data, loading, error, reload } = useApi(path)
  const application = data?.application
  return (
    <section className="page applicant-applications">
      <div className="page-header">
        <h1>Application details</h1>
        <Link className="btn" to="/applicant/applications">
          My applications
        </Link>
      </div>
      {loading ? (
        <Loading label="Loading your application" />
      ) : error ? (
        <ErrorState title="This application could not be loaded" error={error} onRetry={reload} />
      ) : (
        <>
          <section className="card form">
            <h2>
              {application.id} · {application.position.title}
            </h2>
            <p>{application.campaign.name}</p>
            <p>
              Submitted <ApplicationTime value={application.submittedAt} /> (Vietnam time)
            </p>
            <ScreeningStatus status={application.status} />
            {application.status === 'rejected' && application.rejectionReason && (
              <p>Reason: {application.rejectionReason}</p>
            )}
          </section>
          <div className="application-detail-grid">
            <section className="card form">
              <h2>Interview</h2>
              <InterviewSummary interview={application.interview} />
            </section>
            <section className="card form">
              <h2>Recruitment result</h2>
              <ApplicationResult application={application} />
            </section>
          </div>
          <section className="card form">
            <h2>Applicant information</h2>
            <dl className="application-profile">
              {[
                ['Full name', application.applicant.name],
                ['Student ID', application.applicant.studentId],
                ['Faculty', application.applicant.faculty],
                ['Email', application.email],
                ['Phone', application.phone],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="card form">
            <h2>Motivation statement</h2>
            <p className="application-statement">{application.statement}</p>
          </section>
          <section className="card form">
            <h2>CV</h2>
            {application.cv ? (
              <>
                <p>
                  {application.cv.fileName} · {application.cv.sizeBytes.toLocaleString('en-GB')} bytes
                </p>
                <DownloadCv key={application.id} path={`${path}/cv`} fileName={application.cv.fileName} />
              </>
            ) : (
              <p>No CV is available for this application.</p>
            )}
          </section>
        </>
      )}
    </section>
  )
}

function DownloadCv({ path, fileName }) {
  const { token } = useAuth()
  const [loading, setLoading] = useState(false),
    [error, setError] = useState(null),
    [downloaded, setDownloaded] = useState(false)
  const pending = useRef(false),
    request = useRef(null),
    url = useRef(null)
  useEffect(
    () => () => {
      request.current?.abort()
      if (url.current) URL.revokeObjectURL(url.current)
    },
    [],
  )
  async function download() {
    if (pending.current) return
    pending.current = true
    setLoading(true)
    setError(null)
    setDownloaded(false)
    request.current = new AbortController()
    try {
      const blob = await api(path, { token, signal: request.current.signal })
      if (url.current) URL.revokeObjectURL(url.current)
      url.current = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url.current
      link.download = fileName
      link.click()
      setDownloaded(true)
    } catch (failure) {
      if (failure.name !== 'AbortError') setError(failure)
    } finally {
      pending.current = false
      setLoading(false)
    }
  }
  return (
    <>
      <button className="btn" type="button" onClick={download} disabled={loading}>
        {loading ? 'Loading CV…' : 'Download CV'}
      </button>
      {downloaded && <p role="status">CV downloaded.</p>}
      {error && <ErrorState title="The CV could not be downloaded" error={error} onRetry={download} />}
    </>
  )
}
