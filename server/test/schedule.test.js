// 05-schedule: GET, generate and Save Changes (PATCH). R5 (draft schedule follows the brief) and R6 (every change is checked again).
// Each test starts from a fresh seed: A01–A08 Shortlisted, A09–A11 Rejected, A12 and A13 Pending Review.
import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { pool } from '../src/db.js';
import { seed } from '../src/seed.js';
import { startTestServer, login, send } from './helpers.js';

const PATH = '/api/campaigns/sab-2026/schedule';
const PARAMS = { date: '2026-11-07', start: '09:00', end: '12:00', slotMinutes: 20 };
const at = (hhmm) => `2026-11-07T${hhmm}:00+07:00`;
const overlaps = (a, b) => Date.parse(a.start) < Date.parse(b.end) && Date.parse(b.start) < Date.parse(a.end);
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

const generate = (body = PARAMS) => send(srv, 'POST', `${PATH}/generate`, { token: exec, body });
const patch = (rows) => send(srv, 'PATCH', PATH, { token: exec, body: { rows } });
const rowOf = (schedule, id) => schedule.rows.find((r) => r.applicationId === id);
const placed = (schedule) => schedule.rows.filter((r) => r.start);

async function applicantOf() {
  const { rows } = await db("SELECT id, applicant_id FROM applications WHERE campaign_id = 'sab-2026'");
  return Object.fromEntries(rows.map((r) => [r.id, r.applicant_id]));
}

test('GET before any generation returns status none; an applicant is refused', async () => {
  const res = await send(srv, 'GET', PATH, { token: exec });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, {
    schedule: { campaignId: 'sab-2026', status: 'none', params: null, rows: [], confirmedAt: null },
  });
  const applicant = await send(srv, 'GET', PATH, { token: await login(srv, 'studentA') });
  assert.equal(applicant.status, 403);
  assert.equal((await send(srv, 'GET', PATH)).status, 401);
  assert.equal((await send(srv, 'GET', '/api/campaigns/nope/schedule', { token: exec })).status, 404);
});

test('R5 only shortlisted applications are scheduled', async () => {
  const first = await generate();
  assert.equal(first.status, 201);
  assert.equal(first.body.schedule.status, 'draft');
  assert.deepEqual(first.body.schedule.params, PARAMS);
  assert.deepEqual(first.body.schedule.rows.map((r) => r.applicationId).sort(), [
    'A01',
    'A02',
    'A03',
    'A04',
    'A05',
    'A06',
    'A07',
    'A08',
  ]);

  // Shortlisting A12 (as 04 does) adds exactly its row; the draft is the one in 05-schedule.md.
  await db("UPDATE applications SET status = 'shortlisted' WHERE id = 'A12'");
  const second = await generate();
  assert.equal(second.status, 201);
  const compact = second.body.schedule.rows.map((r) => [
    r.applicationId,
    r.status,
    r.start?.slice(11, 16) ?? null,
    r.interviewerId,
    r.roomId,
  ]);
  assert.deepEqual(compact, [
    ['A03', 'proposed', '09:00', 'u-int-content', 'r-a'],
    ['A04', 'proposed', '09:00', 'u-int-events', 'r-b'],
    ['A05', 'proposed', '09:00', 'u-int-comms', 'r-c'],
    ['A01', 'proposed', '09:20', 'u-int-content', 'r-b'],
    ['A06', 'proposed', '09:20', 'u-int-events', 'r-a'],
    ['A02', 'proposed', '09:40', 'u-int-comms', 'r-a'],
    ['A07', 'proposed', '09:40', 'u-int-content', 'r-b'],
    ['A12', 'proposed', '09:40', 'u-int-events', 'r-c'],
    ['A08', 'unassigned', null, null, null],
  ]);
  assert.deepEqual(rowOf(second.body.schedule, 'A03'), {
    interviewId: 'I-A03',
    applicationId: 'A03',
    applicantName: 'Lê Thu Hà',
    positionId: 'p-content',
    positionTitle: 'Content Team Specialist',
    status: 'proposed',
    start: at('09:00'),
    end: at('09:20'),
    interviewerId: 'u-int-content',
    interviewerName: 'Ngô Thanh Tâm',
    roomId: 'r-a',
    roomName: 'Room A (Media Lab)',
    reason: null,
  });
  // The draft is stored: GET returns the same schedule.
  assert.deepEqual((await send(srv, 'GET', PATH, { token: exec })).body, second.body);
});

