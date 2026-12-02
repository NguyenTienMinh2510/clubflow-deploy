import test from 'node:test'
import assert from 'node:assert/strict'
import { assessmentBody, assessmentErrors, interviewTime } from '../src/pages/interview-assessment.js'

const values = { comment: '  Useful\n discussion.  ', fit: '', communication: '', motivation: '', recommendation: '' }
test('comment-only assessment preserves internal whitespace and omits optional values', () => {
  assert.deepEqual(assessmentBody(values), { comment: 'Useful\n discussion.' })
  assert.deepEqual(assessmentErrors(values), {})
  assert.ok(assessmentErrors({ ...values, comment: ' \n ' }).comment)
  assert.deepEqual(assessmentErrors({ ...values, comment: 'a'.repeat(10000) }), {})
})
test('partial scores accept exact endpoints and reject fractions, range and recommendation errors', () => {
  for (const fit of ['0', '6', '1.5', 'NaN', '-1', ' ']) assert.ok(assessmentErrors({ ...values, fit })['scores.fit'])
  assert.deepEqual(assessmentErrors({ ...values, fit: '1', motivation: '5', recommendation: 'fail' }), {})
  assert.deepEqual(assessmentBody({ ...values, fit: '1', motivation: '5', recommendation: 'fail' }), {
    comment: 'Useful\n discussion.',
    scores: { fit: 1, motivation: 5 },
    recommendation: 'fail',
  })
  for (const recommendation of ['PASS', 'maybe'])
    assert.ok(assessmentErrors({ ...values, recommendation }).recommendation)
})
test('interview display uses Vietnam time independent of device time zone', () => {
  assert.equal(interviewTime('2026-11-07T03:00:00Z'), '7 Nov 2026, 10:00')
})
