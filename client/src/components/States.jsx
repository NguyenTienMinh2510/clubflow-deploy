// Loading, error and empty states every data screen needs (CLAUDE.md → Giao diện).
//   if (loading) return <Loading label="Loading the schedule" />
//   if (error) return <ErrorState error={error} onRetry={reload} />
//   if (!rows.length) return <EmptyState title="No applications yet">…</EmptyState>
import { motion } from 'motion/react'
import { t } from '../lib/i18n.js'
import { EmptyTrayIllustration, WorkflowIcon } from './Illustrations.jsx'

const fade = { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.2, ease: 'easeOut' } }

// Skeleton lines in the shape of the content to come; `lines` sets how many.
export function Loading({ label = t('Loading'), lines = 4 }) {
  return (
    <motion.div className="state" role="status" aria-live="polite" {...fade}>
      <span className="visually-hidden">{label}…</span>
      <div className="skeleton" aria-hidden="true">
        {Array.from({ length: lines }, (_, i) => (
          <span key={i} className="skeleton-line" />
        ))}
      </div>
    </motion.div>
  )
}

export function ErrorState({ error, onRetry, title = t('This could not be loaded') }) {
  const reason =
    error?.status === 0 ? t('The server could not be reached. Check that the server is running.') : error?.message
  return (
    <div className="state state-error" role="alert">
      <h2>{title}</h2>
      {reason && <p>{reason}</p>}
      {onRetry && (
        <button className="btn" type="button" onClick={onRetry}>
          {t('Retry')}
        </button>
      )}
    </div>
  )
}

export function EmptyState({ title, children, icon }) {
  return (
    <div className="state state-empty">
      {icon ? <WorkflowIcon path={icon} /> : <EmptyTrayIllustration />}
      <h2>{title}</h2>
      {children}
    </div>
  )
}
