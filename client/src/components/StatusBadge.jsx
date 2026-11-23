// A status always as words, colour only adds to it. Values are the API's (docs/api/).
//   <StatusBadge status="conflict" />  →  "Conflict" in red
import { motion } from 'motion/react'

const STATUS = {
  submitted: ['Pending Review', 'warning'],
  shortlisted: ['Shortlisted', 'success'],
  rejected: ['Rejected', 'danger'],
  draft: ['Draft', 'warning'],
  published: ['Published', 'success'],
  proposed: ['Proposed', 'info'],
  conflict: ['Conflict', 'danger'],
  unassigned: ['Unassigned', 'warning'],
  confirmed: ['Confirmed', 'success'],
  pass: ['Pass', 'success'],
  fail: ['Fail', 'danger'],
}

// `label` overrides the text, for example "Rejected at CV screening".
export default function StatusBadge({ status, label }) {
  const [text, tone] = STATUS[status] || [status, 'neutral']
  return (
    // key: a changed status replays the short fade, so the row shows what changed
    <motion.span
      key={status}
      className={`badge badge-${tone}`}
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
    >
      {label || text}
    </motion.span>
  )
}
