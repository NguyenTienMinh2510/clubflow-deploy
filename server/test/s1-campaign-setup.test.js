// S1 additional coverage for the existing parameterized 02/03 queries.
import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { pool } from '../src/db.js';
import { seed } from '../src/seed.js';
import { startTestServer, login, send } from './helpers.js';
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

test('S1 injected campaign identifiers stay literal data and cannot select another campaign', async () => {
  const before = (await pool.query('SELECT id FROM campaigns ORDER BY id')).rows;
  for (const path of [
    '/api/campaigns/sab-2026',
    '/api/executive/campaigns/sab-2026',
    '/api/executive/campaigns/sab-2026/interview-setup',
  ])
    assert.equal((await send(srv, 'GET', path, { token })).status, 200, 'real routes must succeed as controls');
  const injection = "' OR '1'='1";
  const injected = await send(srv, 'GET', '/api/campaigns/' + encodeURIComponent(injection));
  // Assertion authored by Pham Nhut Anh in chat on 2026-12-03; copied verbatim by Codex.
  assert.equal(injected.status, 404);
  assert.equal(injected.body.error.code, 'NOT_FOUND');
  for (const value of [injection, "sab-2026' OR '1'='1", "sab-2026'; DROP TABLE campaigns; --"]) {
    const id = encodeURIComponent(value);
    for (const path of [
      `/api/executive/campaigns/${id}`,
      `/api/executive/campaigns/${id}/interview-setup`,
      `/api/executive/campaigns/${id}/rooms`,
      `/api/executive/campaigns/${id}/interviewers`,
    ]) {
      const r = await send(srv, 'GET', path, { token });
      assert.equal(r.status, 404);
      assert.equal(r.body.error.code, 'NOT_FOUND');
    }
  }
  assert.deepEqual((await pool.query('SELECT id FROM campaigns ORDER BY id')).rows, before);
  assert.equal((await send(srv, 'GET', '/api/campaigns/sab-2026')).status, 200);
});

test('S1 campaign text with SQL syntax is stored as text without changing the public record', async () => {
  const path = '/api/executive/campaigns/sab-2026';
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
  assert.equal(
    (await send(srv, 'PUT', path + '/draft', { token, body })).status,
    200,
    'ordinary save is a valid control',
  );
  body.name = "SAB' OR '1'='1";
  const saved = await send(srv, 'PUT', path + '/draft', { token, body });
  assert.equal(saved.status, 200);
  assert.equal(saved.body.campaign.name, body.name);
  const stored = await pool.query("SELECT name,working_draft->>'name' AS draft_name FROM campaigns WHERE id=$1", [
    'sab-2026',
  ]);
  assert.equal(stored.rows[0].draft_name, body.name);
  assert.equal(stored.rows[0].name, pub.body.campaign.name);
  assert.equal((await pool.query('SELECT count(*)::int AS n FROM campaigns')).rows[0].n, 1);
  assert.deepEqual((await send(srv, 'GET', '/api/campaigns/sab-2026')).body, pub.body);
});
