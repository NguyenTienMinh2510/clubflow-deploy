import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { createApplicationRoutes } from '../applications-assessments.mjs';
import { startS3, request, applicationForm } from './s3-harness.mjs';

class ApiError extends Error {
  constructor(status, code, message, fields) { super(message); Object.assign(this, { status, code, fields }); }
}
function fixture(options = {}) {
  const db = Object.fromEntries(['campaigns', 'applications', 'users', 'interviewers'].map((name) =>
    [name, JSON.parse(fs.readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'))]));
  const schedule = { status: 'none', confirmedAt: null, rows: [] };
  const results = { status: 'unpublished', decisions: {} };
  let time = '2026-10-20T10:00:00+07:00';
  const routes = createApplicationRoutes({ db, ApiError, now: () => time,
    getSchedule: () => schedule, getResults: () => results,
    requireRole(req, ...roles) {
      const user = db.users.find((u) => u.id === req.user);
      if (!user) throw new ApiError(401, 'UNAUTHENTICATED', 'Sign in first.');
      if (!roles.includes(user.role)) throw new ApiError(403, 'FORBIDDEN', 'Your role may not do this.');
      return user;
    }, ...options });
  function call(method, pattern, { user = 'u-exec', id = 'A01', query = '', body, req } = {}) {
    const route = routes.find((r) => r[0] === method && r[1] === pattern);
    req ??= Object.assign(Readable.from(body === undefined ? [] : [JSON.stringify(body)]),
      { headers: { 'content-type': 'application/json' }, user });
    return route[2]({ req, params: { id }, query: new URLSearchParams(query) });
  }
  function confirm() {
    schedule.status = 'confirmed';
    schedule.confirmedAt = '2026-10-31T10:00:00+07:00';
    schedule.rows = [
      { interviewId: 'I-A01', applicationId: 'A01', interviewerId: 'u-int-content',
        start: '2026-11-07T09:20:00+07:00', end: '2026-11-07T09:40:00+07:00', roomId: 'r-b', roomName: 'Room B' },
      { interviewId: 'I-A02', applicationId: 'A02', interviewerId: 'u-int-comms',
        start: '2026-11-07T09:40:00+07:00', end: '2026-11-07T10:00:00+07:00', roomId: 'r-a', roomName: 'Room A' },
    ];
    time = '2026-11-07T12:00:00+07:00';
  }
  return { db, schedule, results, call, confirm, setTime(value) { time = value; } };
}

test('read privacy, per-application lifecycle joins and A01/A02 isolation', async () => {
  const f = fixture();
  await f.call('PATCH', '/api/applications/:id/note', { body: { note: 'Private executive note' } });
  let response = await f.call('GET', '/api/applications/:id', { user: 'u-studenta' });
  assert.equal(response.body.application.note, undefined);
  assert.equal(response.body.application.interview, null);
  assert.equal(response.body.application.result, null);
  f.confirm();
  f.results.decisions = { A01: 'pass', A02: 'fail' };
  response = await f.call('GET', '/api/applications', { user: 'u-studenta' });
  assert.deepEqual(response.body.applications.map((a) => a.result), [null, null]);
  f.results.status = 'published';
  response = await f.call('GET', '/api/applications', { user: 'u-studenta' });
  assert.deepEqual(response.body.applications.map((a) => [a.id, a.interview.start, a.result]),
    [['A01', f.schedule.rows[0].start, 'pass'], ['A02', f.schedule.rows[1].start, 'fail']]);
  assert.ok(!JSON.stringify(response.body).includes('Private executive note'));
  assert.equal(response.headers['Cache-Control'], 'private, no-store');
});

test('CV requires actual qualified Confirmed assignment on every request', async () => {
  const f = fixture();
  const cv = () => f.call('GET', '/api/applications/:id/cv', { user: 'u-int-content' });
  assert.equal((await cv()).status, 403);
  f.confirm();
  const pdf = await cv();
  assert.equal(pdf.status, 200);
  assert.equal(pdf.body.length, f.db.applications[0].cv.sizeBytes);
  assert.equal(pdf.body.subarray(0, 5).toString(), '%PDF-');
  assert.equal(pdf.headers['Content-Disposition'], 'inline; filename="cv.pdf"');
  assert.equal((await f.call('GET', '/api/applications/:id/cv', { user: 'u-int-content', id: 'A02' })).status, 403);
  f.schedule.rows[0].interviewerId = 'u-int-comms';
  assert.equal((await cv()).status, 403);
  f.schedule.rows[0].interviewerId = 'u-int-content';
  f.db.interviewers[0].positionIds = [];
  assert.equal((await cv()).status, 403);
  f.schedule.status = 'draft';
  assert.equal((await cv()).status, 403);
});

test('managed campaign scope denies existing foreign resources and filters', async () => {
  const f = fixture({ canManageCampaign: () => false });
  for (const [method, route, args] of [
    ['GET', '/api/applications', { query: 'campaignId=sab-2026' }],
    ['GET', '/api/applications/:id', {}],
    ['GET', '/api/applications/:id/cv', {}],
    ['PATCH', '/api/applications/:id/note', { body: { note: 'No' } }],
  ]) {
    const response = await f.call(method, route, args);
    assert.equal(response.status, 403);
    assert.equal(response.headers['Cache-Control'], 'private, no-store');
    assert.deepEqual(response.body.error, { code: 'FORBIDDEN', message: 'You may not access this resource.' });
  }
});

test('Unicode search, stable descending ties, honest totals and strict query validation', async () => {
  const f = fixture();
  let response = await f.call('GET', '/api/applications', { query: 'campaignId=sab-2026&q=NGUYEN%20HOAI%20AN' });
  assert.deepEqual(response.body.applications.map((a) => a.id), ['A01', 'A02']);
  response = await f.call('GET', '/api/applications', { query: 'campaignId=sab-2026&q=nguyen&sortBy=applicantName&sortOrder=desc&pageSize=1&page=2' });
  assert.equal(response.body.applications[0].id, 'A02');
  assert.equal(response.body.pagination.totalItems, 2);
  response = await f.call('GET', '/api/applications', { query: 'campaignId=sab-2026&page=9007199254740991' });
  assert.deepEqual(response.body.applications, []);
  assert.equal(response.body.pagination.totalItems, 12);
  for (const query of ['campaignId=sab-2026&page=01', 'campaignId=sab-2026&page=1e2',
    'campaignId=sab-2026&pageSize=101', 'campaignId=sab-2026&role=applicant',
    'campaignId=sab-2026&status=', 'campaignId=sab-2026&q=x&q=y']) {
    assert.equal((await f.call('GET', '/api/applications', { query })).status, 400);
  }
});

test('empty mode derives pagination/statistics/CSV from the empty relation', async () => {
  const f = fixture({ mode: 'empty' });
  const args = { query: 'campaignId=sab-2026' };
  assert.deepEqual((await f.call('GET', '/api/applications', args)).body,
    { applications: [], pagination: { page: 1, pageSize: 10, totalItems: 0, totalPages: 0 } });
  assert.deepEqual((await f.call('GET', '/api/applications/statistics', args)).body,
    { totalApplications: 0, totalApplicants: 0, byStatus: { submitted: 0, shortlisted: 0, rejected: 0 } });
  const csv = await f.call('GET', '/api/applications/export.csv', args);
  assert.ok(csv.body.startsWith('\uFEFF"id","applicantName"'));
  assert.equal(csv.body.split('\r\n').length, 2);
});

test('CSV has BOM/CRLF, escapes formula/quotes/newlines and never exports private fields', async () => {
  const f = fixture();
  const app = f.db.applications[0];
  app.email = '  =HYPERLINK("bad"),\nvalue';
  app.note = 'NEVER EXPORT THIS';
  const response = await f.call('GET', '/api/applications/export.csv', { query: 'campaignId=sab-2026&q=A01' });
  assert.ok(response.body.startsWith('\uFEFF'));
  assert.ok(response.body.includes('"\'  =HYPERLINK(""bad""),\nvalue"'));
  assert.ok(response.body.endsWith('\r\n'));
  assert.ok(!response.body.includes(app.note));
  assert.equal(app.email, '  =HYPERLINK("bad"),\nvalue');
  assert.equal((await f.call('GET', '/api/applications/export.csv', { query: 'campaignId=sab-2026&page=1' })).status, 400);
});

test('note/screening recheck Confirmed lock after delayed body read', async () => {
  for (const [route, body, id] of [['/api/applications/:id/note', { note: 'Too late' }, 'A01'],
    ['/api/applications/:id/screening', { status: 'shortlisted' }, 'A12']]) {
    const f = fixture();
    let release;
    const waiting = new Promise((resolve) => { release = resolve; });
    let reading;
    const started = new Promise((resolve) => { reading = resolve; });
    const req = { user: 'u-exec', headers: { 'content-type': 'application/json' }, async *[Symbol.asyncIterator]() {
      reading(); await waiting; yield Buffer.from(JSON.stringify(body));
    } };
    const before = structuredClone(f.db.applications);
    const pending = f.call('PATCH', route, { req, id });
    await started;
    f.confirm();
    release();
    assert.equal((await pending).status, 409);
    assert.deepEqual(f.db.applications, before);
  }
});

test('screening retries retain public reason, remain separate from note and lock at Confirmed', async () => {
  const f = fixture();
  const mutate = (body) => f.call('PATCH', '/api/applications/:id/screening', { id: 'A12', body });
  assert.equal((await mutate({ status: 'rejected', rejectionReason: '  Public reason  ' })).status, 200);
  assert.equal((await mutate({ status: 'rejected' })).body.application.rejectionReason, 'Public reason');
  assert.equal((await mutate({ status: 'rejected', rejectionReason: 'Different' })).status, 409);
  assert.equal((await mutate({ status: 'shortlisted' })).status, 409);
  assert.equal(f.db.applications.find((a) => a.id === 'A01').status, 'shortlisted');
  f.confirm();
  assert.equal((await mutate({ status: 'rejected' })).status, 409);
});

test('note and public reason limits count Unicode code points', async () => {
  const f = fixture();
  assert.equal((await f.call('PATCH', '/api/applications/:id/note', { body: { note: '😀'.repeat(2000) } })).status, 200);
  assert.equal((await f.call('PATCH', '/api/applications/:id/note', { body: { note: '😀'.repeat(2001) } })).status, 400);
  assert.equal((await f.call('PATCH', '/api/applications/:id/screening',
    { id: 'A12', body: { status: 'rejected', rejectionReason: '😀'.repeat(501) } })).status, 400);
  assert.equal((await f.call('PATCH', '/api/applications/:id/screening',
    { id: 'A12', body: { status: 'rejected', rejectionReason: '😀'.repeat(500) } })).status, 200);
});

test('assessment exact-end gate, concurrent uniqueness, late submission and decision independence', async () => {
  const f = fixture(); f.confirm();
  const args = { user: 'u-int-content', id: 'I-A01', body: { comment: '  Clear examples  ' } };
  f.setTime('2026-11-07T09:39:59+07:00');
  assert.equal((await f.call('POST', '/api/interviews/:id/assessment', args)).status, 409);
  assert.equal(f.db.assessments.length, 0);
  f.setTime('2026-11-07T02:40:00Z');
  f.results.status = 'published'; f.results.decisions = { A01: 'fail' };
  const before = structuredClone({ applications: f.db.applications, results: f.results, schedule: f.schedule });
  const responses = await Promise.all(Array.from({ length: 5 }, () => f.call('POST', '/api/interviews/:id/assessment', args)));
  assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409, 409, 409, 409]);
  assert.equal(f.db.assessments.length, 1);
  assert.equal(f.db.assessments[0].comment, 'Clear examples');
  assert.deepEqual(f.db.assessments[0].scores, { fit: null, communication: null, motivation: null });
  assert.deepEqual({ applications: f.db.applications, results: f.results, schedule: f.schedule }, before);
  const detail = await f.call('GET', '/api/interviews/:id', { user: 'u-int-content', id: 'I-A01' });
  assert.equal(detail.body.interview.assessmentSubmitted, true);
  assert.equal((await f.call('GET', '/api/interviews/:id/assessment', { id: 'I-A01' })).status, 200);
  assert.equal((await f.call('GET', '/api/interviews/:id/assessment', { user: 'u-studenta', id: 'I-A01' })).status, 403);
});

test('assessment field errors, partial metrics and assignment denial leave state intact', async () => {
  const f = fixture(); f.confirm();
  const args = { user: 'u-int-content', id: 'I-A01' };
  for (const body of [{ comment: '' }, { comment: 'ok', scores: null }, { comment: 'ok', scores: { fit: 0 } },
    { comment: 'ok', scores: { other: 3 } }, { comment: 'ok', scores: { motivation: 2.5 } },
    { comment: 'ok', recommendation: null }, { comment: 'ok', interviewerId: 'u-int-content' }]) {
    assert.equal((await f.call('POST', '/api/interviews/:id/assessment', { ...args, body })).status, 400);
    assert.equal(f.db.assessments.length, 0);
  }
  assert.equal((await f.call('POST', '/api/interviews/:id/assessment', { ...args, id: 'I-A02', body: { comment: 'No' } })).status, 403);
  const response = await f.call('POST', '/api/interviews/:id/assessment', { ...args, body: { comment: 'ok', scores: { communication: 5 }, recommendation: 'pass' } });
  assert.equal(response.status, 201);
  assert.deepEqual(response.body.assessment.scores, { fit: null, communication: 5, motivation: null });
});

test('assessment rechecks canonical assignment after delayed request body', async () => {
  const f = fixture(); f.confirm();
  let release;
  const waiting = new Promise((resolve) => { release = resolve; });
  let reading;
  const started = new Promise((resolve) => { reading = resolve; });
  const req = { user: 'u-int-content', headers: { 'content-type': 'application/json' }, async *[Symbol.asyncIterator]() {
    reading(); await waiting; yield Buffer.from('{"comment":"No longer assigned"}');
  } };
  const pending = f.call('POST', '/api/interviews/:id/assessment', { req, id: 'I-A01' });
  await started;
  f.schedule.rows[0].interviewerId = 'u-int-comms';
  release();
  assert.equal((await pending).status, 403);
  assert.equal(f.db.assessments.length, 0);
});

test('missing/invalid canonical time or data fails closed with no-store and no mutation', async () => {
  const f = fixture(); f.confirm();
  for (const time of [undefined, 'invalid', '2026-02-30T12:00:00+07:00']) {
    f.setTime(time);
    const response = await f.call('POST', '/api/interviews/:id/assessment',
      { user: 'u-int-content', id: 'I-A01', body: { comment: 'No' } });
    assert.equal(response.status, 500);
    assert.equal(response.headers['Cache-Control'], 'private, no-store');
    assert.equal(f.db.assessments.length, 0);
  }
  const unavailable = fixture({ getSchedule: () => undefined });
  assert.equal((await unavailable.call('GET', '/api/applications', { user: 'u-studenta' })).status, 500);
  const resultsMissing = fixture({ getResults: () => undefined });
  assert.equal((await resultsMissing.call('GET', '/api/applications', { user: 'u-studenta' })).status, 500);
});

test('interview filters validate actual dates/repeats and use Vietnam day for UTC timestamps', async () => {
  const f = fixture(); f.confirm();
  f.schedule.rows[0].start = '2026-11-06T23:20:00Z';
  for (const query of ['date=2026-02-30', 'date=', 'date=2026-11-07&date=2026-11-07']) {
    const response = await f.call('GET', '/api/interviews', { user: 'u-int-content', query });
    assert.equal(response.status, 400);
    assert.ok(response.body.error.fields.date);
  }
  assert.equal((await f.call('GET', '/api/interviews', { user: 'u-int-content', query: 'date=2026-11-07' })).body.interviews.length, 1);
  assert.deepEqual((await f.call('GET', '/api/interviews', { user: 'u-int-content', query: 'date=2026-11-06' })).body.interviews, []);
});

test('real HTTP multipart boundaries, profile ownership, duplicate race and uploaded PDF transport', async () => {
  const mock = await startS3();
  try {
    const before = await request(mock.base, '/api/applications', { user: 'u-studenta' });
    const response = await request(mock.base, '/api/applications', { method: 'POST', user: 'u-studenta',
      body: applicationForm({ statement: Array(300).fill('word').join(' '), applicantId: 'u-exec', status: 'rejected' }) });
    assert.equal(response.status, 201);
    assert.equal(response.headers.get('cache-control'), 'private, no-store');
    assert.equal(response.body.application.id, 'A13');
    assert.equal(response.body.application.applicantId, 'u-studenta');
    assert.equal(response.body.application.status, 'submitted');
    const pdf = await request(mock.base, '/api/applications/A13/cv', { user: 'u-studenta' });
    assert.deepEqual(pdf.bytes, fs.readFileSync(new URL('../data/cv.pdf', import.meta.url)));
    const concurrent = await Promise.all(Array.from({ length: 3 }, () => request(mock.base, '/api/applications',
      { method: 'POST', user: 'u-studenta', body: applicationForm() })));
    assert.deepEqual(concurrent.map((r) => r.status), [409, 409, 409]);
    const after = await request(mock.base, '/api/applications', { user: 'u-studenta' });
    assert.equal(after.body.applications.length, 3);
    assert.deepEqual(after.body.applications.slice(0, 2), before.body.applications);
    await mock.waitForLog('GET /api/applications/A13/cv 200');
  } finally { await mock.stop(); }
});

test('real HTTP exactly 5 MB succeeds; malformed/repeated fields and 301 words are atomic', async () => {
  const mock = await startS3();
  try {
    for (const form of [applicationForm({ statement: Array(301).fill('word').join(' ') }),
      applicationForm({ windowIds: '["w-0900","w-0900","w-0920"]' })]) {
      assert.equal((await request(mock.base, '/api/applications', { user: 'u-studenta', method: 'POST', body: form })).status, 400);
    }
    const repeated = applicationForm(); repeated.append('phone', 'again');
    assert.equal((await request(mock.base, '/api/applications', { user: 'u-studenta', method: 'POST', body: repeated })).status, 400);
    const malformed = await fetch(mock.base + '/api/applications', { method: 'POST', headers: {
      Authorization: 'Bearer token-u-studenta', 'Content-Type': 'multipart/form-data; boundary=missing',
    }, body: 'invalid' });
    assert.equal(malformed.status, 400);
    const form = applicationForm(); form.delete('cv');
    const bytes = Buffer.alloc(5242880, 32); Buffer.from('%PDF-1.4\n').copy(bytes);
    form.append('cv', new Blob([bytes], { type: 'application/pdf' }), 'LIMIT.PDF');
    const response = await request(mock.base, '/api/applications', { user: 'u-studenta', method: 'POST', body: form });
    assert.equal(response.status, 201);
    assert.equal(response.body.application.cv.sizeBytes, 5242880);
    assert.deepEqual((await request(mock.base, '/api/applications/A13/cv', { user: 'u-studenta' })).bytes, bytes);
  } finally { await mock.stop(); }
});

test('real HTTP a CV is judged by its first bytes, not by its file name or declared type (contract 04, 2026-12-06)', async () => {
  const mock = await startS3();
  try {
    const pdf = fs.readFileSync(new URL('../data/cv.pdf', import.meta.url));
    const send = (bytes, type, name) => {
      const form = applicationForm(); form.delete('cv');
      form.append('cv', new Blob([bytes], { type }), name);
      return request(mock.base, '/api/applications', { user: 'u-studenta', method: 'POST', body: form });
    };
    const html = Buffer.from('<html><script>alert(1)</script></html>');
    const refused = await send(html, 'application/pdf', 'cv.pdf');
    assert.equal(refused.status, 400);
    assert.equal(typeof refused.body.error.fields.cv, 'string');
    assert.equal((await request(mock.base, '/api/applications', { user: 'u-studenta' })).body.applications.length, 2);
    const octet = await send(pdf, 'application/octet-stream', '../../index.js');
    assert.equal(octet.status, 201);
    assert.equal(octet.body.application.cv.sizeBytes, pdf.length);
    assert.deepEqual((await request(mock.base, `/api/applications/${octet.body.application.id}/cv`, { user: 'u-studenta' })).bytes, pdf);
  } finally { await mock.stop(); }
});

test('real HTTP concurrent first submissions allocate one record', async () => {
  const mock = await startS3();
  try {
    const responses = await Promise.all(Array.from({ length: 5 }, () => request(mock.base, '/api/applications',
      { user: 'u-studenta', method: 'POST', body: applicationForm() })));
    assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409, 409, 409, 409]);
    assert.equal((await request(mock.base, '/api/applications', { user: 'u-studenta' })).body.applications.length, 3);
  } finally { await mock.stop(); }
});

