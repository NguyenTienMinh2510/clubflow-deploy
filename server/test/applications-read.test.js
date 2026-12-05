import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../src/seed.js';
import { pool } from '../src/db.js';
import { startTestServer, login, send } from './helpers.js';

let srv;
let executive;
let student;
before(async () => {
  srv = await startTestServer();
});
beforeEach(async () => {
  await seed();
  executive = await login(srv, 'exec');
  student = await login(srv, 'studentA');
});
after(async () => {
  if (srv) await srv.close();
});

test('Applications reads project only the authorized applicant data', async () => {
  const list = await send(srv, 'GET', '/api/applications', { token: student });
  assert.equal(list.status, 200);
  assert.deepEqual(
    list.body.applications.map((a) => a.id),
    ['A01', 'A02'],
  );
  const detail = await send(srv, 'GET', '/api/applications/A01', { token: student });
  assert.equal(detail.status, 200);
  assert.equal(detail.body.application.cv.sizeBytes, 695);
  assert.equal('note' in detail.body.application, false);
  assert.equal('reviewLocked' in detail.body.application, false);
  assert.equal(JSON.stringify(list.body).includes('Check portfolio'), false);
  assert.equal(detail.headers.get('cache-control'), 'private, no-store');
  assert.equal((await send(srv, 'GET', '/api/applications/A01', { token: await login(srv, 'studentB') })).status, 403);
  assert.equal((await send(srv, 'GET', '/api/applications/A01')).status, 401);
});

test('Applications screening prepares A12/A13 through the actual HTTP contract', async () => {
  const shortlist = await send(srv, 'PATCH', '/api/applications/A12/screening', {
    token: executive,
    body: { status: 'shortlisted' },
  });
  assert.equal(shortlist.status, 200);
  assert.deepEqual(shortlist.body, { application: { id: 'A12', status: 'shortlisted', rejectionReason: null } });
  assert.equal(
    (await send(srv, 'PATCH', '/api/applications/A13/screening', { token: executive, body: { status: 'rejected' } }))
      .status,
    200,
  );
  const retry = await send(srv, 'PATCH', '/api/applications/A12/screening', {
    token: executive,
    body: { status: 'shortlisted' },
  });
  assert.deepEqual(retry.body, shortlist.body);
  assert.equal(
    (await send(srv, 'PATCH', '/api/applications/A12/screening', { token: executive, body: { status: 'rejected' } }))
      .status,
    409,
  );
  assert.equal(
    (await send(srv, 'PATCH', '/api/applications/A12/screening', { token: student, body: { status: 'rejected' } }))
      .status,
    403,
  );
});

test('Applications writes honor Confirmed R7 even for same-target retries', async () => {
  assert.equal(
    (await send(srv, 'PATCH', '/api/applications/A12/screening', { token: executive, body: { status: 'shortlisted' } }))
      .status,
    200,
  );
  await pool.query('UPDATE schedules SET status=$1, confirmed_at=$2 WHERE campaign_id=$3', [
    'confirmed',
    '2026-10-20T10:00:00+07:00',
    'sab-2026',
  ]);
  const before = (await pool.query('SELECT * FROM applications WHERE id=$1', ['A12'])).rows;
  for (const [operation, body] of [
    ['screening', { status: 'shortlisted' }],
    ['note', { note: 'Must not persist.' }],
  ]) {
    const response = await send(srv, 'PATCH', `/api/applications/A12/${operation}`, { token: executive, body });
    assert.equal(response.status, 409);
    assert.equal(response.body.error.message, 'The schedule is confirmed and read-only.');
  }
  assert.deepEqual((await pool.query('SELECT * FROM applications WHERE id=$1', ['A12'])).rows, before);
  assert.equal((await send(srv, 'GET', '/api/applications/A12', { token: executive })).status, 200);
});
