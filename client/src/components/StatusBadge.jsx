// A status always as words, colour only adds to it. Values are the API's (docs/api/).
//   <StatusBadge status="conflict" />  →  "Conflict" in red
import { motion } from 'motion/react'
import { useState } from 'react'
import { t } from '../lib/i18n.js'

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

// `label` overrides the text (already translated), for example "Rejected at CV screening".
export default function StatusBadge({ status, label }) {
  const [text, tone] = STATUS[status] || [status, 'neutral']
  // Set during render, so the first status on load does not count as a change
  const [seen, setSeen] = useState({ status, changed: false })
  if (seen.status !== status) setSeen({ status, changed: true })
  return (
    // key: a changed status replays the short fade, so the row shows what changed
    <motion.span
      key={status}
      className={`badge badge-${tone}`}
      data-changed={seen.changed || undefined}
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
    >
      {label || t(text)}
    </motion.span>
  )
}
