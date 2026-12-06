// Refs #110. The secure #107 implementation may pass immediately; no artificial RED is required.
import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../src/seed.js';
import { startTestServer, login, send } from './helpers.js';
import { stateSnapshot } from './application-state.js';
let srv, executive, student;
const route = '/api/applications?campaignId=sab-2026&pageSize=100';
before(async () => {
  srv = await startTestServer();
});
beforeEach(async () => {
  await seed();
  executive = await login(srv, 'exec');
  student = await login(srv, 'studentB');
});
after(async () => {
  if (srv) await srv.close();
});

test("S1 a search of ' OR '1'='1 returns no extra applications or state changes", async () => {
  const positive = await send(srv, 'GET', route + '&q=A01', { token: executive });
  assert.equal(positive.status, 200);
  assert.deepEqual(
    positive.body.applications.map((a) => a.id),
    ['A01'],
  );
  const own = await send(srv, 'GET', '/api/applications', { token: student });
  assert.equal(own.status, 200);
  assert.deepEqual(
    own.body.applications.map((a) => a.id),
    ['A13'],
  );
  const before = await stateSnapshot();
  for (const payload of ["' OR '1'='1", "'; DROP TABLE applications; --", "' UNION SELECT * FROM users --", '%', '_']) {
    {
      const response = await send(srv, 'GET', route + '&q=' + encodeURIComponent(payload), { token: executive });
      assert.equal(response.status, 200, payload);
      assert.deepEqual(response.body.applications, [], payload);
      assert.equal(response.body.pagination.totalItems, 0);
      assert.deepEqual(await stateSnapshot(), before, payload);
    }
    const deniedSelector = await send(srv, 'GET', '/api/applications?q=' + encodeURIComponent(payload), {
      token: student,
    });
    assert.equal(deniedSelector.status, 400, 'Applicant collection accepts no query selectors');
    assert.deepEqual(deniedSelector.body.error.fields, {});
    assert.deepEqual(await stateSnapshot(), before);
  }
  assert.deepEqual((await send(srv, 'GET', '/api/applications', { token: student })).body, own.body);
  assert.deepEqual((await send(srv, 'GET', route + '&q=A01', { token: executive })).body, positive.body);
});

test('S1 an unknown or injection-like sort is refused with 400 before any state change', async () => {
  const before = await stateSnapshot();
  const baseline = await send(srv, 'GET', route, { token: executive });
  assert.equal(baseline.status, 200);
  const ids = baseline.body.applications.map((a) => a.id).sort();
  for (const [key, value] of [
    ['sortBy', 'unknown'],
    ['sortBy', 'submitted_at; DROP TABLE applications'],
    ['sortBy', '__proto__'],
    ['sortOrder', 'DESC NULLS FIRST;--'],
    ['sortOrder', 'sideways'],
  ]) {
    const response = await send(srv, 'GET', route + '&' + key + '=' + encodeURIComponent(value), { token: executive });
    assert.equal(response.status, 400);
    assert.equal(response.body.error.code, 'VALIDATION_ERROR');
    assert.equal(typeof response.body.error.fields[key], 'string');
    assert.deepEqual(await stateSnapshot(), before);
  }
  for (const field of ['submittedAt', 'applicantName', 'positionTitle', 'status'])
    for (const direction of ['asc', 'desc']) {
      const allowed = await send(srv, 'GET', route + '&sortBy=' + field + '&sortOrder=' + direction, {
        token: executive,
      });
      assert.equal(allowed.status, 200);
      assert.deepEqual(allowed.body.applications.map((a) => a.id).sort(), ids);
    }
  assert.deepEqual(await stateSnapshot(), before);
});

test('S1 repeated sort and forged applicant selectors cannot bypass the query allow-list', async () => {
  const before = await stateSnapshot();
  for (const suffix of [
    '&sortBy=status&sortBy=submittedAt',
    '&applicantId=u-studenta',
    '&sortOrder=asc&sortOrder=desc',
  ]) {
    const response = await send(srv, 'GET', route + suffix, { token: student });
    assert.equal(response.status, 400);
    assert.deepEqual(response.body.error.fields, {});
    assert.deepEqual(await stateSnapshot(), before);
  }
  const allowed = await send(srv, 'GET', '/api/applications', { token: student });
  assert.equal(allowed.status, 200);
  assert.deepEqual(
    allowed.body.applications.map((a) => a.id),
    ['A13'],
  );
});
