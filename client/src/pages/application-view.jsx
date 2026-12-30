import StatusBadge from '../components/StatusBadge.jsx'
import { dateFormat, t } from '../lib/i18n.js'

const timestamp = dateFormat({
  timeZone: 'Asia/Ho_Chi_Minh',
  dateStyle: 'medium',
  timeStyle: 'short',
})

export function ApplicationTime({ value }) {
  return <time dateTime={value}>{timestamp.format(new Date(value))}</time>
}

export function ScreeningStatus({ status }) {
  return <StatusBadge status={status} label={status === 'rejected' ? t('Rejected at CV screening') : undefined} />
}

export function InterviewSummary({ interview }) {
  return interview ? (
    <div className="application-interview">
      <StatusBadge status="confirmed" />
      <span>
        <ApplicationTime value={interview.start} /> – <ApplicationTime value={interview.end} />
      </span>
      <span>{t('{room} · Vietnam time', { room: interview.room.name })}</span>
    </div>
  ) : (
    <span>{t('No confirmed interview')}</span>
  )
}

export function ApplicationResult({ application }) {
  return application.result ? (
    <StatusBadge status={application.result} />
  ) : (
    <span>{application.status === 'rejected' ? t('Not applicable after CV rejection') : t('Not published')}</span>
  )
}
