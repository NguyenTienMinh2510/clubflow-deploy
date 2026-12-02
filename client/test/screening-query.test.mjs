import test from 'node:test'
import assert from 'node:assert/strict'
import {
  codePoints,
  normalizeSearch,
  readScreeningQuery,
  screeningPath,
  validateNote,
  validateReason,
} from '../src/pages/screening-query.mjs'

test('list, statistics and CSV share exact filters; only list carries pagination', () => {
  const query = readScreeningQuery(
    new URLSearchParams(
      'q=Nguyễn+An&positionId=p-content&status=submitted&sortBy=applicantName&sortOrder=desc&page=2&pageSize=25&applicationId=A01',
    ),
  )
  const paths = ['list', 'statistics', 'export.csv'].map(
    (kind) => new URL(screeningPath(kind, query, 'campaign & one'), 'http://test'),
  )
  for (const path of paths) {
    assert.equal(path.searchParams.get('campaignId'), 'campaign & one')
    assert.equal(path.searchParams.get('q'), 'Nguyễn An')
    assert.equal(path.searchParams.get('positionId'), 'p-content')
    assert.equal(path.searchParams.get('status'), 'submitted')
    assert.equal(path.searchParams.has('applicationId'), false)
  }
  assert.equal(paths[0].searchParams.get('page'), '2')
  assert.equal(paths[0].searchParams.get('pageSize'), '25')
  for (const path of paths.slice(1)) assert.equal(path.searchParams.has('page'), false)
  assert.equal(paths[1].searchParams.has('sortBy'), false)
  assert.equal(paths[2].searchParams.get('sortBy'), 'applicantName')
  assert.equal(paths[2].searchParams.get('sortOrder'), 'desc')
})

test('direct URL paging and sorting use supported values without losing opaque IDs', () => {
  const query = readScreeningQuery(
    new URLSearchParams('campaignId=opaque&applicationId=A%2F01&page=01&pageSize=101&sortBy=note&sortOrder=invalid'),
  )
  assert.equal(query.page, 1)
  assert.equal(query.pageSize, 10)
  assert.equal(query.sortBy, 'submittedAt')
  assert.equal(query.sortOrder, 'asc')
  assert.equal(query.applicationId, 'A/01')
  assert.equal(readScreeningQuery(new URLSearchParams('page=9007199254740992')).page, 1)
})

test('Unicode limits match the contract rather than UTF-16 code units', () => {
  assert.equal(codePoints('😀'), 1)
  assert.equal(validateNote('😀'.repeat(2000)), '')
  assert.ok(validateNote('😀'.repeat(2001)))
  assert.equal(validateReason(` ${'😀'.repeat(500)} `), '')
  assert.ok(validateReason('😀'.repeat(501)))
  assert.equal(normalizeSearch('  Nguyễn\n  An  '), 'Nguyễn An')
})