test('R5 an interviewer from another position is never assigned', async () => {
  // The Content interviewer has no free time; Comms and Events interviewers still do.
  await db("DELETE FROM interviewer_availability WHERE user_id = 'u-int-content'");
  const { body, status } = await generate();
  assert.equal(status, 201);
  for (const id of ['A01', 'A03', 'A07']) {
    const row = rowOf(body.schedule, id);
    assert.equal(row.status, 'unassigned', `${id} must not borrow another position's interviewer`);
    assert.equal(row.interviewerId, null);
  }
  const { rows: covers } = await db('SELECT user_id, position_id FROM interviewer_positions');
  for (const row of placed(body.schedule)) {
    assert.ok(covers.some((c) => c.user_id === row.interviewerId && c.position_id === row.positionId));
  }
  assert.equal(rowOf(body.schedule, 'A05').status, 'proposed', 'other positions are still scheduled');
});

test('R5 one room never holds two interviews at once', async () => {
  await db("DELETE FROM campaign_rooms WHERE campaign_id = 'sab-2026' AND room_id <> 'r-a'");
  const { body, status } = await generate();
  assert.equal(status, 201);
  const rows = placed(body.schedule);
  assert.ok(rows.length >= 5, 'one room still holds one interview per slot');
  for (const a of rows) {
    assert.equal(a.roomId, 'r-a');
    for (const b of rows)
      if (a !== b) assert.ok(!overlaps(a, b), `${a.applicationId} and ${b.applicationId} share r-a`);
  }
  assert.ok(
    body.schedule.rows.every((r) => r.status !== 'conflict'),
    'generation never creates a conflict',
  );
});

test('R5 a student never has two overlapping interviews', async () => {
  // Student A applied twice (A01, A02) and now chooses only 09:20–09:40 for both.
  await db("DELETE FROM application_windows WHERE application_id IN ('A01', 'A02') AND window_id <> 'w-0920'");
  const { body } = await generate();
  const who = await applicantOf();
  const rows = placed(body.schedule);
  for (const a of rows) {
    for (const b of rows) {
      if (a !== b && who[a.applicationId] === who[b.applicationId]) assert.ok(!overlaps(a, b));
    }
  }
  const pair = ['A01', 'A02'].map((id) => rowOf(body.schedule, id).status).sort();
  assert.deepEqual(pair, ['proposed', 'unassigned']);
});

test('R5 an application that cannot be placed is Unassigned with a reason', async () => {
  const { body } = await generate();
  assert.deepEqual(rowOf(body.schedule, 'A08'), {
    interviewId: 'I-A08',
    applicationId: 'A08',
    applicantName: 'Hoàng Thảo Vy',
    positionId: 'p-events',
    positionTitle: 'Event Operations Coordinator',
    status: 'unassigned',
    start: null,
    end: null,
    interviewerId: null,
    interviewerName: null,
    roomId: null,
    roomName: null,
    reason: 'No Event Operations interviewer is free in the windows Hoàng Thảo Vy chose (11:00–12:00).',
  });
  assert.equal(body.schedule.rows.at(-1).applicationId, 'A08', 'Unassigned rows come last');
});

test('generate refuses impossible values and a campaign with nothing Shortlisted', async () => {
  const bad = await generate({ date: '2026-11-08', start: '12:00', end: '09:00', slotMinutes: 25 });
  assert.equal(bad.status, 400);
  assert.deepEqual(Object.keys(bad.body.error.fields).sort(), ['date', 'end', 'slotMinutes']);
  const wrongLength = await generate({ ...PARAMS, slotMinutes: 30 });
  assert.equal(wrongLength.status, 400);
  assert.ok(wrongLength.body.error.fields.slotMinutes);

  await db("UPDATE applications SET status = 'submitted' WHERE status = 'shortlisted'");
  const none = await generate();
  assert.equal(none.status, 409);
  assert.equal(none.body.error.message, 'No application is Shortlisted, so there are no interviews to schedule.');
  assert.equal((await send(srv, 'GET', PATH, { token: exec })).body.schedule.status, 'none');
});

