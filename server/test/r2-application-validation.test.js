// Refs #105; written-first checkpoint 6e63b9c is retained before production implementation.
// Contract dependency: #104/#146; full runtime acceptance is pending Applications routes.
// These HTTP tests are RED while the Applications router is absent; a 404 is not R2 validation evidence.
import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { config } from '../src/config.js';
import { pool } from '../src/db.js';
import { seed } from '../src/seed.js';
import { startTestServer, login, authHeader, send } from './helpers.js';

const MAX_CV = 5 * 1024 * 1024;
const WINDOWS = ['w-0900', 'w-0920', 'w-0940'];
let srv;
let student;
let pdf;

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

function syntheticPdf(size = 200 * 1024) {
  assert.ok(size >= pdf.length);
  const bytes = Buffer.alloc(size, 0x20);
  pdf.copy(bytes);
  return bytes;
}

async function files(dir = config.uploadDir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const out = [];
  for (const entry of entries) {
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

async function submit({
  bytes = syntheticPdf(),
  name = 'synthetic.pdf',
  type = 'application/pdf',
  statement = 'I want to support club events.',
  windowIds = WINDOWS,
  token = student,
  positionId = 'p-events',
} = {}) {
  const form = new FormData();
  for (const [key, value] of Object.entries({
    campaignId: 'sab-2026',
    positionId,
    email: 'studenta@clubflow.test',
    phone: '0901 234 501',
    statement,
    windowIds: JSON.stringify(windowIds),
  }))
    form.append(key, value);
  form.append('cv', new Blob([bytes], { type }), name);
  const response = await fetch(`${srv.url}/api/applications`, {
    method: 'POST',
    headers: authHeader(token),
    body: form,
  });
  return { status: response.status, body: await response.json() };
}

async function refused(input, { status = 400, field, arrange } = {}) {
  // The same case must prove submission works before testing its invalid input.
  // Student B has only p-events in seed; a Content control cannot turn Student A's
  // p-events refusal into a duplicate conflict, including in the closed-intake case.
  const control = await submit({ token: await login(srv, 'studentB'), positionId: 'p-content' });
  assert.equal(control.status, 201, `Valid same-case control needs the Applications route, got HTTP ${control.status}`);
  assert.equal(control.body.application.applicantId, 'u-studentb');
  assert.equal(control.body.application.positionId, 'p-content');
  if (arrange) await arrange();
  const before = await snapshot();
  const response = await submit(input);
  const after = await snapshot();
  assert.deepEqual(after, before, 'Refusal must preserve every application, availability join and stored file');
  assert.equal(
    response.status,
    status,
    `Expected R2 refusal ${status}; HTTP ${response.status} is not proof that the validation guard ran`,
  );
  assert.equal(response.body.error.code, status === 400 ? 'VALIDATION_ERROR' : 'CONFLICT');
  if (field) assert.equal(typeof response.body.error.fields[field], 'string');
}

async function accepted(input) {
  const before = await snapshot();
  const response = await submit(input);
  assert.equal(response.status, 201, `Positive control needs the Applications route, got HTTP ${response.status}`);
  const id = response.body.application.id;
  assert.equal(typeof id, 'string');
  assert.ok(!before.applications.some((a) => a.id === id));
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
  const stored = after.applications.find((a) => a.id === id);
  assert.equal(stored.applicant_id, 'u-studenta');
  assert.equal(stored.position_id, 'p-events');
  assert.equal(stored.status, 'submitted');
  assert.equal(stored.cv_size_bytes, input?.bytes?.length ?? 200 * 1024);
  assert.notEqual(stored.cv_path, 'synthetic.pdf', 'Storage name is server-generated');
  assert.equal(after.files.length, before.files.length + 1);
  for (const file of before.files) assert.ok(after.files.some((f) => f.name === file.name && f.sha256 === file.sha256));
  const detail = await send(srv, 'GET', `/api/applications/${encodeURIComponent(id)}`, { token: student });
  assert.equal(detail.status, 200);
  assert.equal(detail.body.application.id, id);
  assert.equal('note' in detail.body.application, false);
}

test('R2 a valid PDF submission is a positive control', async () => {
  await accepted();
});

test('R2 exactly 5 MB and exactly 300 words are accepted', async () => {
  await accepted({ bytes: syntheticPdf(MAX_CV), statement: Array(300).fill('word').join(' ') });
});

test('R2 a CV that is not a PDF is refused and nothing is stored', async () => {
  await refused({ bytes: Buffer.from('not a PDF'), name: 'synthetic.png', type: 'image/png' }, { field: 'cv' });
});

test('R2 PDF filename and MIME do not bypass the signature check', async () => {
  await refused(
    { bytes: Buffer.from('not PDF bytes'), name: 'synthetic.pdf', type: 'application/pdf' },
    { field: 'cv' },
  );
});

test('R2 a CV one byte over 5 MB is refused and nothing is stored', async () => {
  await refused({ bytes: syntheticPdf(MAX_CV + 1) }, { field: 'cv' });
});

test('R2 a statement of 301 words is refused and nothing is stored', async () => {
  await refused({ statement: Array(301).fill('word').join(' ') }, { field: 'statement' });
});

test('R2 availability outside the campaign slots is refused and nothing is stored', async () => {
  await refused({ windowIds: ['w-0900', 'w-0920', 'w-outside-campaign'] }, { field: 'windowIds' });
});

test('R2 applying to a closed campaign is refused and nothing is stored', async () => {
  await refused(undefined, {
    status: 409,
    arrange: async () => {
      // Parameterized arrangement on the disposable test DB, after a valid control.
      const closed = await pool.query('UPDATE campaigns SET closed_early_at = $1 WHERE id = $2', [
        new Date(config.appToday),
        'sab-2026',
      ]);
      assert.equal(closed.rowCount, 1);
    },
  });
});
