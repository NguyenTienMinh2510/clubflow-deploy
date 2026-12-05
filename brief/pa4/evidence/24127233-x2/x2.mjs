// X2 cross-check (#113): R5-R7 and S1-S3 over real HTTP against a running ClubFlow server.
// Usage: node x2.mjs <server dir> <postgres admin URL> <output json>
// Each scenario reseeds the database. On a build without route 04 the screening
// preconditions are set with SQL and recorded as such.
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const [serverDir, databaseUrl, out] = [resolve(process.argv[2]), process.argv[3], resolve(process.argv[4])];
const pg = createRequire(join(serverDir, 'package.json'))('pg');
const port = 3900 + Math.floor(Math.random() * 90);
const base = `http://127.0.0.1:${port}`;
const env = {
  ...process.env,
  DATABASE_URL: databaseUrl,
  JWT_SECRET: randomBytes(32).toString('hex'),
  PORT: String(port),
  UPLOAD_DIR: mkdtempSync(join(tmpdir(), 'x2-up-')),
  APP_TODAY: '2026-10-20T10:00:00+07:00',
};
const results = [];
let serverLog = '';
const check = (code, name, expected, actual, pass) =>
  results.push({ code, name, expected, actual, verdict: pass ? 'PASS' : 'FAIL' });

