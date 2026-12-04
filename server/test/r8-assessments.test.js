// Refs #111. This complete HTTP checkpoint is committed before route 06 implementation.
import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { config } from '../src/config.js';
import { pool } from '../src/db.js';
import { seed } from '../src/seed.js';
import { startTestServer, login, send, authHeader } from './helpers.js';
import { prepareSchedule, stateSnapshot } from './application-state.js';
let srv, assigned, wrong, executive, student;
const route = '/api/interviews/I-A01/assessment';
before(async () => {
  srv = await startTestServer();
});
beforeEach(async () => {
  await seed();
  [assigned, wrong, executive, student] = await Promise.all(
    ['int-content', 'int-comms', 'exec', 'studentA'].map((name) => login(srv, name)),
  );
});
after(async () => {
  if (srv) await srv.close();
});
const submit = (body, token = assigned, path = route) => send(srv, 'POST', path, { token, body });
function assessmentOnly(before, after) {
  for (const key of Object.keys(before.database).filter((k) => k !== 'assessments'))
    assert.deepEqual(after.database[key], before.database[key], key);
  assert.deepEqual(after.files, before.files);
}
async function ready() {
  await prepareSchedule(srv);
  const control = await send(srv, 'GET', route, { token: assigned });
  assert.equal(control.status, 200, 'An actual Confirmed assignment must be readable');
  assert.deepEqual(control.body, { assessment: null });
}

test('R8 only the assigned interviewer submits an assessment with the shared clock and exact projection', async () => {
  await ready();
  const before = await stateSnapshot();
  const denied = await submit({ comment: 'Not my assignment.' }, wrong);
  assert.equal(denied.status, 403);
  assert.deepEqual(denied.body, { error: { code: 'FORBIDDEN', message: 'You may not access this resource.' } });
  assert.deepEqual(await stateSnapshot(), before);
  const response = await submit({ comment: '  Clear  examples.\nGood motivation.  ' });
  assert.equal(response.status, 201);
  assert.deepEqual(response.body, {
    assessment: {
      id: 'AS-I-A01',
      interviewId: 'I-A01',
      applicationId: 'A01',
      interviewerId: 'u-int-content',
      comment: 'Clear  examples.\nGood motivation.',
      scores: { fit: null, communication: null, motivation: null },
      recommendation: null,
      submittedAt: config.appToday,
    },
  });
  const after = await stateSnapshot();
  assert.equal(after.database.assessments.length, 1);
  assessmentOnly(before, after);
  assert.deepEqual((await send(srv, 'GET', route, { token: executive })).body, response.body);
  assert.deepEqual((await send(srv, 'GET', route, { token: assigned })).body, response.body);
  assert.deepEqual(await stateSnapshot(), after);
});

test('R8 no assessment before the schedule is confirmed, then submission succeeds before interview end', async () => {
  await prepareSchedule(srv, { confirm: false });
  const empty = await send(srv, 'GET', '/api/interviews', { token: assigned });
  assert.equal(empty.status, 200);
  assert.deepEqual(empty.body, { interviews: [] });
  const before = await stateSnapshot();
  for (const [method, path] of [
    ['GET', '/api/interviews/I-A01'],
    ['GET', route],
    ['POST', route],
  ]) {
    const response = await send(srv, method, path, {
      token: assigned,
      ...(method === 'POST' ? { body: { comment: 'Too early for confirmation.' } } : {}),
    });
    assert.equal(response.status, 403);
    assert.deepEqual(await stateSnapshot(), before);
  }
  assert.equal((await send(srv, 'POST', '/api/campaigns/sab-2026/schedule/confirm', { token: executive })).status, 200);
  const detail = await send(srv, 'GET', '/api/interviews/I-A01', { token: assigned });
  assert.equal(detail.status, 200);
  assert.ok(
    Date.parse(config.appToday) < Date.parse(detail.body.interview.start),
    'Common clock remains before the interview',
  );
  assert.equal((await submit({ comment: 'Confirmed assignment is sufficient.' })).status, 201);
});

