// Contract 03 over real HTTP. State is reset for each test; no response stubs.
import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { pool } from '../src/db.js';
import { seed } from '../src/seed.js';
import { startTestServer, login, send } from './helpers.js';
const path = '/api/executive/campaigns/sab-2026';
const setupPath = path + '/interview-setup';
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
const writeBody = (s) =>
  Object.fromEntries(
    ['interviewDate', 'interviewWindows', 'slotMinutes', 'roomIds', 'assignments'].map((k) => [
      k,
      structuredClone(s[k]),
    ]),
  );
async function read() {
  const r = await send(srv, 'GET', setupPath, { token });
  assert.equal(r.status, 200, 'setup read must exist');
  return r.body.setup;
}
const save = (body) => send(srv, 'PUT', setupPath, { token, body });

test('setup persists an explicit empty room selection while retaining the catalogue', async () => {
  const old = await read();
  const rooms = await send(srv, 'GET', path + '/rooms', { token });
  const saved = await save({ ...writeBody(old), roomIds: [] });
  assert.equal(saved.status, 200);
  assert.deepEqual(saved.body.setup.roomIds, []);
  assert.deepEqual((await read()).roomIds, []);
  assert.equal((await pool.query('SELECT * FROM campaign_rooms WHERE campaign_id=$1', ['sab-2026'])).rowCount, 0);
  assert.deepEqual((await send(srv, 'GET', path + '/rooms', { token })).body, rooms.body);
  assert.equal(rooms.body.rooms.length, 3);
  assert.equal((await save(writeBody(old))).status, 200, 'restoring a real selection is a valid control');
});

test('setup validation reports indexed errors and keeps all canonical state', async () => {
  const old = await read();
  const invalid = writeBody(old);
  invalid.slotMinutes = 25;
  invalid.roomIds = ['no-room'];
  invalid.assignments[0].interviewerId = 'u-studenta';
  const bad = await save(invalid);
  const after = await read();
  const control = await save(writeBody(old));
  assert.equal(bad.status, 400);
  assert.equal(bad.body.error.code, 'VALIDATION_ERROR');
  for (const field of ['slotMinutes', 'roomIds[0]', 'assignments[0].interviewerId'])
    assert.equal(typeof bad.body.error.fields[field], 'string');
  assert.deepEqual(after, old);
  assert.equal(control.status, 200);
});

test('setup accepts a new position only after publication and rejects draft-only IDs', async () => {
  const old = await read();
  const pub = await send(srv, 'GET', '/api/campaigns/sab-2026');
  assert.equal(pub.status, 200);
  const body = Object.fromEntries(
    [
      'club',
      'name',
      'description',
      'instructions',
      'opensAt',
      'closesAt',
      'interviewDate',
      'interviewWindows',
      'positions',
    ].map((k) => [k, structuredClone(pub.body.campaign[k])]),
  );
  body.positions.push({
    title: 'New setup role',
    department: 'Demo',
    quota: 1,
    description: 'Demo role',
    requirements: 'Demo requirements',
  });
  const draft = await send(srv, 'PUT', path + '/draft', { token, body });
  assert.equal(draft.status, 200);
  const id = draft.body.campaign.positions.at(-1).id;
  const changed = writeBody(old);
  const interviewer = changed.assignments[0].interviewerId;
  changed.assignments[0].positionIds = [id];
  const rejected = await save(changed);
  assert.equal(rejected.status, 400);
  assert.equal(typeof rejected.body.error.fields['assignments[0].positionIds[0]'], 'string');
  assert.deepEqual(await read(), old);
  body.positions = draft.body.campaign.positions;
  assert.equal((await send(srv, 'POST', path + '/publish', { token, body })).status, 200);
  const accepted = await save(changed);
  assert.equal(accepted.status, 200);
  assert.deepEqual(accepted.body.setup.assignments.find((a) => a.interviewerId === interviewer).positionIds, [id]);
});

test('setup refuses valid date/window changes after applications without partial mutation', async () => {
  const old = await read();
  const changed = writeBody(old);
  changed.interviewDate = '2026-11-08';
  changed.interviewWindows = changed.interviewWindows.map((w) => ({
    ...w,
    start: new Date(Date.parse(w.start) + 86400000).toISOString(),
    end: new Date(Date.parse(w.end) + 86400000).toISOString(),
  }));
  // Move interviewer availability too: the request must be structurally valid before
  // the existing-application lock is tested. Keep the 409/state/control assertions.
  changed.assignments = changed.assignments.map((assignment) => ({
    ...assignment,
    availability: assignment.availability.map((range) => ({
      start: new Date(Date.parse(range.start) + 86400000).toISOString(),
      end: new Date(Date.parse(range.end) + 86400000).toISOString(),
    })),
  }));
  const bad = await save(changed);
  const after = await read();
  const control = await save(writeBody(old));
  assert.equal(bad.status, 409);
  assert.equal(bad.body.error.code, 'CONFLICT');
  assert.equal(bad.body.error.fields, undefined);
  assert.deepEqual(after, old);
  assert.equal(control.status, 200);
});

test('setup can clear all qualifications and availability without deleting interviewer accounts', async () => {
  const old = await read();
  const res = await save({ ...writeBody(old), assignments: [] });
  assert.equal(res.status, 200);
  assert.deepEqual((await read()).assignments, []);
  const catalogue = await send(srv, 'GET', path + '/interviewers', { token });
  assert.equal(catalogue.status, 200);
  assert.equal(catalogue.body.interviewers.length, 3);
  for (const user of catalogue.body.interviewers) {
    assert.deepEqual(user.positionIds, []);
    assert.deepEqual(user.availability, []);
    assert.equal(user.password, undefined);
    assert.equal(user.password_hash, undefined);
  }
  assert.equal((await save(writeBody(old))).status, 200);
});
