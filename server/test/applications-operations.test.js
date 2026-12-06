import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { config } from '../src/config.js';
import { pool } from '../src/db.js';
import { seed } from '../src/seed.js';
import { startTestServer, login, send, authHeader } from './helpers.js';
let srv, executive, student;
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
async function snapshot() {
  const files = [];
  for (const name of (await readdir(config.uploadDir)).sort())
    files.push({
      name,
      sha: createHash('sha256')
        .update(await readFile(join(config.uploadDir, name)))
        .digest('hex'),
    });
  return {
    applications: (await pool.query('SELECT * FROM applications ORDER BY id')).rows,
    windows: (await pool.query('SELECT * FROM application_windows ORDER BY application_id,window_id')).rows,
    files,
  };
}
async function submit() {
  const body = new FormData();
  for (const [key, value] of Object.entries({
    campaignId: 'sab-2026',
    positionId: 'p-events',
    email: 'studenta@clubflow.test',
    phone: '0901 234 501',
    statement: 'Help organize events.',
    windowIds: JSON.stringify(['w-0900', 'w-0920', 'w-0940']),
  }))
    body.append(key, value);
  body.append(
    'cv',
    new Blob([await readFile(new URL('../../mock/data/cv.pdf', import.meta.url))], { type: 'application/pdf' }),
    'synthetic.pdf',
  );
  const response = await fetch(srv.url + '/api/applications', { method: 'POST', headers: authHeader(student), body });
  return { status: response.status, body: await response.json() };
}
test('Applications statistics, search and pagination use the same filtered relation', async () => {
  const stats = await send(srv, 'GET', '/api/applications/statistics?campaignId=sab-2026&q=nguyen%20hoai%20an', {
    token: executive,
  });
  assert.equal(stats.status, 200);
  assert.deepEqual(stats.body, {
    totalApplications: 2,
    totalApplicants: 1,
    byStatus: { submitted: 0, shortlisted: 2, rejected: 0 },
  });
  const list = await send(srv, 'GET', '/api/applications?campaignId=sab-2026&q=nguyen%20hoai%20an&pageSize=1&page=99', {
    token: executive,
  });
  assert.equal(list.status, 200);
  assert.deepEqual(list.body.applications, []);
  assert.deepEqual(list.body.pagination, { page: 99, pageSize: 1, totalItems: 2, totalPages: 2 });
  const literal = await send(
    srv,
    'GET',
    '/api/applications?campaignId=sab-2026&q=' + encodeURIComponent("' OR '1'='1"),
    { token: executive },
  );
  assert.equal(literal.status, 200);
  assert.equal(literal.body.pagination.totalItems, 0);
});
test('Applications query keys and sort values are validated before use', async () => {
  for (const url of [
    '/api/applications?campaignId=sab-2026&sortBy=__proto__',
    '/api/applications?campaignId=sab-2026&campaignId=sab-2026',
    '/api/applications/statistics?campaignId=sab-2026&page=1',
    '/api/applications/export.csv?campaignId=sab-2026&page=1',
  ])
    assert.equal((await send(srv, 'GET', url, { token: executive })).status, 400);
  assert.equal((await send(srv, 'GET', '/api/applications?q=An', { token: student })).status, 400);
});

