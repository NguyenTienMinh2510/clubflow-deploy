// 07-results: Pass/Fail per application, Publish Results once, one notification per application. R8 (results part).
// Each test starts from a fresh seed and confirms a schedule of seven interviews (A01–A07): applications
// closed, A08/A12/A13 Rejected so every row is Proposed.
import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { config } from '../src/config.js';
import { pool } from '../src/db.js';
import { seed } from '../src/seed.js';
import { startTestServer, login, send } from './helpers.js';

const RESULTS = '/api/campaigns/sab-2026/results';
const SCHEDULE = '/api/campaigns/sab-2026/schedule';
const ROWS = ['A03', 'A04', 'A05', 'A01', 'A06', 'A02', 'A07'];

let srv;
let exec;
let studentA;
let studentB;
before(async () => {
  srv = await startTestServer();
  [exec, studentA, studentB] = await Promise.all(['exec', 'studentA', 'studentB'].map((n) => login(srv, n)));
});
beforeEach(async () => {
  await seed();
});
after(() => srv.close());

const patch = (rows, token = exec) => send(srv, 'PATCH', RESULTS, { token, body: { rows } });
const publish = (token = exec) => send(srv, 'POST', `${RESULTS}/publish`, { token });
const notifications = (token) => send(srv, 'GET', '/api/notifications', { token });
const decisions = (body) => Object.fromEntries(body.results.rows.map((r) => [r.applicationId, r.decision]));

async function confirmSchedule() {
  await pool.query("UPDATE campaigns SET closed_early_at = now() WHERE id = 'sab-2026'");
  await pool.query("UPDATE applications SET status = 'rejected' WHERE id = ANY($1)", [['A08', 'A12', 'A13']]);
  const params = { date: '2026-11-07', start: '09:00', end: '12:00', slotMinutes: 20 };
  assert.equal((await send(srv, 'POST', `${SCHEDULE}/generate`, { token: exec, body: params })).status, 201);
  assert.equal((await send(srv, 'POST', `${SCHEDULE}/confirm`, { token: exec })).status, 200);
}

async function decideAll() {
  const rows = ROWS.map((id) => ({ applicationId: id, decision: id === 'A02' || id === 'A05' ? 'fail' : 'pass' }));
  assert.equal((await patch(rows)).status, 200);
}

test('R8 the executive records Pass or Fail per application', async () => {
  // Before Confirm: no rows, and nothing can be decided.
  const early = await send(srv, 'GET', RESULTS, { token: exec });
  assert.equal(early.status, 200);
  assert.deepEqual(early.body.results, { campaignId: 'sab-2026', status: 'unpublished', publishedAt: null, rows: [] });
  const tooEarly = await patch([{ applicationId: 'A01', decision: 'pass' }]);
  assert.equal(tooEarly.status, 409);
  assert.equal(tooEarly.body.error.code, 'CONFLICT');

  await confirmSchedule();
  const read = await send(srv, 'GET', RESULTS, { token: exec });
  assert.deepEqual(
    read.body.results.rows.map((r) => r.applicationId),
    ROWS,
    'rows follow the schedule: start, then applicationId',
  );
  assert.deepEqual(read.body.results.rows[3], {
    applicationId: 'A01',
    interviewId: 'I-A01',
    applicantName: 'Nguyễn Hoài An',
    positionId: 'p-content',
    positionTitle: 'Content Team Specialist',
    start: '2026-11-07T09:20:00+07:00',
    hasAssessment: false,
    decision: null,
  });
  assert.match(read.body.results.rows[1].start, /^2026-11-07T\d\d:\d\d:00\+07:00$/);

  // Wrong values are named by index and change nothing.
  const bad = await patch([
    { applicationId: 'A01', decision: 'maybe' },
    { applicationId: 'A09', decision: 'pass' },
  ]);
  assert.equal(bad.status, 400);
  assert.equal(bad.body.error.code, 'VALIDATION_ERROR');
  assert.equal(bad.body.error.fields['rows[0].decision'], 'Choose pass or fail.');
  assert.equal(bad.body.error.fields['rows[1].applicationId'], 'A09 has no interview to decide on.');
  assert.equal((await patch([])).status, 400);
  assert.equal(decisions((await send(srv, 'GET', RESULTS, { token: exec })).body).A01, null);

  // A01 and A02 belong to the same applicant and are decided separately.
  const saved = await patch([
    { applicationId: 'A01', decision: 'pass' },
    { applicationId: 'A02', decision: 'fail' },
  ]);
  assert.equal(saved.status, 200);
  assert.equal(decisions(saved.body).A01, 'pass');
  assert.equal(decisions(saved.body).A02, 'fail');
  const changed = await patch([{ applicationId: 'A01', decision: 'fail' }]);
  assert.equal(decisions(changed.body).A01, 'fail');
  assert.equal(decisions(changed.body).A02, 'fail', 'a decision on A01 never changes A02');
  assert.equal(decisions(changed.body).A03, null, 'rows not sent stay as they are');

  // Only the executive.
  assert.equal((await patch([{ applicationId: 'A01', decision: 'pass' }], studentA)).status, 403);
  assert.equal((await send(srv, 'GET', RESULTS, { token: studentA })).status, 403);
  assert.equal((await send(srv, 'GET', RESULTS)).status, 401);
  assert.equal((await send(srv, 'GET', '/api/campaigns/nope/results', { token: exec })).status, 404);
});

