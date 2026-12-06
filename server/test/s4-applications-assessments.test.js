// Refs #108. Independent AI-authored security coverage; never replaces the designated human R4 assertion.
import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pool } from '../src/db.js';
import { seed } from '../src/seed.js';
import { startTestServer, login, send, authHeader } from './helpers.js';
import { stateSnapshot, prepareSchedule } from './application-state.js';
let srv, tokens, pdf;
before(async () => {
  srv = await startTestServer();
  pdf = await readFile(new URL('../../mock/data/cv.pdf', import.meta.url));
});
beforeEach(async () => {
  await seed();
  tokens = {};
  for (const name of ['exec', 'studentA', 'studentB', 'int-content', 'int-comms'])
    tokens[name] = await login(srv, name);
});
after(async () => {
  if (srv) await srv.close();
});

async function refused(method, path, token, body, expected = 403) {
  const before = await stateSnapshot();
  const response = await send(srv, method, path, { token, ...(body === undefined ? {} : { body }) });
  assert.equal(response.status, expected, method + ' ' + path);
  assert.equal(
    response.body.error.code,
    { 400: 'VALIDATION_ERROR', 401: 'UNAUTHENTICATED', 403: 'FORBIDDEN', 404: 'NOT_FOUND' }[expected],
  );
  assert.deepEqual(await stateSnapshot(), before, method + ' ' + path + ' must not change rows, joins or file bytes');
  return response;
}
async function pdfControl(path, token) {
  const before = await stateSnapshot();
  const response = await fetch(srv.url + path, { headers: authHeader(token) });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^application\/pdf/);
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), pdf);
  assert.deepEqual(await stateSnapshot(), before);
}

test('S4 studentB cannot read A01, its CV or the list of other applicants', async () => {
  const own = await send(srv, 'GET', '/api/applications', { token: tokens.studentB });
  assert.equal(own.status, 200);
  assert.deepEqual(
    own.body.applications.map((a) => a.id),
    ['A13'],
  );
  assert.equal((await send(srv, 'GET', '/api/applications/A13', { token: tokens.studentB })).status, 200);
  await pdfControl('/api/applications/A13/cv', tokens.studentB);
  for (const id of ['A01', 'A02'])
    for (const suffix of ['', '/cv']) await refused('GET', '/api/applications/' + id + suffix, tokens.studentB);
  await refused('GET', '/api/applications?applicantId=u-studenta', tokens.studentB, undefined, 400);
  await refused('GET', '/api/applications/A-missing', tokens.studentB, undefined, 404);
  assert.deepEqual((await send(srv, 'GET', '/api/applications', { token: tokens.studentB })).body, own.body);
});

test('S4 an unassigned interviewer cannot read A01, its CV or submit its assessment even when position-qualified', async () => {
  await prepareSchedule(srv);
  // Explicit adversarial qualification fixture: qualification alone must not replace actual assignment.
  await pool.query('INSERT INTO interviewer_positions(campaign_id,user_id,position_id) VALUES($1,$2,$3)', [
    'sab-2026',
    'u-int-comms',
    'p-content',
  ]);
  const assigned = await send(srv, 'GET', '/api/interviews/I-A01', { token: tokens['int-content'] });
  assert.equal(assigned.status, 200);
  assert.equal(assigned.body.interview.interviewerId, 'u-int-content');
  await pdfControl('/api/applications/A01/cv', tokens['int-content']);
  for (const path of [
    '/api/applications/A01',
    '/api/applications/A01/cv',
    '/api/interviews/I-A01',
    '/api/interviews/I-A01/assessment',
  ])
    await refused('GET', path, tokens['int-comms']);
  await refused('POST', '/api/interviews/I-A01/assessment', tokens['int-comms'], {
    comment: 'Wrong actual assignment.',
  });
  const own = await send(srv, 'GET', '/api/interviews', { token: tokens['int-comms'] });
  assert.equal(own.status, 200);
  assert.ok(own.body.interviews.length > 0);
  assert.ok(own.body.interviews.every((i) => i.interviewerId === 'u-int-comms' && i.id !== 'I-A01'));
  await pdfControl('/api/applications/A02/cv', tokens['int-comms']);
  assert.equal(
    (
      await send(srv, 'POST', '/api/interviews/I-A02/assessment', {
        token: tokens['int-comms'],
        body: { comment: 'My actual assigned application.' },
      })
    ).status,
    201,
  );
});