test('Applications query length counts code points before accent normalization', async () => {
  const base = '/api/applications?campaignId=sab-2026&q=';
  assert.equal((await send(srv, 'GET', base + 'An', { token: executive })).status, 200);
  const response = await send(srv, 'GET', base + encodeURIComponent('a' + '\u0301'.repeat(100)), { token: executive });
  assert.equal(response.status, 400);
  assert.equal(typeof response.body.error.fields.q, 'string');
});
test('Applications PDF transport checks ownership and the actual Confirmed assignment', async () => {
  const cv = await fetch(srv.url + '/api/applications/A01/cv', { headers: authHeader(student) });
  assert.equal(cv.status, 200);
  assert.equal(cv.headers.get('content-type'), 'application/pdf');
  assert.equal(cv.headers.get('cache-control'), 'private, no-store');
  assert.equal(cv.headers.get('content-disposition'), 'inline; filename="cv.pdf"');
  const bytes = Buffer.from(await cv.arrayBuffer());
  assert.equal(bytes.length, 695);
  assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
  assert.equal((await send(srv, 'GET', '/api/applications/A01/cv')).status, 401);
  assert.equal(
    (await send(srv, 'GET', '/api/applications/A01/cv', { token: await login(srv, 'studentB') })).status,
    403,
  );
  const assigned = await login(srv, 'int-content');
  assert.equal((await send(srv, 'GET', '/api/applications/A01/cv', { token: assigned })).status, 403);
  await pool.query('UPDATE schedules SET status=$1,confirmed_at=$2 WHERE campaign_id=$3', [
    'confirmed',
    config.appToday,
    'sab-2026',
  ]);
  await pool.query(
    'INSERT INTO interviews(id,campaign_id,application_id,status,starts_at,ends_at,interviewer_id,room_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8)',
    [
      'I-A01',
      'sab-2026',
      'A01',
      'proposed',
      '2026-11-07T09:20:00+07:00',
      '2026-11-07T09:40:00+07:00',
      'u-int-content',
      'r-b',
    ],
  );
  assert.equal((await send(srv, 'GET', '/api/applications/A01/cv', { token: assigned })).status, 200);
  assert.equal((await send(srv, 'GET', '/api/applications/A03/cv', { token: assigned })).status, 403);
  assert.equal(
    (await send(srv, 'GET', '/api/applications/A01/cv', { token: await login(srv, 'int-comms') })).status,
    403,
  );
});
test('Applications CSV is scoped, byte-checked and formula-safe without private columns', async () => {
  await pool.query('UPDATE applications SET email=$2 WHERE id=$1', ['A01', ' =SUM(1,2)']);
  const response = await fetch(srv.url + '/api/applications/export.csv?campaignId=sab-2026&q=A01', {
    headers: authHeader(executive),
  });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^text\/csv; charset=utf-8$/i);
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.deepEqual([...bytes.subarray(0, 3)], [239, 187, 191]);
  const text = bytes.toString('utf8');
  assert.ok(text.includes('"\' =SUM(1,2)"'));
  assert.ok(text.endsWith('\r\n'));
  assert.ok(!text.includes('Check portfolio'));
  assert.ok(!text.includes('"note"'));
  assert.ok(!text.includes('"statement"'));
  assert.equal(text.split('\r\n').length, 3);
});
test('Applications concurrent duplicate submissions commit only one file and availability set', async () => {
  const before = await snapshot();
  const responses = await Promise.all([submit(), submit()]);
  assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409]);
  const id = responses.find((r) => r.status === 201).body.application.id;
  assert.equal(
    responses.find((r) => r.status === 409).body.error.message,
    `You already applied for this position (${id}).`,
  );
  const after = await snapshot();
  assert.equal(after.applications.length, before.applications.length + 1);
  assert.equal(after.windows.length, before.windows.length + 3);
  assert.equal(after.files.length, before.files.length + 1);
});
test('Applications roll back a failure after CV storage and remove the new file', async () => {
  const before = await snapshot();
  const connect = pool.connect;
  let injected = 0;
  pool.connect = async function (...args) {
    const client = await connect.apply(this, args);
    return {
      query: async (sql, values) => {
        if (typeof sql === 'string' && sql.startsWith('INSERT INTO application_windows')) {
          injected++;
          assert.equal((await readdir(config.uploadDir)).length, before.files.length + 1);
          throw new Error('Synthetic isolated database write failure.');
        }
        return client.query(sql, values);
      },
      release: () => client.release(),
    };
  };
  let response;
  try {
    response = await submit();
  } finally {
    pool.connect = connect;
  }
  assert.equal(response.status, 500);
  assert.equal(injected, 1, 'The failure must occur after storage, not at an earlier unrelated guard');
  assert.deepEqual(await snapshot(), before);
});