test('R8 a decision that is not the string pass or fail is a 400 and changes nothing', async () => {
  await confirmSchedule();
  assert.equal((await patch([{ applicationId: 'A01', decision: 'pass' }])).status, 200); // valid control
  for (const decision of [['pass'], ['fail'], [['pass']], { pass: true }, 1, null, 'Pass', 'toString']) {
    const res = await patch([{ applicationId: 'A01', decision }]);
    assert.equal(res.status, 400, `decision ${JSON.stringify(decision)}`);
    assert.equal(res.body.error.fields['rows[0].decision'], 'Choose pass or fail.');
  }
  assert.equal(decisions((await send(srv, 'GET', RESULTS, { token: exec })).body).A01, 'pass');
});

test('R8 publishing needs a decision on every row and names the rows without one', async () => {
  await confirmSchedule();
  await patch([{ applicationId: 'A01', decision: 'pass' }]);
  const res = await publish();
  assert.equal(res.status, 409);
  assert.equal(
    res.body.error.message,
    'Cannot publish: no decision for A03 (Lê Thu Hà), A04 (Trần Gia Huy), A05 (Phạm Quốc Bảo), ' +
      'A06 (Đỗ Đức Thắng), A02 (Nguyễn Hoài An), A07 (Vũ Mai Linh).',
  );
  const { rows } = await pool.query('SELECT count(*)::int AS n FROM notifications');
  assert.equal(rows[0].n, 0, 'a refused publish sends no notification');
});

test('R8 the applicant sees only their own result and notification after publish', async () => {
  await confirmSchedule();
  await decideAll();
  assert.deepEqual((await notifications(studentA)).body, { notifications: [] }, 'nothing before publish');

  const res = await publish();
  assert.equal(res.status, 200);
  assert.equal(res.body.results.status, 'published');
  assert.equal(Date.parse(res.body.results.publishedAt), Date.parse(config.appToday), 'time from APP_TODAY');
  assert.match(res.body.results.publishedAt, /\+07:00$/);

  const mine = await notifications(studentA);
  assert.equal(mine.status, 200);
  assert.deepEqual(
    mine.body.notifications.map(({ id, applicationId, message }) => ({ id, applicationId, message })),
    [
      { id: 'N-A01', applicationId: 'A01', message: 'Your result for Content Team Specialist (A01): Pass.' },
      { id: 'N-A02', applicationId: 'A02', message: 'Your result for Communications Officer (A02): Fail.' },
    ],
  );
  assert.equal(mine.body.notifications[0].createdAt, res.body.results.publishedAt);
  // studentB's only application (A13) was rejected before interviews: no result, no notification.
  assert.deepEqual((await notifications(studentB)).body, { notifications: [] });
  assert.equal((await notifications(exec)).status, 403);
  assert.equal((await notifications()).status, 401);

  // Read-only after publishing, and published once.
  const late = await patch([{ applicationId: 'A02', decision: 'pass' }]);
  assert.equal(late.status, 409);
  assert.equal((await publish()).status, 409);
  const again = await send(srv, 'GET', RESULTS, { token: exec });
  assert.equal(decisions(again.body).A02, 'fail');
});

test('R8 two Publish Results at the same time publish once', async () => {
  await confirmSchedule();
  await decideAll();
  const statuses = (await Promise.all([publish(), publish()])).map((r) => r.status).sort();
  assert.deepEqual(statuses, [200, 409]);
  const { rows } = await pool.query('SELECT count(*)::int AS n FROM notifications');
  assert.equal(rows[0].n, ROWS.length, 'one notification per application');
});
