// Prints a curl answer briefly: one line per schedule row, then the status.
const text = require('node:fs').readFileSync(0, 'utf8')
const cut = text.lastIndexOf('\n')
const body = text.slice(0, cut)
try {
  const { schedule } = JSON.parse(body)
  console.log('schedule status: ' + schedule.status)
  for (const r of schedule.rows)
    console.log([r.applicationId, r.positionId, r.status, (r.start || '').slice(11, 16), r.interviewerId, r.roomId, r.reason].filter(Boolean).join(' | '))
} catch {
  console.log(body.slice(0, 700))
}
console.log('  -> HTTP ' + text.slice(cut + 1))
