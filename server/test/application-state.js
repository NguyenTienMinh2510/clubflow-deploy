// Shared HTTP fixtures and invariant snapshots for the Applications/Assessments security suites.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdir, readFile, lstat, readlink } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { pool } from '../src/db.js';
import { config } from '../src/config.js';
import { authHeader, login, send } from './helpers.js';

export async function fileSnapshot(dir = config.uploadDir) {
  const entries = [];
  for (const name of (await readdir(dir)).sort()) {
    const path = join(dir, name);
    const info = await lstat(path);
    if (info.isSymbolicLink()) entries.push({ name: relative(config.uploadDir, path), link: await readlink(path) });
    else if (info.isDirectory()) entries.push(...(await fileSnapshot(path)));
    else
      entries.push({
        name: relative(config.uploadDir, path),
        bytes: info.size,
        sha256: createHash('sha256')
          .update(await readFile(path))
          .digest('hex'),
      });
  }
  return entries;
}

export async function stateSnapshot() {
  const { rows } = await pool.query(`SELECT jsonb_build_object(
    'campaigns', (SELECT jsonb_agg(to_jsonb(t) ORDER BY id) FROM campaigns t),
    'positions', (SELECT jsonb_agg(to_jsonb(t) ORDER BY id) FROM positions t),
    'windows', (SELECT jsonb_agg(to_jsonb(t) ORDER BY id) FROM interview_windows t),
    'rooms', (SELECT jsonb_agg(to_jsonb(t) ORDER BY id) FROM rooms t),
    'campaignRooms', (SELECT jsonb_agg(to_jsonb(t) ORDER BY campaign_id,room_id) FROM campaign_rooms t),
    'qualifications', (SELECT jsonb_agg(to_jsonb(t) ORDER BY campaign_id,user_id,position_id) FROM interviewer_positions t),
    'availability', (SELECT jsonb_agg(to_jsonb(t) ORDER BY id) FROM interviewer_availability t),
    'applications', (SELECT jsonb_agg(to_jsonb(t) ORDER BY id) FROM applications t),
    'applicationWindows', (SELECT jsonb_agg(to_jsonb(t) ORDER BY application_id,window_id) FROM application_windows t),
    'schedules', (SELECT jsonb_agg(to_jsonb(t) ORDER BY campaign_id) FROM schedules t),
    'interviews', (SELECT jsonb_agg(to_jsonb(t) ORDER BY id) FROM interviews t),
    'assessments', (SELECT jsonb_agg(to_jsonb(t) ORDER BY id) FROM assessments t),
    'results', (SELECT jsonb_agg(to_jsonb(t) ORDER BY campaign_id) FROM results t),
    'decisions', (SELECT jsonb_agg(to_jsonb(t) ORDER BY application_id) FROM result_decisions t),
    'notifications', (SELECT jsonb_agg(to_jsonb(t) ORDER BY id) FROM notifications t)
  ) AS state`);
  return { database: rows[0].state, files: await fileSnapshot() };
}

export async function submitApplication(
  srv,
  token,
  { bytes, filename = 'synthetic.pdf', type = 'application/pdf', positionId = 'p-events' } = {},
) {
  const form = new FormData();
  for (const [key, value] of Object.entries({
    campaignId: 'sab-2026',
    positionId,
    email: 'studenta@clubflow.test',
    phone: '0901 234 501',
    statement: 'Contribute to club events.',
    windowIds: JSON.stringify(['w-0900', 'w-0920', 'w-0940']),
  }))
    form.append(key, value);
  form.append('cv', new Blob([bytes], { type }), filename);
  const response = await fetch(srv.url + '/api/applications', {
    method: 'POST',
    headers: authHeader(token),
    body: form,
  });
  return { status: response.status, body: await response.json() };
}

export async function prepareSchedule(srv, { confirm = true } = {}) {
  const executive = await login(srv, 'exec');
  for (const [id, status] of [
    ['A12', 'shortlisted'],
    ['A13', 'rejected'],
  ])
    assert.equal(
      (await send(srv, 'PATCH', '/api/applications/' + id + '/screening', { token: executive, body: { status } }))
        .status,
      200,
    );
  assert.equal(
    (await send(srv, 'POST', '/api/executive/campaigns/sab-2026/close-applications', { token: executive, body: {} }))
      .status,
    200,
  );
  const setupPath = '/api/executive/campaigns/sab-2026/interview-setup';
  const response = await send(srv, 'GET', setupPath, { token: executive });
  assert.equal(response.status, 200);
  const setup = Object.fromEntries(
    ['interviewDate', 'interviewWindows', 'slotMinutes', 'roomIds', 'assignments'].map((key) => [
      key,
      response.body.setup[key],
    ]),
  );
  setup.assignments.find((a) => a.interviewerId === 'u-int-events').availability[0].end = '2026-11-07T11:20:00+07:00';
  assert.equal((await send(srv, 'PUT', setupPath, { token: executive, body: setup })).status, 200);
  const route = '/api/campaigns/sab-2026/schedule';
  assert.equal(
    (
      await send(srv, 'POST', route + '/generate', {
        token: executive,
        body: { date: '2026-11-07', start: '09:00', end: '12:00', slotMinutes: 20 },
      })
    ).status,
    201,
  );
  if (confirm) assert.equal((await send(srv, 'POST', route + '/confirm', { token: executive })).status, 200);
  return executive;
}
