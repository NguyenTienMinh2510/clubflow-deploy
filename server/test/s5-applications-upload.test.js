// Refs #109. These checks strengthen the already implemented #107 guards; no artificial RED.
// The ../../index.js case was rewritten on 2026-12-05 when the rule changed (see below).
import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, lstat } from 'node:fs/promises';
import { resolve, join, dirname } from 'node:path';
import { config } from '../src/config.js';
import { pool } from '../src/db.js';
import { seed } from '../src/seed.js';
import { startTestServer, login, authHeader } from './helpers.js';
import { fileSnapshot, stateSnapshot, submitApplication } from './application-state.js';
let srv, student, pdf;
before(async () => {
  srv = await startTestServer();
  pdf = await readFile(new URL('../../mock/data/cv.pdf', import.meta.url));
});
beforeEach(async () => {
  await seed();
  student = await login(srv, 'studentA');
});
after(async () => {
  if (srv) await srv.close();
});

async function positiveControl() {
  const result = await submitApplication(srv, student, { bytes: pdf, positionId: 'p-content' });
  // studentA Content already exists, so use studentB as the independent valid positive control.
  assert.equal(result.status, 409);
  const allowed = await submitApplication(srv, await login(srv, 'studentB'), { bytes: pdf, positionId: 'p-content' });
  assert.equal(allowed.status, 201);
}

test('S5 a PDF of 5 MB plus one byte is refused without row, join or file changes', async () => {
  await positiveControl();
  const before = await stateSnapshot();
  const bytes = Buffer.alloc(5 * 1024 * 1024 + 1, 0x20);
  pdf.copy(bytes);
  const response = await submitApplication(srv, student, { bytes });
  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'VALIDATION_ERROR');
  assert.equal(typeof response.body.error.fields.cv, 'string');
  assert.deepEqual(await stateSnapshot(), before);
  const exact = await submitApplication(srv, student, { bytes: bytes.subarray(0, -1) });
  assert.equal(exact.status, 201, 'Exactly 5 MB is allowed');
});

test('S5 an HTML file named cv.pdf is refused despite its PDF MIME type', async () => {
  await positiveControl();
  const before = await stateSnapshot();
  const response = await submitApplication(srv, student, {
    bytes: Buffer.from('<html><script>alert(1)</script></html>'),
    filename: 'cv.pdf',
    type: 'application/pdf',
  });
  assert.equal(response.status, 400);
  assert.equal(typeof response.body.error.fields.cv, 'string');
  assert.deepEqual(await stateSnapshot(), before);
  assert.equal((await submitApplication(srv, student, { bytes: pdf })).status, 201);
});

