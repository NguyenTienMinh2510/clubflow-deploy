// Prints a curl answer briefly: one line per schedule row, then the status.
const text = require('node:fs').readFileSync(0, 'utf8')
const cut = text.lastIndexOf('\n')
const body = text.slice(0, cut)
try {
  for (const r of JSON.parse(body).schedule.rows)
    console.log(r.applicationId, r.status, (r.start || '').slice(11, 16), r.reason || '')
} catch {
  console.log(body)
}
console.log('  -> HTTP ' + text.slice(cut + 1))
