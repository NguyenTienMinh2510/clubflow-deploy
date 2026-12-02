// Contract 02 state boundaries, in addition to the original written-first R1 tests.
import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import { seed } from '../src/seed.js';
import { pool } from '../src/db.js';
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
const path = '/api/executive/campaigns/sab-2026';
const publicPath = '/api/campaigns/sab-2026';
const bodyOf = (c) =>
  Object.fromEntries(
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
    ].map((key) => [key, structuredClone(c[key])]),
  );
async function form() {
  const r = await send(srv, 'GET', path, { token });
  assert.equal(r.status, 200);
  return bodyOf(r.body.campaign);
}

test('campaign draft and preview keep the public version unchanged', async () => {
  const publicBefore = await send(srv, 'GET', publicPath);
  const body = { ...(await form()), name: 'Saved privately' };
  const saved = await send(srv, 'PUT', `${path}/draft`, { token, body });
  assert.equal(saved.status, 200);
  const previewBody = { ...body, name: 'Preview only' };
  previewBody.positions.push({
    title: 'Preview role',
    department: 'Demo',
    quota: 1,
    description: 'Demo',
    requirements: 'Demo',
  });
  const preview = await send(srv, 'POST', `${path}/preview`, { token, body: previewBody });
  assert.equal(preview.status, 200);
  assert.equal(preview.body.campaign.name, 'Preview only');
  assert.equal(preview.body.campaign.status, 'draft');
  assert.equal(preview.body.campaign.acceptingApplications, false);
  assert.equal(preview.body.campaign.positions.at(-1).id, undefined, 'preview cannot allocate persistent IDs');
  assert.deepEqual((await send(srv, 'GET', path, { token })).body, saved.body);
  assert.deepEqual((await send(srv, 'GET', publicPath)).body, publicBefore.body);
});

test('saved working draft and its position IDs survive a separate Node server process', async () => {
  const body = { ...(await form()), name: 'Persisted across restart' };
  body.positions.push({ title: 'Saved role', department: 'Demo', quota: null, description: '', requirements: '' });
  const saved = await send(srv, 'PUT', `${path}/draft`, { token, body });
  assert.equal(saved.status, 200);
  const id = saved.body.campaign.positions.at(-1).id;
  assert.equal(typeof id, 'string');
  const stored = await pool.query('SELECT working_draft FROM campaigns WHERE id=$1', ['sab-2026']);
  assert.equal(stored.rows[0].working_draft.positions.at(-1).id, id);
  const socket = createServer();
  await new Promise((resolve) => socket.listen(0, '127.0.0.1', resolve));
  const port = socket.address().port;
  await new Promise((resolve) => socket.close(resolve));
  const child = spawn(process.execPath, ['src/server.js'], {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    env: { ...process.env, PORT: String(port) },
    stdio: 'ignore',
    windowsHide: true,
  });
  try {
    let read;
    for (let i = 0; i < 80; i++) {
      if (child.exitCode !== null) throw new Error('Independent server exited before readiness');
      try {
        read = await send({ url: `http://127.0.0.1:${port}` }, 'GET', path, { token });
        break;
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }
    assert.ok(read, 'independent server became ready');
    assert.equal(read.status, 200);
    assert.deepEqual(read.body, saved.body, 'new process reads the persisted draft without reseeding');
  } finally {
    if (child.exitCode === null) {
      const exited = new Promise((resolve) => child.once('exit', resolve));
      child.kill();
      await exited;
    }
  }
});

test('Close is idempotent and preserves deadlines and applications', async () => {
  const before = await send(srv, 'GET', publicPath);
  const apps = (await pool.query('SELECT * FROM applications ORDER BY id')).rows;
  const closed = await send(srv, 'POST', `${path}/close-applications`, { token, body: {} });
  assert.equal(closed.status, 200);
  assert.equal(closed.body.campaign.acceptingApplications, false);
  assert.ok(closed.body.campaign.closedEarlyAt);
  assert.equal(closed.body.campaign.closesAt, before.body.campaign.closesAt);
  assert.deepEqual((await send(srv, 'POST', `${path}/close-applications`, { token, body: {} })).body, closed.body);
  assert.deepEqual((await pool.query('SELECT * FROM applications ORDER BY id')).rows, apps);
  const rejected = await send(srv, 'PUT', `${path}/draft`, { token, body: bodyOf(before.body.campaign) });
  assert.equal(rejected.status, 409);
  assert.deepEqual((await send(srv, 'GET', publicPath)).body, closed.body);
});

test('Close refuses a non-JSON payload without closing intake', async () => {
  const before = await send(srv, 'GET', publicPath);
  const r = await fetch(`${srv.url}${path}/close-applications`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'text/plain' },
    body: 'unexpected',
  });
  assert.equal(r.status, 400);
  assert.deepEqual((await send(srv, 'GET', publicPath)).body, before.body);
  assert.equal(
    (await send(srv, 'POST', `${path}/close-applications`, { token })).status,
    200,
    'an actual no-body Close remains valid',
  );
});
