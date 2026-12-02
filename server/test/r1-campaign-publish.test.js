// R1: invalid publication preserves the saved draft and public version.
// Every test also sends a valid publish through the same actual Express app.
import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { seed } from '../src/seed.js';
import { startTestServer, login, send } from './helpers.js';

const campaign = JSON.parse(readFileSync(new URL('../../mock/data/campaigns.json', import.meta.url), 'utf8')).find(
  (row) => row.id === 'sab-2026',
);
const WRITE_KEYS = [
  'club',
  'name',
  'description',
  'instructions',
  'opensAt',
  'closesAt',
  'interviewDate',
  'interviewWindows',
  'positions',
];
const basePath = '/api/executive/campaigns/sab-2026';
const publicPath = '/api/campaigns/sab-2026';
const validBody = () => Object.fromEntries(WRITE_KEYS.map((key) => [key, structuredClone(campaign[key])]));

let srv;
before(async () => {
  srv = await startTestServer();
});
beforeEach(async () => {
  await seed();
});
after(async () => {
  if (srv) await srv.close();
});

async function checkRefusalAndValidControl(makeInvalid, field) {
  const token = await login(srv, 'exec');
  const draftBody = { ...validBody(), name: 'R1 saved working draft' };
  const saved = await send(srv, 'PUT', `${basePath}/draft`, { token, body: draftBody });
  const beforeDraft = await send(srv, 'GET', basePath, { token });
  const beforePublic = await send(srv, 'GET', publicPath);
  const invalidBody = validBody();
  makeInvalid(invalidBody);
  const refused = await send(srv, 'POST', `${basePath}/publish`, { token, body: invalidBody });
  const afterDraft = await send(srv, 'GET', basePath, { token });
  const afterPublic = await send(srv, 'GET', publicPath);

  // Send the positive control even on the initial route-less foundation.
  // A blanket error response can never make this test pass.
  const valid = await send(srv, 'POST', `${basePath}/publish`, {
    token,
    body: { ...validBody(), name: 'R1 valid publication control' },
  });

  assert.equal(refused.status, 400, 'R1 invalid publish must return 400');
  assert.equal(refused.body.error.code, 'VALIDATION_ERROR');
  assert.equal(typeof refused.body.error.fields?.[field], 'string', `R1 must identify ${field}`);
  assert.ok(refused.body.error.fields[field].trim(), 'R1 field message must explain the refusal');
  assert.equal(saved.status, 200, 'working draft setup must succeed');
  assert.equal(beforeDraft.status, 200);
  assert.equal(beforeDraft.body.campaign.status, 'draft');
  assert.equal(beforeDraft.body.campaign.name, draftBody.name);
  assert.equal(afterDraft.status, 200);
  assert.deepEqual(afterDraft.body, beforeDraft.body, 'refused publish must preserve the complete working draft');
  assert.equal(beforePublic.status, 200);
  assert.equal(afterPublic.status, 200);
  assert.deepEqual(afterPublic.body, beforePublic.body, 'refused publish must preserve the public version');
  assert.equal(valid.status, 200, 'R1 valid publish control must succeed in this same test');
  assert.equal(valid.body.campaign.status, 'published');
  assert.equal(valid.body.campaign.name, 'R1 valid publication control');
}

test('R1 publish with a missing title returns 400 and the campaign stays draft', async () => {
  await checkRefusalAndValidControl((body) => {
    delete body.name;
  }, 'name');
});

test('R1 closing date before opening date returns 400', async () => {
  await checkRefusalAndValidControl((body) => {
    body.closesAt = new Date(Date.parse(body.opensAt) - 60_000).toISOString();
  }, 'closesAt');
});

test('R1 position with no quota returns 400', async () => {
  await checkRefusalAndValidControl((body) => {
    delete body.positions[0].quota;
  }, 'positions[0].quota');
});