test('S4 studentA cannot screen, edit notes or schedule, Confirm, or record and publish results', async () => {
  await prepareSchedule(srv, { confirm: false });
  const schedulePath = '/api/campaigns/sab-2026/schedule';
  const current = await send(srv, 'GET', schedulePath, { token: tokens.exec });
  assert.equal(current.status, 200);
  const row = current.body.schedule.rows.find((r) => r.applicationId === 'A01');
  const edit = {
    rows: [
      { applicationId: row.applicationId, start: row.start, interviewerId: row.interviewerId, roomId: row.roomId },
    ],
  };
  assert.equal((await send(srv, 'PATCH', schedulePath, { token: tokens.exec, body: edit })).status, 200);
  const writes = [
    ['PATCH', '/api/applications/A01/screening', { status: 'shortlisted' }],
    ['PATCH', '/api/applications/A01/note', { note: 'Forbidden write.' }],
    ['PATCH', schedulePath, edit],
    ['POST', schedulePath + '/generate', { date: '2026-11-07', start: '09:00', end: '12:00', slotMinutes: 20 }],
    ['POST', schedulePath + '/confirm', undefined],
  ];
  for (const [method, path, body] of writes) await refused(method, path, tokens.studentA, body);
  assert.equal(
    (
      await send(srv, 'PATCH', '/api/applications/A01/note', {
        token: tokens.exec,
        body: { note: 'Executive positive control.' },
      })
    ).status,
    200,
  );
  assert.equal((await send(srv, 'POST', schedulePath + '/confirm', { token: tokens.exec })).status, 200);
  const results = '/api/campaigns/sab-2026/results';
  await refused('PATCH', results, tokens.studentA, { rows: [{ applicationId: 'A01', decision: 'pass' }] });
  await refused('POST', results + '/publish', tokens.studentA);
  for (const [method, path, body] of writes) await refused(method, path, tokens.studentA, body);
  await refused('POST', '/api/interviews/I-A01/assessment', tokens.studentA, { comment: 'Applicant cannot assess.' });
  assert.equal(
    (
      await send(srv, 'PATCH', results, {
        token: tokens.exec,
        body: { rows: [{ applicationId: 'A01', decision: 'pass' }] },
      })
    ).status,
    200,
  );
});

test('S4 no token opens a CV while its authenticated owner can retrieve the exact PDF', async () => {
  await pdfControl('/api/applications/A01/cv', tokens.studentA);
  await refused('GET', '/api/applications/A01/cv', undefined, undefined, 401);
  await refused('GET', '/api/applications/A-missing/cv', undefined, undefined, 401);
  await refused('GET', '/api/applications/A01/cv', 'invalid-token', undefined, 401);
});

function noPrivateKeys(value) {
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    assert.ok(!['note', 'password', 'password_hash', 'cv_path', 'cvPath'].includes(key), 'Private key exposed: ' + key);
    noPrivateKeys(child);
  }
}