const seed = () => {
  const r = spawnSync(process.execPath, ['src/seed.js'], { cwd: serverDir, env, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`seed failed: ${r.stderr}`);
};
const db = async (sql, args = []) => {
  const c = new pg.Client({ connectionString: databaseUrl });
  await c.connect();
  try {
    return (await c.query(sql, args)).rows;
  } finally {
    await c.end();
  }
};
const send = async (method, path, { token, body, raw, headers = {} } = {}) => {
  const res = await fetch(base + path, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body !== undefined || raw !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* not JSON */
  }
  return { status: res.status, body: json, text, headers: res.headers };
};
const login = async (email, password) => (await send('POST', '/api/auth/login', { body: { email, password } })).body.token;

const S = '/api/campaigns/sab-2026/schedule';
const GEN = { date: '2026-11-07', start: '09:00', end: '12:00', slotMinutes: 20 };
const at = (hm) => `2026-11-07T${hm}:00+07:00`;
const row = (id, hm, iv, room) => ({ applicationId: id, start: at(hm), interviewerId: iv, roomId: room });
const short = (r) => `${r.status} ${r.body?.error?.message ?? ''} ${r.body?.error?.fields ? JSON.stringify(r.body.error.fields) : ''}`.trim();
const rowsDump = () => db('SELECT * FROM interviews ORDER BY application_id').then(JSON.stringify);
const overlap = (a, b) => Date.parse(a.start) < Date.parse(b.end) && Date.parse(b.start) < Date.parse(a.end);

// Every placed row checked against what the database says, not against the server's own helper.
async function invariantProblems(rows, slotMinutes) {
  const apps = new Map((await db('SELECT id, applicant_id, position_id, status FROM applications')).map((a) => [a.id, a]));
  const positions = await db('SELECT user_id, position_id FROM interviewer_positions');
  const availability = await db('SELECT user_id, starts_at, ends_at FROM interviewer_availability');
  const rooms = new Set((await db('SELECT room_id FROM campaign_rooms')).map((r) => r.room_id));
  const windows = await db('SELECT id, starts_at, ends_at FROM interview_windows');
  const problems = [];
  const placed = rows.filter((r) => r.start);
  for (const r of placed) {
    const app = apps.get(r.applicationId);
    const s = Date.parse(r.start);
    const e = Date.parse(r.end);
    if (app.status !== 'shortlisted') problems.push(`${r.applicationId} not shortlisted`);
    if (!positions.some((p) => p.user_id === r.interviewerId && p.position_id === app.position_id))
      problems.push(`${r.applicationId} interviewer of another position`);
    if (!availability.some((a) => a.user_id === r.interviewerId && a.starts_at.getTime() <= s && e <= a.ends_at.getTime()))
      problems.push(`${r.applicationId} outside interviewer availability`);
    if (!rooms.has(r.roomId)) problems.push(`${r.applicationId} room not in setup`);
    if (!windows.some((w) => w.starts_at.getTime() === s && e <= w.ends_at.getTime()))
      problems.push(`${r.applicationId} not inside a window`);
    if (e - s !== slotMinutes * 60000) problems.push(`${r.applicationId} duration`);
    for (const o of placed) {
      if (o.applicationId <= r.applicationId || !overlap(r, o)) continue;
      if (o.interviewerId === r.interviewerId) problems.push(`${r.applicationId}/${o.applicationId} interviewer twice`);
      if (o.roomId === r.roomId) problems.push(`${r.applicationId}/${o.applicationId} room twice`);
      if (apps.get(o.applicationId).applicant_id === app.applicant_id)
        problems.push(`${r.applicationId}/${o.applicationId} student twice`);
    }
  }
  return problems;
}

async function r5(exec) {
  seed();
  const shortlisted = (await db("SELECT id FROM applications WHERE status='shortlisted' ORDER BY id")).map((r) => r.id);
  const gen = await send('POST', `${S}/generate`, { token: exec, body: GEN });
  const rows = gen.body?.schedule?.rows ?? [];
  const ids = rows.map((r) => r.applicationId).sort();
  check('R5', 'generate answers 201 draft', '201 draft', `${gen.status} ${gen.body?.schedule?.status}`, gen.status === 201 && gen.body.schedule.status === 'draft');
  check('R5', 'only Shortlisted applications have rows', shortlisted.join(','), ids.join(','), ids.join() === shortlisted.join());
  const problems = await invariantProblems(rows, 20);
  check('R5', 'every placed row: position, availability, window, room, 20 min, no double booking', 'no problem', problems.join('; ') || 'no problem', problems.length === 0);
  const a08 = rows.find((r) => r.applicationId === 'A08');
  const [a08db] = await db("SELECT status FROM applications WHERE id='A08'");
  check('R5', 'A08 is Unassigned with a reason and stays shortlisted', 'unassigned + reason; shortlisted', `${a08?.status}: ${a08?.reason}; ${a08db.status}`, a08?.status === 'unassigned' && !!a08.reason && a08db.status === 'shortlisted');

  const before = await rowsDump();
  for (const [name, body] of [
    ['slotMinutes 25', { ...GEN, slotMinutes: 25 }],
    ['slotMinutes differs from setup', { ...GEN, slotMinutes: 30 }],
    ['slotMinutes as string', { ...GEN, slotMinutes: '20' }],
    ['wrong date', { ...GEN, date: '2026-11-08' }],
    ['end before start', { ...GEN, start: '12:00', end: '09:00' }],
    ['empty body', {}],
  ]) {
    const r = await send('POST', `${S}/generate`, { token: exec, body });
    check('R5', `generate refused: ${name}`, '400 with fields, draft unchanged', short(r), r.status === 400 && !!r.body?.error?.fields && (await rowsDump()) === before);
  }
  for (const who of [['studentA', 'studenta@clubflow.test', 'studenta-demo'], ['int-content', 'int-content@clubflow.test', 'int-content-demo']]) {
    const r = await send('POST', `${S}/generate`, { token: await login(who[1], who[2]), body: GEN });
    check('R5', `${who[0]} may not generate`, '403, unchanged', short(r), r.status === 403 && (await rowsDump()) === before);
  }

  // Only one room: two interviews may never share it.
  seed();
  await db("DELETE FROM campaign_rooms WHERE room_id <> 'r-a'");
  const one = await send('POST', `${S}/generate`, { token: exec, body: GEN });
  const p1 = await invariantProblems(one.body.schedule.rows, 20);
  const unassigned = one.body.schedule.rows.filter((r) => r.status === 'unassigned');
  check('R5', 'one room only (SQL fixture): no room double booking, unplaced rows carry a reason', 'no problem; reasons', `${p1.join('; ') || 'no problem'}; ${unassigned.length} unassigned`, p1.length === 0 && unassigned.every((r) => r.reason));

  // 30-minute setup against 20-minute windows: nothing fits, nothing is shortened.
  seed();
  await db("UPDATE campaigns SET slot_minutes = 30");
  const long = await send('POST', `${S}/generate`, { token: exec, body: { ...GEN, slotMinutes: 30 } });
  const lr = long.body?.schedule?.rows ?? [];
  check('R5', '30-minute slots in 20-minute windows (SQL fixture) are never shortened', 'all unassigned with reason', `${long.status}; ${lr.filter((r) => r.status === 'unassigned').length}/${lr.length} unassigned`, long.status === 201 && lr.length > 0 && lr.every((r) => r.status === 'unassigned' && r.reason));

  seed();
  await db("UPDATE campaigns SET slot_minutes = 15");
  const q = await send('POST', `${S}/generate`, { token: exec, body: { ...GEN, slotMinutes: 15 } });
  const p15 = await invariantProblems(q.body?.schedule?.rows ?? [], 15);
  check('R5', '15-minute slots (SQL fixture) keep every invariant', '201; no problem', `${q.status}; ${p15.join('; ') || 'no problem'}`, q.status === 201 && p15.length === 0);
}

async function r6(exec) {
  const fresh = async () => {
    seed();
    return send('POST', `${S}/generate`, { token: exec, body: GEN });
  };
  const patch = (rows) => send('PATCH', S, { token: exec, body: { rows } });
  const get = (r, id) => r.body?.schedule?.rows.find((x) => x.applicationId === id);
  const names = (r, a, b) => {
    const x = get(r, a);
    const y = get(r, b);
    return {
      ok: r.status === 200 && x?.status === 'conflict' && y?.status === 'conflict' && x.reason.includes(b) && y.reason.includes(a),
      actual: `${r.status}; ${a}=${x?.status} "${x?.reason}"; ${b}=${y?.status} "${y?.reason}"`,
    };
  };

  await fresh();
  let r = await patch([row('A01', '09:00', 'u-int-content', 'r-b'), row('A02', '09:00', 'u-int-comms', 'r-c')]);
  let n = names(r, 'A01', 'A02');
  check('R6', 'A01 and A02 moved to 09:00-09:20 are both Conflict naming each other', 'both conflict, cross-named', n.actual, n.ok);
  const reread = await send('GET', S, { token: exec });
  check('R6', 'conflict persists on a new GET', 'same two conflicts', names(reread, 'A01', 'A02').actual, names(reread, 'A01', 'A02').ok);

  await fresh();
  r = await patch([row('A07', '09:00', 'u-int-content', 'r-c')]);
  n = names(r, 'A07', 'A03');
  check('R6', 'one interviewer twice at once', 'A07 and A03 conflict', n.actual, n.ok);

  await fresh();
  r = await patch([row('A01', '09:40', 'u-int-content', 'r-a')]);
  n = names(r, 'A01', 'A02');
  check('R6', 'one room twice at once (A01 into A02 room/time)', 'both conflict', n.actual, n.ok);

  await fresh();
  r = await patch([row('A01', '10:00', 'u-int-content', 'r-a')]);
  check('R6', 'moving to a free slot leaves no conflict (control)', '200, A01 proposed', `${r.status} ${get(r, 'A01')?.status}`, r.status === 200 && get(r, 'A01')?.status === 'proposed' && r.body.schedule.rows.every((x) => x.status !== 'conflict'));
  await patch([row('A01', '09:00', 'u-int-content', 'r-a')]);
  r = await patch([row('A01', '10:00', 'u-int-content', 'r-a')]);
  check('R6', 'resolving a conflict clears both rows', 'no conflict left', `${r.status}; ${r.body.schedule.rows.filter((x) => x.status === 'conflict').length} conflicts`, r.status === 200 && r.body.schedule.rows.every((x) => x.status !== 'conflict'));

  await fresh();
  const before = await rowsDump();
  for (const [name, rows] of [
    ['interviewer of another position', [row('A01', '09:20', 'u-int-comms', 'r-b')]],
    ['interviewer not available', [row('A02', '10:20', 'u-int-comms', 'r-a')]],
    ['window the applicant did not choose', [row('A01', '11:00', 'u-int-content', 'r-a')]],
    ['unknown room', [row('A01', '09:20', 'u-int-content', 'r-zzz')]],
    ['not a row of the draft', [row('A09', '09:20', 'u-int-comms', 'r-a')]],
    ['start between windows', [row('A01', '09:10', 'u-int-content', 'r-a')]],
    ['one valid and one invalid row', [row('A01', '10:00', 'u-int-content', 'r-a'), row('A02', '10:20', 'u-int-comms', 'r-a')]],
    ['wrong types', [{ applicationId: ['A01'], start: 5, interviewerId: {}, roomId: null }]],
    ['null item', [null]],
    ['empty rows', []],
    ['rows not an array', 'x'],
  ]) {
    const x = await patch(rows);
    check('R6', `edit refused: ${name}`, '400, draft unchanged', short(x), x.status === 400 && (await rowsDump()) === before);
  }
  const dup = await patch([row('A01', '10:00', 'u-int-content', 'r-a'), row('A01', '10:20', 'u-int-content', 'r-a')]);
  check('R6', 'same application twice in one request (contract: one per application)', '400', short(dup), dup.status === 400);
}

// Screening through route 04 when the build has it, else SQL.
async function screen(exec, id, status, how) {
  const r = await send('PATCH', `/api/applications/${id}/screening`, { token: exec, body: { status } });
  if (r.status === 200) return how.add('API');
  await db('UPDATE applications SET status = $1 WHERE id = $2', [status, id]);
  how.add(`SQL (screening route answered ${r.status})`);
}

async function r7(exec) {
  const confirm = () => send('POST', `${S}/confirm`, { token: exec });
  const how = new Set();
  const status = async () => (await db('SELECT status FROM schedules'))[0].status;
  const refused = async (name, ...words) => {
    const r = await confirm();
    const msg = r.body?.error?.message ?? '';
    check('R7', name, `409 naming ${words.join(', ')}; not confirmed`, short(r), r.status === 409 && words.every((w) => msg.includes(w)) && (await status()) !== 'confirmed');
  };
  seed();
  await refused('confirm before any draft', 'Generate');
  await send('POST', `${S}/generate`, { token: exec, body: GEN });
  await refused('open campaign, Pending Review and Unassigned', 'still accepts applications', 'A12', 'A13', 'A08');
  const closed = await send('POST', '/api/executive/campaigns/sab-2026/close-applications', { token: exec });
  check('R7', 'close applications', '200', short(closed), closed.status === 200);
  await refused('closed but still Pending Review', 'A12', 'A13');
  await screen(exec, 'A12', 'shortlisted', how);
  await screen(exec, 'A13', 'rejected', how);
  await refused('Shortlisted after the draft has no row', 'A12', 'generate');
  await send('POST', `${S}/generate`, { token: exec, body: GEN });
  await refused('A08 Unassigned', 'A08');
  const setup = (await send('GET', '/api/executive/campaigns/sab-2026/interview-setup', { token: exec })).body.setup;
  const putBody = {
    interviewDate: setup.interviewDate,
    interviewWindows: setup.interviewWindows,
    slotMinutes: setup.slotMinutes,
    roomIds: setup.roomIds,
    assignments: setup.assignments.map((a) => ({
      interviewerId: a.interviewerId,
      positionIds: a.positionIds,
      availability: a.interviewerId === 'u-int-events' ? [{ start: at('09:00'), end: at('11:20') }] : a.availability,
    })),
  };
  const put = await send('PUT', '/api/executive/campaigns/sab-2026/interview-setup', { token: exec, body: putBody });
  check('R7', 'extend Event Operations availability before confirm', '200', short(put), put.status === 200);
  let p = await send('PATCH', S, { token: exec, body: { rows: [row('A08', '11:00', 'u-int-events', 'r-a'), row('A02', '09:20', 'u-int-comms', 'r-c')] } });
  check('R7', 'prepare a Conflict', '200', short(p), p.status === 200);
  await refused('Conflict remains', 'A01', 'A02');
  p = await send('PATCH', S, { token: exec, body: { rows: [row('A02', '09:40', 'u-int-comms', 'r-a')] } });
  const left = p.body.schedule.rows.filter((x) => x.status !== 'proposed').map((x) => `${x.applicationId}:${x.status}`);
  const ok = await confirm();
  check('R7', 'confirm succeeds when every condition holds (control)', '200 confirmed', `${short(ok)} left=${left}`, ok.status === 200 && ok.body.schedule.status === 'confirmed' && !!ok.body.schedule.confirmedAt);

  const tables = ['campaigns', 'positions', 'interview_windows', 'campaign_rooms', 'interviewer_positions', 'interviewer_availability', 'applications', 'schedules', 'interviews'];
  const dump = async () => {
    const parts = [];
    for (const t of tables) parts.push(JSON.stringify((await db(`SELECT * FROM ${t}`)).map((x) => JSON.stringify(x)).sort()));
    return parts.join('\n');
  };
  const frozen = await dump();
  const draft = (await send('GET', '/api/executive/campaigns/sab-2026', { token: exec })).body.campaign;
  for (const [name, method, path, body] of [
    ['edit the schedule', 'PATCH', S, { rows: [row('A02', '09:40', 'u-int-comms', 'r-b')] }],
    ['generate again', 'POST', `${S}/generate`, GEN],
    ['confirm again', 'POST', `${S}/confirm`],
    ['save campaign draft', 'PUT', '/api/executive/campaigns/sab-2026/draft', draft],
    ['publish campaign', 'POST', '/api/executive/campaigns/sab-2026/publish', draft],
    ['close applications', 'POST', '/api/executive/campaigns/sab-2026/close-applications'],
    ['save interview setup', 'PUT', '/api/executive/campaigns/sab-2026/interview-setup', putBody],
    ['screen an application (route 04)', 'PATCH', '/api/applications/A12/screening', { status: 'rejected' }],
    ['edit an application note (route 04)', 'PATCH', '/api/applications/A01/note', { note: 'changed after confirm' }],
  ]) {
    const r = await send(method, path, { token: exec, body });
    const missing = r.status === 404 && path.startsWith('/api/applications') && /No endpoint/.test(r.body?.error?.message ?? '');
    const same = (await dump()) === frozen;
    check('R7', `after Confirm: ${name}`, '409, nothing changes', `${short(r)}; unchanged=${same}${missing ? ' [route not on this build]' : ''}`, r.status === 409 && same);
    if (missing) results.at(-1).verdict = 'N/A';
  }
  const create = new FormData();
  create.set('campaignId', 'sab-2026');
  create.set('positionId', 'p-events');
  const res = await fetch(`${base}/api/applications`, { method: 'POST', headers: { Authorization: `Bearer ${await login('studenta@clubflow.test', 'studenta-demo')}` }, body: create });
  const same = (await dump()) === frozen;
  check('R7', 'after Confirm: submit a new application (route 04)', 'refused (409/400), nothing changes', `${res.status}; unchanged=${same}`, [400, 409].includes(res.status) && same);
  if (res.status === 404) results.at(-1).verdict = 'N/A';
  return [...how];
}

async function s1(exec) {
  seed();
  const users = (await db('SELECT count(*)::int n FROM users'))[0].n;
  const attacks = ["' OR '1'='1", "'; DROP TABLE users; --"];
  for (const a of attacks) {
    for (const body of [{ email: a, password: a }, { email: 'exec@clubflow.test', password: a }, { email: a, password: 'exec-demo' }]) {
      const r = await send('POST', '/api/auth/login', { body });
      check('S1', `sign-in ${JSON.stringify(body)}`, '400/401, no token', short(r), [400, 401].includes(r.status) && !r.body?.token);
    }
    for (const path of [
      `/api/campaigns/${encodeURIComponent(a)}`,
      `/api/campaigns/${encodeURIComponent(a)}/schedule`,
      `/api/campaigns/${encodeURIComponent(a)}/results`,
      `/api/executive/campaigns/${encodeURIComponent(a)}`,
    ]) {
      const r = await send('GET', path, { token: exec });
      check('S1', `path value ${a} in ${path.split('/').slice(1, 3).join('/')}…${path.split('/').pop().slice(0, 8)}`, '404/400', short(r), [400, 404].includes(r.status));
    }
    const list = await send('GET', `/api/campaigns?search=${encodeURIComponent(a)}&sort=${encodeURIComponent(a)}`);
    const plain = await send('GET', '/api/campaigns');
    check('S1', `unknown query ${a} on the public campaign list`, 'no 500, no more than without it', `${list.status}; same=${list.text === plain.text}`, list.status < 500 && list.text.length <= plain.text.length);
  }
  for (const [name, body] of [
    ['object operators', { email: { $ne: null }, password: { $ne: null } }],
    ['array values', { email: ['exec@clubflow.test'], password: ['exec-demo'] }],
  ]) {
    const r = await send('POST', '/api/auth/login', { body });
    check('S1', `sign-in ${name}`, '400', short(r), r.status === 400);
  }
  for (const [name, method, path, opts] of [
    ['NUL byte in sign-in e-mail', 'POST', '/api/auth/login', { body: { email: 'a\u0000b@x.test', password: 'x' } }],
    ['NUL byte in campaign id (public)', 'GET', '/api/campaigns/%00', {}],
    ['NUL byte in schedule campaign id', 'GET', '/api/campaigns/%00/schedule', { token: exec }],
    ['NUL byte in results campaign id', 'GET', '/api/campaigns/%00/results', { token: exec }],
  ]) {
    const r = await send(method, path, opts);
    check('S1', `hostile input: ${name}`, 'not 500', short(r), r.status < 500);
  }
  const after = (await db('SELECT count(*)::int n FROM users'))[0].n;
  check('S1', 'users table intact', String(users), String(after), users === after);
}

async function s2() {
  for (const name of ['JWT_SECRET', 'DATABASE_URL']) {
    const e = { ...env, PORT: String(port + 100) };
    delete e[name];
    const r = spawnSync(process.execPath, ['src/server.js'], { cwd: serverDir, env: e, encoding: 'utf8', timeout: 15000 });
    check('S2', `start without ${name}`, 'exits non-zero with a message', `exit ${r.status}: ${(r.stderr || r.stdout).trim().slice(0, 140)}`, r.status !== 0 && r.status !== null && (r.stderr || '').includes(name));
  }
}

async function s3(exec) {
  const origin = 'http://attacker.example';
  for (const [method, path, opts] of [
    ['GET', '/api/campaigns', {}],
    ['POST', '/api/auth/login', { body: { email: 'exec@clubflow.test', password: 'exec-demo' } }],
    ['GET', S, { token: exec }],
    ['OPTIONS', S, { headers: { 'Access-Control-Request-Method': 'PATCH', 'Access-Control-Request-Headers': 'authorization' } }],
    ['OPTIONS', '/api/auth/login', { headers: { 'Access-Control-Request-Method': 'POST' } }],
    ['GET', '/api/nowhere', {}],
  ]) {
    const r = await send(method, path, { ...opts, headers: { ...opts.headers, Origin: origin } });
    const cors = [...r.headers].filter(([k]) => k.startsWith('access-control-'));
    const acao = r.headers.get('access-control-allow-origin');
    check('S3', `${method} ${path} with attacker Origin`, 'no ACAO * and no echo', `${r.status}; ${cors.length ? JSON.stringify(cors) : 'no CORS header'}`, acao !== '*' && acao !== origin);
  }
}

seed();
const server = spawn(process.execPath, ['src/server.js'], { cwd: serverDir, env });
server.stdout.on('data', (d) => (serverLog += d));
server.stderr.on('data', (d) => (serverLog += d));
try {
  for (let i = 0; i < 100; i++) {
    try {
      await fetch(`${base}/api/campaigns`);
      break;
    } catch {
      await new Promise((ok) => setTimeout(ok, 100));
    }
  }
  const exec = await login('exec@clubflow.test', 'exec-demo');
  await r5(exec);
  await r6(exec);
  const screening = await r7(exec);
  await s1(exec);
  await s2();
  await s3(exec);
  const head = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: serverDir, encoding: 'utf8' }).stdout.trim();
  const count = (v) => results.filter((r) => r.verdict === v).length;
  const summary = { head, screening, pass: count('PASS'), fail: count('FAIL'), notApplicable: count('N/A') };
  writeFileSync(out, JSON.stringify({ summary, results, serverErrors: serverLog.split('\n').filter((l) => /error/i.test(l)).slice(0, 20) }, null, 1));
  console.log(JSON.stringify(summary));
  for (const r of results.filter((x) => x.verdict !== 'PASS')) console.log(JSON.stringify(r));
} finally {
  server.kill();
}