test('R6 moving A01 and A02 to 09:00–09:20 makes both Conflict naming each other', async () => {
  await generate();
  const res = await patch([
    { applicationId: 'A01', start: at('09:00'), interviewerId: 'u-int-content', roomId: 'r-b' },
    { applicationId: 'A02', start: at('09:00'), interviewerId: 'u-int-comms', roomId: 'r-c' },
  ]);
  assert.equal(res.status, 200);
  const a01 = rowOf(res.body.schedule, 'A01');
  const a02 = rowOf(res.body.schedule, 'A02');
  assert.equal(a01.status, 'conflict');
  assert.equal(a02.status, 'conflict');
  assert.match(a01.reason, /I-A02 \(A02, 09:00–09:20\): same applicant Nguyễn Hoài An/);
  assert.match(a02.reason, /I-A01 \(A01, 09:00–09:20\): same applicant Nguyễn Hoài An/);

  // Resolve: every row is checked again, so both go back to Proposed.
  const fixed = await patch([
    { applicationId: 'A01', start: at('09:20'), interviewerId: 'u-int-content', roomId: 'r-b' },
    { applicationId: 'A02', start: at('09:40'), interviewerId: 'u-int-comms', roomId: 'r-a' },
  ]);
  assert.equal(fixed.status, 200);
  assert.equal(rowOf(fixed.body.schedule, 'A01').status, 'proposed');
  assert.equal(rowOf(fixed.body.schedule, 'A02').status, 'proposed');
  assert.equal(rowOf(fixed.body.schedule, 'A01').reason, null);
  assert.equal(rowOf(fixed.body.schedule, 'A03').status, 'proposed');
});

test('R6 one interviewer twice at once is a Conflict', async () => {
  await generate();
  const res = await patch([
    { applicationId: 'A03', start: at('10:00'), interviewerId: 'u-int-content', roomId: 'r-a' },
    { applicationId: 'A07', start: at('10:00'), interviewerId: 'u-int-content', roomId: 'r-b' },
  ]);
  assert.equal(res.status, 200);
  const a03 = rowOf(res.body.schedule, 'A03');
  const a07 = rowOf(res.body.schedule, 'A07');
  assert.equal(a03.status, 'conflict');
  assert.equal(a07.status, 'conflict');
  assert.equal(a03.reason, 'Overlaps I-A07 (A07, 10:00–10:20): same interviewer Ngô Thanh Tâm.');
  assert.equal(a07.reason, 'Overlaps I-A03 (A03, 10:00–10:20): same interviewer Ngô Thanh Tâm.');
  assert.equal(rowOf(res.body.schedule, 'A01').status, 'proposed');
});

test('R6 one room twice at once is a Conflict', async () => {
  await generate();
  const res = await patch([
    { applicationId: 'A03', start: at('10:00'), interviewerId: 'u-int-content', roomId: 'r-a' },
    { applicationId: 'A04', start: at('10:00'), interviewerId: 'u-int-events', roomId: 'r-a' },
  ]);
  assert.equal(res.status, 200);
  assert.equal(
    rowOf(res.body.schedule, 'A03').reason,
    'Overlaps I-A04 (A04, 10:00–10:20): same room Room A (Media Lab).',
  );
  assert.equal(
    rowOf(res.body.schedule, 'A04').reason,
    'Overlaps I-A03 (A03, 10:00–10:20): same room Room A (Media Lab).',
  );
  assert.equal(rowOf(res.body.schedule, 'A04').status, 'conflict');
  // Stored, not only answered.
  const again = await send(srv, 'GET', PATH, { token: exec });
  assert.equal(rowOf(again.body.schedule, 'A03').status, 'conflict');
});