test('R8 an assessment is accepted once and a duplicate cannot overwrite its values or timestamp', async () => {
  await ready();
  const first = await submit({ comment: 'First comment.', scores: { fit: 5 }, recommendation: 'fail' });
  assert.equal(first.status, 201);
  assert.deepEqual(first.body.assessment.scores, { fit: 5, communication: null, motivation: null });
  const before = await stateSnapshot();
  for (const body of [
    { comment: 'Replacement.', recommendation: 'pass' },
    { comment: 'First comment.', scores: { fit: 5 }, recommendation: 'fail' },
  ]) {
    const response = await submit(body);
    assert.equal(response.status, 409);
    assert.deepEqual(response.body, {
      error: { code: 'CONFLICT', message: 'This interview already has an assessment.' },
    });
    assert.deepEqual(await stateSnapshot(), before);
  }
  assert.equal(
    (await submit({ comment: '   ' })).status,
    400,
    'Validate a duplicate payload before the existing-assessment conflict',
  );
  assert.deepEqual((await send(srv, 'GET', route, { token: assigned })).body, first.body);
  const detail = await send(srv, 'GET', '/api/interviews/I-A01', { token: assigned });
  assert.equal(detail.body.interview.assessmentSubmitted, true);
  const other = await send(srv, 'GET', '/api/interviews/I-A03', { token: assigned });
  assert.equal(other.body.interview.assessmentSubmitted, false);
  assert.deepEqual(await stateSnapshot(), before);
});

test('R8 concurrent valid submissions create exactly one assessment and preserve all other state', async () => {
  await ready();
  const before = await stateSnapshot();
  const responses = await Promise.all([
    submit({ comment: 'Concurrent first.' }),
    submit({ comment: 'Concurrent second.' }),
  ]);
  assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409]);
  const winner = responses.find((r) => r.status === 201).body;
  assert.deepEqual((await send(srv, 'GET', route, { token: assigned })).body, winner);
  const after = await stateSnapshot();
  assert.equal(after.database.assessments.length, 1);
  assessmentOnly(before, after);
});

test('R8 validation rejects invalid comment, score, recommendation and identity fields without mutation', async () => {
  await ready();
  const before = await stateSnapshot();
  const cases = [
    [{}, 'comment'],
    [{ comment: '' }, 'comment'],
    [{ comment: '  \n ' }, 'comment'],
    [{ comment: 5 }, 'comment'],
    [{ comment: 'Valid.', scores: null }, 'scores'],
    [{ comment: 'Valid.', scores: [] }, 'scores'],
    ...[0, 6, null, '5', 2.5].map((fit) => [{ comment: 'Valid.', scores: { fit } }, 'scores.fit']),
    [{ comment: 'Valid.', scores: { unknown: 3 } }, 'scores.unknown'],
    ...['PASS', '', null].map((recommendation) => [{ comment: 'Valid.', recommendation }, 'recommendation']),
    [{ comment: 'Valid.', interviewerId: 'u-int-comms' }, 'interviewerId'],
    [{ comment: 'Valid.', submittedAt: '2020-01-01' }, 'submittedAt'],
  ];
  for (const [body, field] of cases) {
    const response = await submit(body);
    assert.equal(response.status, 400, JSON.stringify(body));
    assert.equal(response.body.error.code, 'VALIDATION_ERROR');
    assert.equal(typeof response.body.error.fields[field], 'string');
    assert.deepEqual(await stateSnapshot(), before);
  }
  const valid = await submit({
    comment: '  Partial scores.  ',
    scores: { communication: 1, motivation: 5 },
    recommendation: 'pass',
  });
  assert.equal(valid.status, 201);
  assert.deepEqual(valid.body.assessment.scores, { fit: null, communication: 1, motivation: 5 });
});

test('R8 authentication and actual assignment precede JSON parsing, and missing resources stay generic', async () => {
  await ready();
  const before = await stateSnapshot();
  for (const [token, expected] of [
    [undefined, 401],
    [student, 403],
    [executive, 403],
    [wrong, 403],
    [assigned, 400],
  ]) {
    const response = await fetch(srv.url + route, {
      method: 'POST',
      headers: { ...(token ? authHeader(token) : {}), 'Content-Type': 'application/json' },
      body: '{',
    });
    assert.equal(response.status, expected);
    assert.deepEqual(await stateSnapshot(), before);
  }
  const media = await fetch(srv.url + route, {
    method: 'POST',
    headers: { ...authHeader(assigned), 'Content-Type': 'text/plain' },
    body: 'Not JSON.',
  });
  assert.equal(media.status, 400);
  assert.deepEqual((await media.json()).error.fields, {});
  for (const method of ['GET', 'POST']) {
    const response = await send(srv, method, '/api/interviews/I-missing/assessment', {
      token: assigned,
      ...(method === 'POST' ? { body: { comment: 'Valid.' } } : {}),
    });
    assert.equal(response.status, 404);
    assert.deepEqual(response.body, { error: { code: 'NOT_FOUND', message: 'The resource was not found.' } });
  }
  assert.deepEqual(await stateSnapshot(), before);
  assert.equal((await submit({ comment: 'Valid request still succeeds.' })).status, 201);
});