test('S5 a traversal filename containing a real PDF uses a UUID within UPLOAD_DIR and authorized PDF retrieval', async () => {
  const filename = '../../s5-index.js.pdf';
  const outside = resolve(config.uploadDir, filename);
  const outsideBefore = await readFile(outside).catch((error) => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  const before = await stateSnapshot();
  const response = await submitApplication(srv, student, { bytes: pdf, filename });
  assert.equal(response.status, 201);
  const id = response.body.application.id;
  const added = (await fileSnapshot()).filter((f) => !before.files.some((old) => old.name === f.name));
  assert.equal(added.length, 1);
  assert.match(added[0].name, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.pdf$/i);
  const stored = join(config.uploadDir, added[0].name);
  assert.equal(dirname(resolve(stored)), resolve(config.uploadDir));
  assert.ok((await lstat(stored)).isFile());
  assert.deepEqual(await readFile(stored), pdf);
  assert.deepEqual(
    await readFile(outside).catch((error) => {
      if (error.code === 'ENOENT') return null;
      throw error;
    }),
    outsideBefore,
  );
  const after = await stateSnapshot();
  assert.equal(after.database.applications.length, before.database.applications.length + 1);
  assert.equal(after.database.applicationWindows.length, before.database.applicationWindows.length + 3);
  assert.deepEqual(
    after.database.applications.filter((a) => a.id !== id),
    before.database.applications,
  );
  assert.deepEqual(
    after.database.applicationWindows.filter((w) => w.application_id !== id),
    before.database.applicationWindows,
  );
  for (const key of Object.keys(before.database).filter((k) => !['applications', 'applicationWindows'].includes(k)))
    assert.deepEqual(after.database[key], before.database[key]);
  const cv = await fetch(srv.url + '/api/applications/' + id + '/cv', { headers: authHeader(student) });
  assert.equal(cv.status, 200);
  assert.match(cv.headers.get('content-type'), /^application\/pdf/);
  assert.equal(cv.headers.get('content-disposition'), 'inline; filename="cv.pdf"');
  assert.equal(cv.headers.get('cache-control'), 'private, no-store');
  assert.deepEqual(Buffer.from(await cv.arrayBuffer()), pdf);
  assert.deepEqual(await stateSnapshot(), after, 'Read must not mutate persisted state');
});

// The rule changed on 2026-12-05 (contract 04, "## Changes"; rubric S5). This test replaces
// "rejects a traversal filename ending in index.js", which asserted 400:
// https://github.com/NguyenTienMinh2510/clubflow/issues/109#issuecomment-7431134522
test('S5 a real PDF named ../../index.js is stored under a server name', async () => {
  const before = await fileSnapshot();
  const response = await submitApplication(srv, student, { bytes: pdf, filename: '../../index.js' });
  assert.equal(response.status, 201);
  const added = (await fileSnapshot()).filter((f) => !before.some((old) => old.name === f.name));
  assert.equal(added.length, 1);
  assert.match(added[0].name, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.pdf$/i);
  const stored = join(config.uploadDir, added[0].name);
  assert.equal(dirname(resolve(stored)), resolve(config.uploadDir));
  assert.deepEqual(await readFile(stored), pdf);
  const cv = await fetch(srv.url + '/api/applications/' + response.body.application.id + '/cv', {
    headers: authHeader(student),
  });
  assert.equal(cv.status, 200);
  assert.match(cv.headers.get('content-type'), /^application\/pdf/);
  assert.deepEqual(Buffer.from(await cv.arrayBuffer()), pdf);
});

// The rule changed again on 2026-12-06 (contract 04, "## Changes"; rubric S5: "not its name or its
// declared type"). A curl upload of a real PDF carries application/octet-stream. Decision:
// https://github.com/NguyenTienMinh2510/clubflow/issues/109#issuecomment-7441795101
test('S5 a real PDF declared as application/octet-stream is stored under a UUID name', async () => {
  const before = await fileSnapshot();
  const response = await submitApplication(srv, student, {
    bytes: pdf,
    filename: '../../index.js',
    type: 'application/octet-stream',
  });
  assert.equal(response.status, 201);
  const added = (await fileSnapshot()).filter((f) => !before.some((old) => old.name === f.name));
  assert.equal(added.length, 1);
  assert.match(added[0].name, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.pdf$/i);
  const stored = join(config.uploadDir, added[0].name);
  assert.equal(dirname(resolve(stored)), resolve(config.uploadDir));
  assert.deepEqual(await readFile(stored), pdf);
  const cv = await fetch(srv.url + '/api/applications/' + response.body.application.id + '/cv', {
    headers: authHeader(student),
  });
  assert.equal(cv.status, 200);
  assert.match(cv.headers.get('content-type'), /^application\/pdf/);
  assert.deepEqual(Buffer.from(await cv.arrayBuffer()), pdf);
});

test('S5 CV retrieval refuses a stored traversal path without reading outside UPLOAD_DIR', async () => {
  await positiveControl();
  await pool.query('UPDATE applications SET cv_path=$1 WHERE id=$2', ['../outside.pdf', 'A01']);
  const before = await stateSnapshot();
  const response = await fetch(srv.url + '/api/applications/A01/cv', { headers: authHeader(student) });
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: { code: 'NOT_FOUND', message: 'The resource was not found.' } });
  assert.deepEqual(await stateSnapshot(), before);
});
