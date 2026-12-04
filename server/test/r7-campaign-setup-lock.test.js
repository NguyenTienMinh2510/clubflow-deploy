// R7 consumer integration: actual campaign/setup writes must share Confirm's lock.
import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { pool } from '../src/db.js';
import { seed } from '../src/seed.js';
import { startTestServer, login, send } from './helpers.js';
const campaign = '/api/executive/campaigns/sab-2026';
const schedule = '/api/campaigns/sab-2026/schedule';
const setup = campaign + '/interview-setup';
const readOnly = 'The schedule is confirmed and read-only.';
let srv, token;
before(async () => {
  srv = await startTestServer();
});
beforeEach(async () => {
  await seed();
  token = await login(srv, 'exec');
});
after(async () => {
  if (srv) await srv.close();
});
const keys = (value, list) => Object.fromEntries(list.map((key) => [key, structuredClone(value[key])]));
async function ready() {
  const pub = await send(srv, 'GET', '/api/campaigns/sab-2026');
  assert.equal(pub.status, 200);
  const body = keys(pub.body.campaign, [
    'club',
    'name',
    'description',
    'instructions',
    'opensAt',
    'closesAt',
    'interviewDate',
    'interviewWindows',
    'positions',
  ]);
  for (const [method, suffix] of [
    ['POST', 'preview'],
    ['POST', 'publish'],
    ['PUT', 'draft'],
  ])
    assert.equal(
      (await send(srv, method, campaign + '/' + suffix, { token, body })).status,
      200,
      'campaign positive control',
    );
  const initial = await send(srv, 'GET', setup, { token });
  assert.equal(initial.status, 200);
  const setupBody = keys(initial.body.setup, [
    'interviewDate',
    'interviewWindows',
    'slotMinutes',
    'roomIds',
    'assignments',
  ]);
  setupBody.assignments.find((a) => a.interviewerId === 'u-int-events').availability[0].end =
    '2026-11-07T12:00:00+07:00';
  assert.equal((await send(srv, 'PUT', setup, { token, body: setupBody })).status, 200, 'setup positive control');
  assert.equal(
    (await send(srv, 'POST', campaign + '/close-applications', { token, body: {} })).status,
    200,
    'Close positive control',
  );
  // Legal screening fixture: only Submitted applications transition to Rejected.
  const updated = await pool.query(
    "UPDATE applications SET status='rejected' WHERE id=ANY($1) AND status='submitted'",
    [['A12', 'A13']],
  );
  assert.equal(updated.rowCount, 2);
  const generated = await send(srv, 'POST', schedule + '/generate', {
    token,
    body: { date: '2026-11-07', start: '09:00', end: '12:00', slotMinutes: 20 },
  });
  assert.equal(generated.status, 201);
  assert.equal(generated.body.schedule.rows.length, 8);
  assert.ok(generated.body.schedule.rows.every((r) => r.status === 'proposed'));
  return { body, setupBody };
}

test('R7 Confirm refuses every campaign/setup mutation and preserves the complete saved state', async () => {
  const { body, setupBody } = await ready();
  const confirmed = await send(srv, 'POST', schedule + '/confirm', { token });
  assert.equal(confirmed.status, 200);
  const before = {
    campaign: (await send(srv, 'GET', campaign, { token })).body,
    public: (await send(srv, 'GET', '/api/campaigns/sab-2026')).body,
    setup: (await send(srv, 'GET', setup, { token })).body,
  };
  const requests = [
    ['PUT', campaign + '/draft', body],
    ['POST', campaign + '/preview', body],
    ['POST', campaign + '/publish', body],
    ['POST', campaign + '/close-applications', {}],
    ['PUT', setup, setupBody],
    ['PUT', campaign + '/draft', {}],
    ['PUT', setup, {}],
  ];
  for (const [method, path, payload] of requests) {
    const r = await send(srv, method, path, { token, body: payload });
    assert.equal(r.status, 409);
    assert.deepEqual(r.body, { error: { code: 'CONFLICT', message: readOnly } });
  }
  assert.deepEqual((await send(srv, 'GET', campaign, { token })).body, before.campaign);
  assert.deepEqual((await send(srv, 'GET', '/api/campaigns/sab-2026')).body, before.public);
  assert.deepEqual((await send(srv, 'GET', setup, { token })).body, before.setup);
  assert.deepEqual((await send(srv, 'GET', schedule, { token })).body, confirmed.body);
});
async function waits(n) {
  for (let i = 0; i < 100; i++) {
    const { rows } = await pool.query(
      "SELECT count(*)::int AS n FROM pg_stat_activity WHERE datname=current_database() AND wait_event_type='Lock'",
    );
    if (rows[0].n >= n) return;
    await new Promise((r) => setTimeout(r, 50));
  }
  assert.fail('expected transactions did not wait on the shared lock');
}

test('R7 setup write queued behind a real Confirm cannot slip through after its commit', async () => {
  const { setupBody } = await ready();
  assert.equal(
    (await send(srv, 'PUT', setup, { token, body: setupBody })).status,
    200,
    'unchanged setup is writable while draft exists',
  );
  const blocker = await pool.connect();
  let confirm, write;
  try {
    await blocker.query('BEGIN');
    await blocker.query('SELECT status FROM schedules WHERE campaign_id=$1 FOR UPDATE', ['sab-2026']);
    confirm = send(srv, 'POST', schedule + '/confirm', { token });
    await waits(1);
    write = send(srv, 'PUT', setup, { token, body: setupBody });
    await waits(2);
    await blocker.query('COMMIT');
    const [a, b] = await Promise.all([confirm, write]);
    assert.equal(a.status, 200);
    assert.equal(a.body.schedule.status, 'confirmed');
    assert.equal(b.status, 409);
    assert.equal(b.body.error.message, readOnly);
    const after = (await send(srv, 'GET', setup, { token })).body.setup;
    assert.equal(after.locks.configuration, true);
    assert.deepEqual(
      keys(after, ['interviewDate', 'interviewWindows', 'slotMinutes', 'roomIds', 'assignments']),
      setupBody,
    );
  } finally {
    await blocker.query('ROLLBACK');
    blocker.release();
    await Promise.allSettled([confirm, write].filter(Boolean));
  }
});
