import StatusBadge from '../components/StatusBadge.jsx'

const timestamp = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh',
  dateStyle: 'medium',
  timeStyle: 'short',
})

export function ApplicationTime({ value }) {
  return <time dateTime={value}>{timestamp.format(new Date(value))}</time>
}

export function ScreeningStatus({ status }) {
  return <StatusBadge status={status} label={status === 'rejected' ? 'Rejected at CV screening' : undefined} />
}

export function InterviewSummary({ interview }) {
  return interview ? (
    <div className="application-interview">
      <StatusBadge status="confirmed" />
      <span>
        <ApplicationTime value={interview.start} /> – <ApplicationTime value={interview.end} />
      </span>
      <span>{interview.room.name} · Vietnam time</span>
    </div>
  ) : (
    <span>No confirmed interview</span>
  )
}

export function ApplicationResult({ application }) {
  return application.result ? (
    <StatusBadge status={application.result} />
  ) : (
    <span>{application.status === 'rejected' ? 'Not applicable after CV rejection' : 'Not published'}</span>
  )
}