test('Save Changes refuses a slot that does not fit and changes nothing', async () => {
  const { body: generated } = await generate();
  const res = await patch([
    { applicationId: 'A08', start: at('11:00'), interviewerId: 'u-int-events', roomId: 'r-a' },
    { applicationId: 'A01', start: at('11:00'), interviewerId: 'u-int-comms', roomId: 'r-z' },
  ]);
  assert.equal(res.status, 400);
  assert.equal(res.body.error.fields['rows[0].interviewerId'], 'Phạm Minh Đức is not available 11:00–11:20.');
  assert.equal(res.body.error.fields['rows[1].start'], 'Nguyễn Hoài An did not choose 11:00–11:20.');
  assert.ok(res.body.error.fields['rows[1].interviewerId']);
  assert.ok(res.body.error.fields['rows[1].roomId']);
  assert.deepEqual((await send(srv, 'GET', PATH, { token: exec })).body, generated);

  const empty = await patch([]);
  assert.equal(empty.status, 400);
  const ok = await patch([{ applicationId: 'A01', start: at('10:00'), interviewerId: 'u-int-content', roomId: 'r-c' }]);
  assert.equal(ok.status, 200);
});

test('Save Changes refuses the same application twice and changes nothing (X2 finding 1)', async () => {
  const { body: generated } = await generate();
  const row = { applicationId: 'A01', start: at('10:00'), interviewerId: 'u-int-content', roomId: 'r-c' };
  const res = await patch([row, { ...row, roomId: 'r-b' }]);
  assert.equal(res.status, 400);
  assert.deepEqual(Object.keys(res.body.error.fields), ['rows[1].applicationId']);
  assert.equal(res.body.error.fields['rows[1].applicationId'], 'A01 is already in rows[0].');
  assert.deepEqual((await send(srv, 'GET', PATH, { token: exec })).body, generated);
});

test('Save Changes before any draft returns 409', async () => {
  const res = await patch([
    { applicationId: 'A01', start: at('09:00'), interviewerId: 'u-int-content', roomId: 'r-a' },
  ]);
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'CONFLICT');
});

// Waits until some session of this database waits on a row lock, so the race below is reproduced, not hoped for.
async function untilSomeoneWaitsOnALock() {
  for (let i = 0; i < 100; i++) {
    const { rows } = await db(
      "SELECT count(*)::int AS n FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock'",
    );
    if (rows[0].n > 0) return;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  assert.fail('generate never waited for the schedule lock');
}

test('R5 generate waits for a setup save in progress, then checks the current slot length', async () => {
  // A setup save (03) holds the schedule row, as assertNotConfirmed does, and changes the slot length to 30.
  const setup = await pool.connect();
  let res;
  try {
    await setup.query('BEGIN');
    await setup.query("SELECT status FROM schedules WHERE campaign_id = 'sab-2026' FOR SHARE");
    const pending = generate(); // still asks for 20 minutes
    await untilSomeoneWaitsOnALock();
    await setup.query("UPDATE campaigns SET slot_minutes = 30 WHERE id = 'sab-2026'");
    await setup.query('COMMIT');
    res = await pending;
  } finally {
    setup.release();
  }
  assert.equal(res.status, 400);
  assert.equal(res.body.error.fields.slotMinutes, 'The interview setup uses 30 minutes.');
  assert.equal((await send(srv, 'GET', PATH, { token: exec })).body.schedule.status, 'none');

  // Control: a request for the current 30 minutes is generated against that setup. The 20-minute windows
  // are too short for it, so every row is Unassigned with that reason.
  const ok = await generate({ ...PARAMS, slotMinutes: 30 });
  assert.equal(ok.status, 201);
  assert.deepEqual(ok.body.schedule.params, { ...PARAMS, slotMinutes: 30 });
  assert.ok(ok.body.schedule.rows.length > 0);
  for (const row of ok.body.schedule.rows) {
    assert.equal(row.status, 'unassigned');
    assert.match(row.reason, /long enough for a 30-minute interview/);
  }
});
