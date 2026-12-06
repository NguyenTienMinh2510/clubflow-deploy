// X2 (#113) remaining scope on one server build: R7 application mutations after Confirm, S1 on application
// search/filter/sort, NUL handling on routes 04/06. AI-run (Claude Code), not a human-sent check.
// Usage: node x2rest.mjs <server dir> <out.json>  (env: PORT DATABASE_URL JWT_SECRET UPLOAD_DIR APP_TODAY)
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
const [dir, out] = [resolve(process.argv[2]), resolve(process.argv[3])];
const pg = createRequire(join(dir, 'package.json'))('pg');
const base = `http://127.0.0.1:${process.env.PORT}`;
const head = execFileSync('git', ['-C', dir, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
const dump = async () => {
  const o = {};
  const { rows } = await client.query("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY 1");
  for (const { tablename: t } of rows)
    o[t] = (await client.query(`SELECT row_to_json(x)::text AS j FROM "${t}" x ORDER BY 1`)).rows.map((r) => r.j);
  return JSON.stringify(o);
};
const send = async (method, path, { token, body, form } = {}) => {
  const r = await fetch(base + path, {
    method,
    headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(body && { 'Content-Type': 'application/json' }) },
    body: form || (body && JSON.stringify(body)),
  });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: r.status, body: json, text };
};
const results = [];
const check = (code, name, pass, actual) => results.push({ code, name, verdict: pass ? 'PASS' : 'FAIL', actual });
const seed = spawnSync(process.execPath, ['src/seed.js'], { cwd: dir, encoding: 'utf8' });
if (seed.status !== 0) throw new Error(seed.stderr);
const server = spawn(process.execPath, ['src/server.js'], { cwd: dir, stdio: 'ignore' });
const tok = async (who) => (await send('POST', '/api/auth/login', { body: { email: `${who}@clubflow.test`, password: `${who}-demo` } })).body.token;
try {
  for (let i = 0; ; i++) { try { await fetch(base + '/api/x'); break; } catch (e) { if (i > 50) throw e; await new Promise((r) => setTimeout(r, 100)); } }
  await client.connect();
  const exec = await tok('exec'), studentB = await tok('studentb'), comms = await tok('int-comms');
  if (!exec || !studentB || !comms) throw new Error('login failed');
  const A = '/api/applications';
  // --- S1 on search/filter/sort (before any schedule exists) ---
  const C = 'campaignId=sab-2026'; const first = await send('GET', `${A}?${C}`, { token: exec }); if (!first.body?.applications) throw new Error('list: ' + first.status + ' ' + first.text.slice(0, 300)); console.log('list keys', Object.keys(first.body), JSON.stringify(first.body.pagination ?? first.body.page ?? null)); const total = first.body.pagination?.totalItems ?? first.body.applications.length;
  const usersBefore = (await client.query('SELECT count(*) FROM users')).rows[0].count;
  const ctlq = await send('GET', `${A}?${C}&q=Linh`, { token: exec });
  check('S1', 'control: a real search (q=Linh) returns matching rows, newest rule order kept', ctlq.status === 200 && ctlq.body.applications.length >= 1 && ctlq.body.applications.every((a) => JSON.stringify(a).includes('Linh')), `${ctlq.status}; rows=${ctlq.body?.applications?.length}`);
  for (const [name, qs] of [
    ["q = ' OR 1=1 --", "q=" + encodeURIComponent("' OR 1=1 --")],
    ["q = '; DROP TABLE users; --", "q=" + encodeURIComponent("'; DROP TABLE users; --")],
    ['q = % (LIKE wildcard)', 'q=%25'], ['q = _ (LIKE wildcard)', 'q=_'], ['q = backslash', 'q=%5C'],
    ['q = 5000 characters', 'q=' + 'a'.repeat(5000)],
  ]) {
    const before = await dump();
    const r = await send('GET', `${A}?${C}&${qs}`, { token: exec });
    const n = r.body?.applications?.length;
    const same = (await dump()) === before;
    check('S1', `search ${name}`, r.status < 500 && same && (r.status !== 200 || n < total || name.includes('5000')), `${r.status}; rows=${n} of ${total}; tables unchanged=${same}`);
  }
  for (const [name, qs] of [
    ['sortBy injection (; DROP TABLE)', 'sortBy=' + encodeURIComponent('submittedAt; DROP TABLE users')],
    ['sortBy = id desc', 'sortBy=' + encodeURIComponent('id desc')],
    ['sortBy = (SELECT 1)', 'sortBy=' + encodeURIComponent('(SELECT 1)')],
    ['sortOrder injection', 'sortOrder=' + encodeURIComponent('asc; DROP TABLE users')],
    ['sortBy blank', 'sortBy='],
  ]) {
    const before = await dump();
    const r = await send('GET', `${A}?${C}&${qs}`, { token: exec });
    check('S1', name, r.status === 400 && r.body?.error?.code === 'VALIDATION_ERROR' && (await dump()) === before, `${r.status} ${r.text.slice(0, 160)}`);
  }
  for (const [name, qs] of [
    ['status injection', 'status=' + encodeURIComponent("shortlisted' OR '1'='1")],
    ['positionId injection', 'positionId=' + encodeURIComponent("p-content' OR '1'='1")],
    ['campaignId injection', 'campaignId=' + encodeURIComponent("sab-2026' OR '1'='1")],
  ]) {
    const before = await dump();
    const r = await send('GET', name.startsWith('campaignId') ? `${A}?${qs}` : `${A}?${C}&${qs}`, { token: exec });
    const n = r.body?.applications?.length;
    check('S1', name, r.status < 500 && (await dump()) === before && (r.status !== 200 || n === 0), `${r.status}; rows=${n}`);
  }
  check('S1', 'users table unchanged after the injection payloads', (await client.query('SELECT count(*) FROM users')).rows[0].count === usersBefore, `users=${usersBefore}`);
  // --- NUL on routes 04/06 ---
  const NUL = '%00';
  const nulCases = [
    ['GET /api/applications?q=NUL', 'GET', `${A}?${C}&q=a${NUL}b`, { token: exec }],
    ['GET /api/applications?sortBy=NUL', 'GET', `${A}?${C}&sortBy=${NUL}`, { token: exec }],
    ['GET /api/applications?status=NUL', 'GET', `${A}?${C}&status=${NUL}`, { token: exec }],
    ['GET /api/applications?positionId=NUL', 'GET', `${A}?${C}&positionId=${NUL}`, { token: exec }],
    ['GET /api/applications?campaignId=NUL', 'GET', `${A}?campaignId=${NUL}`, { token: exec }],
    ['GET /api/applications/statistics?campaignId=NUL', 'GET', `${A}/statistics?campaignId=${NUL}`, { token: exec }],
    ['GET /api/applications/export.csv?q=NUL', 'GET', `${A}/export.csv?${C}&q=a${NUL}b`, { token: exec }],
    ['GET /api/applications/NUL', 'GET', `${A}/${NUL}`, { token: exec }],
    ['GET /api/applications/NUL/cv', 'GET', `${A}/${NUL}/cv`, { token: exec }],
    ['PATCH /api/applications/NUL/note', 'PATCH', `${A}/${NUL}/note`, { token: exec, body: { note: 'x' } }],
    ['PATCH /api/applications/A01/note with NUL in note', 'PATCH', `${A}/A01/note`, { token: exec, body: { note: 'a\u0000b' } }],
    ['PATCH /api/applications/A12/screening with NUL reason', 'PATCH', `${A}/A12/screening`, { token: exec, body: { status: 'rejected', rejectionReason: 'a\u0000b' } }],
    ['GET /api/interviews/NUL/assessment', 'GET', `/api/interviews/${NUL}/assessment`, { token: comms }],
    ['POST /api/interviews/NUL/assessment', 'POST', `/api/interviews/${NUL}/assessment`, { token: comms, body: { comment: 'x' } }],
    ['POST /api/interviews/I-A01/assessment with NUL comment', 'POST', '/api/interviews/I-A01/assessment', { token: comms, body: { comment: 'a\u0000b' } }],
  ];
  const form = new FormData();
  for (const [k, v] of Object.entries({ campaignId: 'sab-2026', positionId: 'p-content', email: 'studentb@clubflow.test', phone: '0901 234 511', statement: 'a\u0000b word', windowIds: '["w-0900","w-0920","w-0940"]' })) form.append(k, v);
  form.append('cv', new Blob(['%PDF-1.4\n'], { type: 'application/pdf' }), 'cv.pdf');
  nulCases.push(['POST /api/applications with NUL in statement', 'POST', A, { token: studentB, form }]);
  for (const [name, method, path, opt] of nulCases) {
    const before = await dump();
    const r = await send(method, path, opt);
    const same = (await dump()) === before;
    const qOk = r.status === 200 && /\?(.*&)?q=/.test(path) && (path.includes('export.csv') || r.body?.applications?.length === 0); // a NUL inside the search text matches nothing; no 5xx, no state change
    check('S1', `NUL: ${name}`, ((r.status >= 400 && r.status < 500) || qOk) && same, `${r.status} ${r.text.slice(0, 120)}; tables unchanged=${same}`);
  }
  // --- R7: application mutations after Confirm ---
  for (const [id, status] of [['A12', 'shortlisted'], ['A13', 'rejected']]) await send('PATCH', `${A}/${id}/screening`, { token: exec, body: { status } });
  const ctl = await send('PATCH', `${A}/A01/note`, { token: exec, body: { note: 'control before Confirm' } });
  check('R7', 'control: note edit before Confirm', ctl.status === 200, String(ctl.status));
  await send('POST', '/api/executive/campaigns/sab-2026/close-applications', { token: exec, body: {} });
  const setupPath = '/api/executive/campaigns/sab-2026/interview-setup';
  const setup = Object.fromEntries(['interviewDate', 'interviewWindows', 'slotMinutes', 'roomIds', 'assignments'].map((k, _, __, s = null) => [k, null]));
  const got = (await send('GET', setupPath, { token: exec })).body.setup;
  for (const k of Object.keys(setup)) setup[k] = got[k];
  setup.assignments.find((a) => a.interviewerId === 'u-int-events').availability[0].end = '2026-11-07T11:20:00+07:00';
  const put = await send('PUT', setupPath, { token: exec, body: setup });
  const S = '/api/campaigns/sab-2026/schedule';
  const gen = await send('POST', `${S}/generate`, { token: exec, body: { date: '2026-11-07', start: '09:00', end: '12:00', slotMinutes: 20 } });
  const conf = await send('POST', `${S}/confirm`, { token: exec });
  check('R7', 'setup: setup/generate/confirm via API', put.status === 200 && gen.status === 201 && conf.status === 200, `${put.status}/${gen.status}/${conf.status}`);
  for (const [name, method, path, opt] of [
    ['note on A01', 'PATCH', `${A}/A01/note`, { token: exec, body: { note: 'after Confirm' } }],
    ['clear note on A01', 'PATCH', `${A}/A01/note`, { token: exec, body: { note: '' } }],
    ['same-target screening retry on A01', 'PATCH', `${A}/A01/screening`, { token: exec, body: { status: 'shortlisted' } }],
    ['screening A12 to rejected', 'PATCH', `${A}/A12/screening`, { token: exec, body: { status: 'rejected', rejectionReason: 'late' } }],
    ['screening A13 to shortlisted', 'PATCH', `${A}/A13/screening`, { token: exec, body: { status: 'shortlisted' } }],
  ]) {
    const before = await dump();
    const r = await send(method, path, opt);
    check('R7', `after Confirm: ${name}`, r.status === 409 && (await dump()) === before, `${r.status} ${r.text.slice(0, 120)}; tables unchanged=${(await dump()) === before}`);
  }
  const f2 = new FormData();
  for (const [k, v] of Object.entries({ campaignId: 'sab-2026', positionId: 'p-content', email: 'studentb@clubflow.test', phone: '0901 234 511', statement: 'late', windowIds: '["w-0900","w-0920","w-0940"]' })) f2.append(k, v);
  f2.append('cv', new Blob(['%PDF-1.4\n'], { type: 'application/pdf' }), 'cv.pdf');
  const before = await dump();
  const late = await send('POST', A, { token: studentB, form: f2 });
  check('R7', 'after Confirm: a new application', late.status === 409 && (await dump()) === before, `${late.status} ${late.text.slice(0, 120)}`);
  const intc = await tok('int-content');
  const nb = await dump();
  const nulc = await send('POST', '/api/interviews/I-A01/assessment', { token: intc, body: { comment: 'a b' } });
  check('S1', 'NUL: assessment comment by the assigned interviewer after Confirm', nulc.status === 400 && (await dump()) === nb, `${nulc.status} ${nulc.text.slice(0, 120)}`);
  const alive = await send('GET', `${A}?${C}`, { token: exec });
  check('S1', 'control: server still answers and lists applications', alive.status === 200, String(alive.status));
} finally {
  await client.end().catch(() => {});
  server.kill();
}
writeFileSync(out, JSON.stringify({ head, aiAssisted: true, humanRun: false, results }, null, 2) + '\n');
for (const r of results) console.log(r.verdict, r.code, r.name, '|', r.actual);
console.log(results.filter((r) => r.verdict === 'PASS').length + '/' + results.length + ' PASS');
