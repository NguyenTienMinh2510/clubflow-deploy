// Refs #106; written before Applications implementation; contract dependency #104/#146.
// Minh's superseding #104/#106 decision requires A01 in the duplicate message, without an error-shape extension.
import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { config } from '../src/config.js';
import { pool } from '../src/db.js';
import { seed } from '../src/seed.js';
import { startTestServer, login, authHeader, send } from './helpers.js';

const WINDOWS = ['w-0900', 'w-0920', 'w-0940'];
let srv;
let student;
let executive;
let pdf;

before(async () => {
  srv = await startTestServer();
  pdf = await readFile(new URL('../../mock/data/cv.pdf', import.meta.url));
});
beforeEach(async () => {
  await seed();
  student = await login(srv, 'studentA');
  executive = await login(srv, 'exec');
});
after(async () => {
  if (srv) await srv.close();
});

async function files(dir = config.uploadDir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await files(file)));
    else
      out.push({
        name: relative(config.uploadDir, file),
        sha256: createHash('sha256')
          .update(await readFile(file))
          .digest('hex'),
      });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

async function snapshot() {
  return {
    applications: (await pool.query('SELECT * FROM applications ORDER BY id')).rows,
    windows: (await pool.query('SELECT * FROM application_windows ORDER BY application_id, window_id')).rows,
    files: await files(),
  };
}

async function application(id) {
  const row = (await pool.query('SELECT * FROM applications WHERE id = $1', [id])).rows[0];
  assert.ok(row, `Fixture ${id} must exist`);
  const windowIds = (
    await pool.query('SELECT window_id FROM application_windows WHERE application_id = $1 ORDER BY window_id', [id])
  ).rows.map((w) => w.window_id);
  return { ...row, windowIds };
}

async function submit(positionId) {
  const form = new FormData();
  for (const [key, value] of Object.entries({
    campaignId: 'sab-2026',
    positionId,
    email: 'studenta@clubflow.test',
    phone: '0901 234 501',
    statement: 'I want to support club events.',
    windowIds: JSON.stringify(WINDOWS),
  }))
    form.append(key, value);
  form.append('cv', new Blob([pdf], { type: 'application/pdf' }), 'synthetic.pdf');
  const response = await fetch(`${srv.url}/api/applications`, {
    method: 'POST',
    headers: authHeader(student),
    body: form,
  });
  return { status: response.status, body: await response.json() };
}

test('R3 second application for the same position returns 409 without records or orphan files', async () => {
  const control = await submit('p-events');
  assert.equal(control.status, 201, `Valid different-position control got HTTP ${control.status}`);
  assert.equal(control.body.application.applicantId, 'u-studenta');
  assert.equal(control.body.application.positionId, 'p-events');
  const before = await snapshot();
  const response = await submit('p-content');
  assert.deepEqual(await snapshot(), before, 'Duplicate must preserve records, joins, CV bytes and timestamps');
  assert.equal(
    response.status,
    409,
    `Expected duplicate conflict, got HTTP ${response.status}; missing route is only a RED checkpoint`,
  );
  assert.deepEqual(response.body, {
    error: { code: 'CONFLICT', message: 'You already applied for this position (A01).' },
  });
});

test('R3 another eligible position in the same campaign is allowed', async () => {
  const before = await snapshot();
  const response = await submit('p-events');
  assert.equal(response.status, 201, `Different-position positive control got HTTP ${response.status}`);
  const id = response.body.application.id;
  assert.equal(typeof id, 'string');
  const after = await snapshot();
  assert.equal(after.applications.length, before.applications.length + 1);
  assert.deepEqual(
    after.applications.filter((a) => a.id !== id),
    before.applications,
  );
  assert.deepEqual(
    after.windows.filter((w) => w.application_id !== id),
    before.windows,
  );
  assert.deepEqual(
    after.windows.filter((w) => w.application_id === id).map((w) => w.window_id),
    WINDOWS,
  );
  const created = await application(id);
  assert.equal(created.applicant_id, 'u-studenta');
  assert.equal(created.position_id, 'p-events');
  assert.equal(created.status, 'submitted');
  assert.equal(after.files.length, before.files.length + 1);
  for (const file of before.files) assert.ok(after.files.some((f) => f.name === file.name && f.sha256 === file.sha256));
});

test('R4 shortlisting A01 leaves A02 unchanged', async () => {
  // A01 is already shortlisted in seed. Arrange a genuine submitted -> shortlisted transition in this isolated DB.
  const arranged = await pool.query('UPDATE applications SET status = $1, rejection_reason = NULL WHERE id = $2', [
    'submitted',
    'A01',
  ]);
  assert.equal(arranged.rowCount, 1);
  const arrangedA02 = await pool.query('UPDATE applications SET status = $1, rejection_reason = NULL WHERE id = $2', [
    'submitted',
    'A02',
  ]);
  assert.equal(arrangedA02.rowCount, 1);
  const beforeA01 = await application('A01');
  const beforeA02 = await application('A02');
  assert.equal(beforeA01.status, 'submitted');
  assert.equal(beforeA02.status, 'submitted');
  const response = await send(srv, 'PATCH', '/api/applications/A01/screening', {
    token: executive,
    body: { status: 'shortlisted' },
  });
  const afterA01 = await application('A01');
  const afterA02 = await application('A02');
  assert.equal(response.status, 200, `Shortlist action got HTTP ${response.status}`);
  assert.equal(afterA01.status, 'shortlisted', 'The action must perform a real transition');
  assert.ok(beforeA02);
  assert.ok(afterA02);
  // Assertion below: inserted by Son on 2026-12-04 with AI guidance, after the Applications implementation already existed.
  // This file was re-committed on a new branch; the earlier version with a placeholder assert.fail is commit 622ccbe (PR #160).
  assert.deepStrictEqual(afterA02, beforeA02, 'A02 must remain unchanged after shortlisting A01');
});

test('R4 the internal note stays on A01 and does not modify A02', async () => {
  const before = await snapshot();
  const beforeA01 = await application('A01');
  const note = 'Follow up on portfolio examples at interview.';
  assert.notEqual(beforeA01.note, note);
  const response = await send(srv, 'PATCH', '/api/applications/A01/note', { token: executive, body: { note } });
  const afterA01 = await application('A01');
  assert.equal(response.status, 200, `Note action got HTTP ${response.status}`);
  assert.equal(afterA01.note, note);
  assert.deepEqual({ ...afterA01, note: beforeA01.note }, beforeA01);
  const after = await snapshot();
  assert.deepEqual(
    after.applications.filter((a) => a.id !== 'A01'),
    before.applications.filter((a) => a.id !== 'A01'),
  );
  assert.deepEqual(after.windows, before.windows);
  assert.deepEqual(after.files, before.files);
});