async function scanGets(confirmed, notes) {
  for (const name of ['studentA', 'int-content', 'int-comms']) {
    const applicant = name === 'studentA',
      content = name === 'int-content',
      comms = name === 'int-comms';
    const assigned1 = confirmed && content,
      assigned2 = confirmed && comms;
    const paths = [
      ['/api/auth/me', 200],
      ['/api/campaigns', 200],
      ['/api/campaigns/sab-2026', 200],
      ...['', '/interview-setup', '/interviewers', '/rooms'].map((s) => ['/api/executive/campaigns/sab-2026' + s, 403]),
      ['/api/applications', applicant ? 200 : 403],
      ['/api/applications?campaignId=sab-2026', applicant ? 400 : 403],
      ['/api/applications/A01', applicant ? 200 : 403],
      ['/api/applications/A02', applicant ? 200 : 403],
      ['/api/applications/A13', 403],
      ['/api/applications/A01/cv', applicant || assigned1 ? 200 : 403],
      ['/api/applications/A02/cv', applicant || assigned2 ? 200 : 403],
      ['/api/applications/A13/cv', 403],
      ['/api/applications/statistics?campaignId=sab-2026', 403],
      ['/api/applications/export.csv?campaignId=sab-2026', 403],
      ['/api/interviews', applicant ? 403 : 200],
      ['/api/interviews?date=2026-11-07', applicant ? 403 : 200],
      ['/api/interviews/I-A01', assigned1 ? 200 : 403],
      ['/api/interviews/I-A02', assigned2 ? 200 : 403],
      ['/api/interviews/I-A01/assessment', assigned1 ? 200 : 403],
      ['/api/interviews/I-A02/assessment', assigned2 ? 200 : 403],
      ['/api/campaigns/sab-2026/schedule', 403],
      ['/api/campaigns/sab-2026/results', 403],
      ['/api/notifications', applicant ? 200 : 403],
    ];
    for (const [path, expected] of paths) {
      const before = await stateSnapshot();
      const response = await send(srv, 'GET', path, { token: tokens[name] });
      assert.equal(response.status, expected, name + ': ' + path);
      for (const note of notes) assert.ok(!response.text.includes(note), name + ': private note in ' + path);
      noPrivateKeys(response.body);
      if (path === '/api/interviews' && expected === 200 && !confirmed) assert.deepEqual(response.body.interviews, []);
      assert.deepEqual(await stateSnapshot(), before, name + ': GET mutated state at ' + path);
    }
  }
}

test('S4 no private note appears in any relevant GET before and after Confirm, assessment and publication', async () => {
  for (const id of ['A01', 'A02', 'A13'])
    assert.equal(
      (
        await send(srv, 'PATCH', '/api/applications/' + id + '/note', {
          token: tokens.exec,
          body: { note: 'S4_PRIVATE_NOTE_' + id + '_NEVER_PUBLIC' },
        })
      ).status,
      200,
    );
  const notes = (await pool.query("SELECT note FROM applications WHERE note IS NOT NULL AND note<>''")).rows.map(
    (r) => r.note,
  );
  assert.equal(notes.length, 4, 'The three markers and the existing A12 seed note must all be scanned');
  assert.ok(notes.includes('Ran logistics for two faculty events. Check whether she can also help on weekends.'));
  await prepareSchedule(srv, { confirm: false });
  await scanGets(false, notes);
  assert.equal(
    (await send(srv, 'POST', '/api/campaigns/sab-2026/schedule/confirm', { token: tokens.exec })).status,
    200,
  );
  await scanGets(true, notes);
  assert.equal(
    (
      await send(srv, 'POST', '/api/interviews/I-A01/assessment', {
        token: tokens['int-content'],
        body: { comment: 'S4_INTERNAL_ASSESSMENT_COMMENT' },
      })
    ).status,
    201,
  );
  await scanGets(true, notes);
  const results = '/api/campaigns/sab-2026/results';
  const rows = (await send(srv, 'GET', results, { token: tokens.exec })).body.results.rows.map((r) => ({
    applicationId: r.applicationId,
    decision: 'pass',
  }));
  assert.equal((await send(srv, 'PATCH', results, { token: tokens.exec, body: { rows } })).status, 200);
  assert.equal((await send(srv, 'POST', results + '/publish', { token: tokens.exec })).status, 200);
  await scanGets(true, notes);
  for (const path of ['/api/applications', '/api/applications/A01', '/api/notifications']) {
    const response = await send(srv, 'GET', path, { token: tokens.studentA });
    assert.equal(response.status, 200);
    assert.ok(!response.text.includes('S4_INTERNAL_ASSESSMENT_COMMENT'));
  }
});