test('R8 own interview list, real Vietnam dates and allow-listed projections come from Confirmed assignments', async () => {
  await ready();
  const before = await stateSnapshot();
  const all = await send(srv, 'GET', '/api/interviews', { token: assigned });
  assert.equal(all.status, 200);
  assert.deepEqual(
    all.body.interviews.map((i) => i.id),
    ['I-A03', 'I-A01', 'I-A07'],
  );
  const keys = [
    'id',
    'applicationId',
    'campaignId',
    'positionId',
    'interviewerId',
    'start',
    'end',
    'room',
    'applicant',
    'position',
    'assessmentSubmitted',
  ].sort();
  for (const i of all.body.interviews) {
    assert.deepEqual(Object.keys(i).sort(), keys);
    assert.equal(i.interviewerId, 'u-int-content');
    assert.deepEqual(Object.keys(i.applicant).sort(), ['id', 'name', 'studentId']);
    assert.deepEqual(Object.keys(i.position).sort(), ['id', 'title']);
    assert.deepEqual(Object.keys(i.room).sort(), ['id', 'name']);
  }
  assert.deepEqual((await send(srv, 'GET', '/api/interviews?date=2026-11-07', { token: assigned })).body, all.body);
  assert.deepEqual((await send(srv, 'GET', '/api/interviews?date=2026-11-08', { token: assigned })).body, {
    interviews: [],
  });
  for (const query of ['date=', 'date=2026-02-30', 'date=2026-2-01', 'date=2026-11-07&date=2026-11-08']) {
    const invalid = await send(srv, 'GET', '/api/interviews?' + query, { token: assigned });
    assert.equal(invalid.status, 400);
    assert.equal(typeof invalid.body.error.fields.date, 'string');
  }
  for (const path of [
    '/api/interviews?interviewerId=u-int-comms',
    '/api/interviews/I-A01?extra=1',
    route + '?extra=1',
  ]) {
    const invalid = await send(srv, 'GET', path, { token: assigned });
    assert.equal(invalid.status, 400);
    assert.deepEqual(invalid.body.error.fields, {});
  }
  assert.deepEqual(await stateSnapshot(), before);
});

test('R8 an initial assessment after publication stays private and cannot change the final decision', async () => {
  await ready();
  const path = '/api/campaigns/sab-2026/results';
  const results = await send(srv, 'GET', path, { token: executive });
  assert.equal(results.status, 200);
  const rows = results.body.results.rows.map((row) => ({ applicationId: row.applicationId, decision: 'fail' }));
  assert.equal((await send(srv, 'PATCH', path, { token: executive, body: { rows } })).status, 200);
  assert.equal((await send(srv, 'POST', path + '/publish', { token: executive })).status, 200);
  const before = await stateSnapshot();
  const submitted = await submit({ comment: 'Internal late initial assessment.', recommendation: 'pass' });
  assert.equal(submitted.status, 201);
  assessmentOnly(before, await stateSnapshot());
  const hidden = await send(srv, 'GET', route, { token: student });
  assert.equal(hidden.status, 403);
  const decision = (await send(srv, 'GET', path, { token: executive })).body.results.rows.find(
    (row) => row.applicationId === 'A01',
  );
  assert.equal(decision.decision, 'fail');
  assert.equal(decision.hasAssessment, true);
});

test('R8 a failure after inserting an assessment rolls back the row and every related projection', async () => {
  await ready();
  const before = await stateSnapshot();
  const connect = pool.connect;
  let injected = 0;
  pool.connect = async function (...args) {
    const client = await connect.apply(this, args),
      query = client.query,
      release = client.release;
    client.query = async function (text, values) {
      const result = await query.call(this, text, values);
      if (/^INSERT INTO assessments\b/i.test(text) && injected++ === 0)
        throw new Error('Synthetic isolated assessment failure after insert.');
      return result;
    };
    client.release = function (...values) {
      client.query = query;
      client.release = release;
      return release.apply(this, values);
    };
    return client;
  };
  try {
    assert.equal((await submit({ comment: 'Must roll back.' })).status, 500);
  } finally {
    pool.connect = connect;
  }
  assert.equal(injected, 1);
  assert.deepEqual(await stateSnapshot(), before);
  assert.deepEqual((await send(srv, 'GET', route, { token: assigned })).body, { assessment: null });
  assert.equal((await submit({ comment: 'Valid retry after rollback.' })).status, 201);
});
