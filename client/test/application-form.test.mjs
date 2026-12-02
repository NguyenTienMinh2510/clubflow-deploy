import test from 'node:test'
import assert from 'node:assert/strict'
import { File } from 'node:buffer'
import { MAX_CV_BYTES, pdfContentError, validateApplication, wordCount } from '../src/pages/application-form.mjs'

const windows = ['first', 'second', 'third', 'fourth'].map((id) => ({ id }))
const valid = () => ({
  email: 'student@example.test',
  phone: '+84 9',
  statement: 'A short motivation.',
  windowIds: ['first', 'second', 'third'],
  cv: new File(['%PDF-1.4'], 'CV.PDF', { type: 'application/pdf' }),
})

test('permits exact PDF/word boundaries and contact formats allowed by contract', async () => {
  const values = valid()
  values.cv = new File(['%PDF-', new Uint8Array(MAX_CV_BYTES - 5)], 'cv.pdf', { type: 'application/pdf' })
  values.statement = Array(300).fill('word').join('\n\t')
  assert.deepEqual(validateApplication(values, windows), {})
  assert.equal(wordCount(values.statement), 300)
  assert.equal(await pdfContentError(values.cv), '')
  values.cv = new File([new Uint8Array(MAX_CV_BYTES + 1)], 'cv.pdf', { type: 'application/pdf' })
  values.statement += ' extra'
  assert.deepEqual(Object.keys(validateApplication(values, windows)).sort(), ['cv', 'statement'])
})

test('requires three distinct actual offered IDs, not three duplicate choices', () => {
  for (const ids of [[], ['first', 'second'], ['first', 'first', 'third'], ['first', 'second', 'unknown']]) {
    assert.ok(validateApplication({ ...valid(), windowIds: ids }, windows).windowIds)
  }
  assert.equal(validateApplication({ ...valid(), windowIds: windows.map((w) => w.id) }, windows).windowIds, undefined)
})

test('rejects missing/empty/disguised PDFs and blank or invalid required fields', async () => {
  for (const cv of [
    null,
    new File([], 'cv.pdf', { type: 'application/pdf' }),
    new File(['%PDF-'], 'cv.txt', { type: 'application/pdf' }),
    new File(['%PDF-'], 'cv.pdf', { type: 'text/plain' }),
  ]) {
    assert.ok(validateApplication({ ...valid(), cv }, windows).cv)
  }
  assert.ok(await pdfContentError(new File(['not a PDF'], 'cv.pdf', { type: 'application/pdf' })))
  const fields = validateApplication({ ...valid(), email: 'invalid@host', phone: '  ', statement: '\n\t ' }, windows)
  assert.deepEqual(Object.keys(fields).sort(), ['email', 'phone', 'statement'])
  assert.equal(wordCount('  a,b\nsecond\tthird  '), 3)
})
