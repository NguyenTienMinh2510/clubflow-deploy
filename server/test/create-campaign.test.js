import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { login, send, startTestServer } from './helpers.js';

let srv, exec;
before(async () => {
  srv = await startTestServer();
  exec = await login(srv, 'exec');
});
after(() => srv.close());

const path = '/api/executive/campaigns';
const body = {
  club: 'Student Activities Board (SAB)',
  name: ' Spring round ',
  opensAt: '2026-10-15T00:00:00+07:00',
  closesAt: '2026-11-20T23:59:00+07:00',
  interviewDate: '2026-11-28',
};
const create = (changes, token = exec) => send(srv, 'POST', path, { token, body: { ...body, ...changes } });
const list = async () => (await send(srv, 'GET', path, { token: exec })).body;

test('only an executive lists and creates campaigns', async () => {
  const student = await login(srv, 'studentA');
  for (const [token, status] of [
    [undefined, 401],
    [student, 403],
  ]) {
    assert.equal((await send(srv, 'GET', path, { token })).status, status);
    assert.equal((await send(srv, 'POST', path, { token, body })).status, status);
  }
});

test('invalid fields are named and nothing is created', async () => {
  for (const [changes, field] of [
    [{ name: ' ' }, 'name'],
    [{ club: '' }, 'club'],
    [{ opensAt: null }, 'opensAt'],
    [{ closesAt: '2026-10-14T00:00:00+07:00' }, 'closesAt'],
    [{ interviewDate: '2026-11-20' }, 'interviewDate'],
    [{ interviewDate: '2026-11-07', closesAt: '2026-11-01T00:00:00+07:00' }, 'interviewDate'], // sab-2026's date
    [{ status: 'published' }, 'status'],
  ]) {
    const res = await create(changes);
    assert.equal(res.status, 400, field);
    assert.deepEqual(Object.keys(res.body.error.fields), [field]);
  }
  assert.equal((await list()).campaigns.length, 1);
});

test('a new campaign is a private draft, then runs beside the first one', async () => {
  const created = await create();
  assert.equal(created.status, 201);
  const { campaign } = created.body;
  assert.equal(campaign.name, 'Spring round');
  assert.equal(campaign.status, 'draft');
  assert.deepEqual([campaign.positions, campaign.interviewWindows], [[], []]);
  assert.equal((await send(srv, 'GET', `/api/campaigns/${campaign.id}`)).status, 404);
  assert.deepEqual(
    (await send(srv, 'GET', '/api/campaigns')).body.campaigns.map((c) => c.id),
    ['sab-2026'],
  );
  assert.deepEqual(
    (await list()).campaigns.map((c) => [c.id, c.status]),
    [
      ['sab-2026', 'published'],
      [campaign.id, 'draft'],
    ],
  );

  const setupPath = `${path}/${campaign.id}/interview-setup`;
  const { setup } = (await send(srv, 'GET', setupPath, { token: exec })).body;
  assert.ok(setup.roomIds.length);
  const interviewWindows = [{ id: 'spring-1', start: '2026-11-28T09:00:00+07:00', end: '2026-11-28T09:20:00+07:00' }];
  const { slotMinutes, roomIds } = setup;
  const save = (interviewDate, windows) =>
    send(srv, 'PUT', setupPath, {
      token: exec,
      body: { interviewDate, interviewWindows: windows, slotMinutes, roomIds, assignments: [] },
    });
  const clash = await save('2026-11-07', [
    { id: 'spring-1', start: '2026-11-07T09:00:00+07:00', end: '2026-11-07T09:20:00+07:00' },
  ]);
  assert.equal(clash.status, 400);
  assert.deepEqual(Object.keys(clash.body.error.fields), ['interviewDate']);
  assert.equal((await save(body.interviewDate, interviewWindows)).status, 200);

  const published = await send(srv, 'POST', `${path}/${campaign.id}/publish`, {
    token: exec,
    body: {
      ...body,
      description: 'Join us.',
      instructions: 'Attach a CV.',
      interviewWindows,
      positions: [{ title: 'Helper', department: 'Events', quota: 1, description: 'Help', requirements: 'Time' }],
    },
  });
  assert.equal(published.status, 200);
  assert.equal(published.body.campaign.acceptingApplications, true);
  assert.equal((await send(srv, 'GET', '/api/campaigns')).body.campaigns.length, 2);
  // Interviewers keep working with two published campaigns.
  const interviewer = await login(srv, 'int-content');
  assert.equal((await send(srv, 'GET', '/api/interviews', { token: interviewer })).status, 200);
});

test('a date or window ID taken by another campaign is a field error, also in a race', async () => {
  const race = await Promise.all([1, 2, 3].map(() => create({ interviewDate: '2026-12-05' })));
  assert.deepEqual(race.map((r) => r.status).sort(), [201, 400, 400]);
  for (const r of race.filter((r) => r.status === 400))
    assert.deepEqual(Object.keys(r.body.error.fields), ['interviewDate']);

  const { id } = race.find((r) => r.status === 201).body.campaign;
  const res = await send(srv, 'PUT', `${path}/${id}/interview-setup`, {
    token: exec,
    body: {
      interviewDate: '2026-12-05',
      interviewWindows: [{ id: 'w-0900', start: '2026-12-05T09:00:00+07:00', end: '2026-12-05T09:20:00+07:00' }],
      slotMinutes: 20,
      roomIds: [],
      assignments: [],
    },
  });
  assert.equal(res.status, 400);
  assert.deepEqual(Object.keys(res.body.error.fields), ['interviewWindows']);
});
