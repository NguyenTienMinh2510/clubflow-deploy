// The shared foundation (#115): seed, error shape, auth middleware, test helper.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { join } from 'node:path';
import { config } from '../src/config.js';
import { pool } from '../src/db.js';
import { SEED_CV, seed } from '../src/seed.js';
import { startTestServer, login, send } from './helpers.js';

const TABLES = [
  'users',
  'campaigns',
  'positions',
  'interview_windows',
  'rooms',
  'campaign_rooms',
  'interviewer_positions',
  'interviewer_availability',
  'applications',
  'application_windows',
  'schedules',
  'interviews',
  'assessments',
  'results',
  'result_decisions',
  'notifications',
];
// Table names come from the constant above, never from input.
const counts = async () =>
  Object.fromEntries(
    await Promise.all(
      TABLES.map(async (t) => [t, (await pool.query(`SELECT count(*)::int AS n FROM ${t}`)).rows[0].n]),
    ),
  );

let srv;
before(async () => {
  srv = await startTestServer();
});
after(() => srv.close());

test('seed run twice gives the same state', async () => {
  const first = await counts();
  await pool.query('UPDATE applications SET note = $1 WHERE id = $2', ['changed by a test', 'A02']);
  await seed();
  assert.deepEqual(await counts(), first);
  const { rows } = await pool.query('SELECT note FROM applications WHERE id = $1', ['A02']);
  assert.equal(rows[0].note, '');
});

test('seed records the real size of the shared CV file on every application (#104)', async () => {
  const size = statSync(join(config.uploadDir, SEED_CV)).size;
  const { rows } = await pool.query('SELECT DISTINCT cv_size_bytes FROM applications');
  assert.deepEqual(
    rows.map((r) => r.cv_size_bytes),
    [size],
  );
});

test('seed has the demo accounts, A01–A13, the A01 note and an explicit room selection', async () => {
  const c = await counts();
  assert.equal(c.applications, 13);
  assert.equal(c.campaign_rooms, 3);
  const { rows: users } = await pool.query('SELECT id FROM users WHERE password_hash IS NOT NULL ORDER BY id');
  assert.deepEqual(
    users.map((u) => u.id),
    ['u-exec', 'u-int-comms', 'u-int-content', 'u-int-events', 'u-studenta', 'u-studentb'],
  );
  // A01 gets the PA#4 note; A12 keeps the note it already had in mock/data.
  const { rows: notes } = await pool.query("SELECT id, note FROM applications WHERE note <> '' ORDER BY id");
  assert.deepEqual(
    notes.map((n) => n.id),
    ['A01', 'A12'],
  );
  assert.equal(notes[0].note, 'Check portfolio examples at interview.');
  const { rows: b } = await pool.query(
    "SELECT id, position_id, status FROM applications WHERE applicant_id = 'u-studentb'",
  );
  assert.deepEqual(b, [{ id: 'A13', position_id: 'p-events', status: 'submitted' }]);
});

test('passwords are stored as bcrypt hashes, never as text', async () => {
  const { rows } = await pool.query('SELECT password_hash FROM users WHERE password_hash IS NOT NULL');
  for (const r of rows) assert.match(r.password_hash, /^\$2[aby]\$10\$/);
});

test('an unknown /api path answers 404 in the error shape', async () => {
  const res = await send(srv, 'GET', '/api/no-such-thing');
  assert.equal(res.status, 404);
  assert.equal(res.body.error.code, 'NOT_FOUND');
  assert.equal(typeof res.body.error.message, 'string');
});

// The contracts (02, 03, 04, 06) and the mock answer with these exact messages.
test('a malformed JSON body answers 400 with the contract message, not 500', async () => {
  const res = await send(srv, 'POST', '/api/no-such-thing', { body: '{"broken": ' });
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, {
    error: { code: 'VALIDATION_ERROR', message: 'The body is not valid JSON.', fields: {} },
  });
});

test('a NUL character in a value answers 400, not 500 (X2 finding 2)', async () => {
  const exec = await login(srv, 'exec');
  const answers = [
    await send(srv, 'POST', '/api/auth/login', { body: { email: 'a\u0000b@clubflow.test', password: 'x' } }),
    await send(srv, 'GET', '/api/campaigns/sab%002026'),
    await send(srv, 'GET', '/api/campaigns/sab%002026/schedule', { token: exec }),
    await send(srv, 'GET', '/api/campaigns/sab%002026/results', { token: exec }),
  ];
  for (const res of answers) {
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  }
});

test('no token answers 401 and a wrong role 403 with the contract messages', async () => {
  const path = '/api/campaigns/sab-2026/schedule';
  const none = await send(srv, 'GET', path);
  assert.equal(none.status, 401);
  assert.deepEqual(none.body, { error: { code: 'UNAUTHENTICATED', message: 'Sign in first.' } });
  const applicant = await send(srv, 'GET', path, { token: await login(srv, 'studentA') });
  assert.equal(applicant.status, 403);
  assert.deepEqual(applicant.body, { error: { code: 'FORBIDDEN', message: 'Your role may not do this.' } });
});

test('the test helper token carries the seeded role', async () => {
  const token = await login(srv, 'exec');
  const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
  assert.equal(payload.sub, 'u-exec');
  assert.equal(payload.role, 'executive');
  assert.ok(payload.exp - payload.iat <= 24 * 3600);
});