test('real HTTP closed intake rejects new applications, but duplicates win before intake', async () => {
  const mock = await startS3({ prepare(directory) {
    const file = path.join(directory, 'data/campaigns.json');
    const campaigns = JSON.parse(fs.readFileSync(file, 'utf8'));
    campaigns[0].closedEarlyAt = '2026-10-20T09:00:00+07:00';
    fs.writeFileSync(file, JSON.stringify(campaigns));
  } });
  try {
    const send = (positionId) => request(mock.base, '/api/applications', { user: 'u-studenta', method: 'POST', body: applicationForm({ positionId }) });
    assert.equal((await send('p-events')).body.error.message, 'This campaign is not accepting applications.');
    assert.equal((await send('p-content')).body.error.message, 'You already applied for this position (A01).');
    assert.equal((await request(mock.base, '/api/applications', { user: 'u-studenta' })).body.applications.length, 2);
  } finally { await mock.stop(); }
});

test('real HTTP slow/error/empty modes, nested empty lists, counts and private errors', async () => {
  for (const mode of ['slow', 'error', 'empty']) {
    const mock = await startS3({ mode });
    try {
      const start = performance.now();
      const response = await request(mock.base, '/api/applications?campaignId=sab-2026');
      if (mode === 'slow') { assert.equal(response.status, 200); assert.ok(performance.now() - start >= 1800); }
      if (mode === 'error') {
        assert.equal(response.status, 500);
        assert.equal(response.headers.get('cache-control'), 'private, no-store');
        assert.equal((await request(mock.base, '/api/auth/login', { method: 'POST', user: null,
          body: { email: 'exec@clubflow.test', password: 'exec-demo' } })).status, 200);
      }
      if (mode === 'empty') {
        assert.equal(response.body.pagination.totalItems, 0);
        assert.deepEqual(response.body.applications, []);
        const detail = await request(mock.base, '/api/applications/A01');
        assert.deepEqual(detail.body.application.windowIds, []);
        assert.equal((await request(mock.base, '/api/applications/statistics?campaignId=sab-2026')).body.totalApplications, 0);
        assert.deepEqual((await request(mock.base, '/api/interviews', { user: 'u-int-content' })).body.interviews, []);
      }
      await mock.waitForLog(`GET /api/applications?campaignId=sab-2026 ${response.status}`);
    } finally { await mock.stop(); }
  }
});
