// 05-schedule: Approve & Confirm Schedule. R7 (Confirm needs BR-13, and a confirmed schedule locks the campaign).
// Each test starts from a fresh seed: the campaign accepts applications (APP_TODAY is before closesAt),
// A01–A08 Shortlisted, A09–A11 Rejected, A12 and A13 Pending Review.
import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { config } from '../src/config.js';
import { pool, withTransaction } from '../src/db.js';
import { seed } from '../src/seed.js';
import { startTestServer, login, send } from './helpers.js';

const PATH = '/api/campaigns/sab-2026/schedule';
const PARAMS = { date: '2026-11-07', start: '09:00', end: '12:00', slotMinutes: 20 };
const at = (hhmm) => `2026-11-07T${hhmm}:00+07:00`;
const db = (text, params) => pool.query(text, params);

let srv;
let exec;
before(async () => {
  srv = await startTestServer();
  exec = await login(srv, 'exec');
});
beforeEach(async () => {
  await seed();
});
after(() => srv.close());

const generate = () => send(srv, 'POST', `${PATH}/generate`, { token: exec, body: PARAMS });
const confirm = (token = exec) => send(srv, 'POST', `${PATH}/confirm`, { token });
const closeApplications = () => db("UPDATE campaigns SET closed_early_at = now() WHERE id = 'sab-2026'");
const setStatus = (ids, status) => db('UPDATE applications SET status = $2 WHERE id = ANY($1)', [ids, status]);

// Applications closed, nothing Pending Review, and A08 out of the way so every row is Proposed.
async function readyToConfirm() {
  await closeApplications();
  await setStatus(['A08', 'A12', 'A13'], 'rejected');
  const res = await generate();
  assert.ok(res.body.schedule.rows.every((r) => r.status === 'proposed'));
}

test('R7 confirm is refused with 409 naming the applications while applications are open, some are Pending Review and a row is Unassigned', async () => {
  await generate();
  const res = await confirm();
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'CONFLICT');
  assert.equal(
    res.body.error.message,
    'Cannot confirm: the campaign still accepts applications; A12 (Mai Phương Thảo) is still Pending Review; ' +
      'A13 (Lý Gia Hân) is still Pending Review; A08 (Hoàng Thảo Vy) is Unassigned.',
  );
  // Nothing changed: the draft stays a draft.
  const after = await send(srv, 'GET', PATH, { token: exec });
  assert.equal(after.body.schedule.status, 'draft');
  assert.equal(after.body.schedule.confirmedAt, null);
});

test('R7 confirm is refused with 409 naming the applications while a Shortlisted application has no row', async () => {
  await closeApplications();
  await setStatus(['A08', 'A13'], 'rejected');
  await generate();
  await setStatus(['A12'], 'shortlisted'); // shortlisted after the draft was generated
  const res = await confirm();
  assert.equal(res.status, 409);
  assert.equal(
    res.body.error.message,
    'Cannot confirm: A12 (Mai Phương Thảo) is Shortlisted but has no row; generate the schedule again.',
  );
});

test('R7 confirm is refused with 409 naming the applications while rows are in Conflict', async () => {
  await readyToConfirm();
  await send(srv, 'PATCH', PATH, {
    token: exec,
    body: {
      rows: [
        { applicationId: 'A01', start: at('09:00'), interviewerId: 'u-int-content', roomId: 'r-b' },
        { applicationId: 'A02', start: at('09:00'), interviewerId: 'u-int-comms', roomId: 'r-c' },
      ],
    },
  });
  const res = await confirm();
  assert.equal(res.status, 409);
  assert.match(res.body.error.message, /^Cannot confirm: /);
  assert.match(res.body.error.message, /A01 \(Nguyễn Hoài An\) is in Conflict/);
  assert.match(res.body.error.message, /A02 \(Nguyễn Hoài An\) is in Conflict/);
});

test('R7 confirm needs a draft and an Executive', async () => {
  const none = await confirm();
  assert.equal(none.status, 409);
  assert.equal(none.body.error.message, 'Generate a draft first.');
  assert.equal((await confirm(await login(srv, 'studentA'))).status, 403);
  assert.equal((await send(srv, 'POST', `${PATH}/confirm`)).status, 401);
  assert.equal((await send(srv, 'POST', '/api/campaigns/nope/schedule/confirm', { token: exec })).status, 404);
});

test('R7 Approve & Confirm Schedule makes the schedule read-only', async () => {
  await readyToConfirm();
  const res = await confirm();
  assert.equal(res.status, 200);
  assert.equal(res.body.schedule.status, 'confirmed');
  assert.match(res.body.schedule.confirmedAt, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+07:00$/);
  // The demo's now (APP_TODAY), like publishedAt in 07, never the machine clock.
  assert.equal(Date.parse(res.body.schedule.confirmedAt), Date.parse(config.appToday));
  assert.equal(res.body.schedule.rows.length, 7);
  assert.deepEqual(res.body.schedule.params, PARAMS);

  const got = await send(srv, 'GET', PATH, { token: exec });
  assert.deepEqual(got.body, res.body);

  const again = await confirm();
  assert.equal(again.status, 409);
  assert.equal(again.body.error.message, 'The schedule is already confirmed.');

  const regenerate = await generate();
  assert.equal(regenerate.status, 409);
  assert.equal(regenerate.body.error.message, 'The schedule is confirmed and read-only.');

  const change = await send(srv, 'PATCH', PATH, {
    token: exec,
    body: { rows: [{ applicationId: 'A02', start: at('10:00'), interviewerId: 'u-int-comms', roomId: 'r-a' }] },
  });
  assert.equal(change.status, 409);
  assert.equal(change.body.error.message, 'The schedule is confirmed and read-only.');
  assert.deepEqual((await send(srv, 'GET', PATH, { token: exec })).body, res.body);
});

// The helper every write route of 02, 03 and 04 calls inside its transaction (R7 lock).
test('R7 assertNotConfirmed lets a write through before Confirm and refuses it with 409 after', async () => {
  const { assertNotConfirmed } = await import('../src/data/schedule.js');
  await withTransaction((tx) => assertNotConfirmed(tx, 'sab-2026'));

  await db("UPDATE schedules SET status = 'confirmed', confirmed_at = now() WHERE campaign_id = 'sab-2026'");
  await assert.rejects(
    withTransaction((tx) => assertNotConfirmed(tx, 'sab-2026')),
    (err) =>
      err.status === 409 && err.code === 'CONFLICT' && err.message === 'The schedule is confirmed and read-only.',
  );
});
