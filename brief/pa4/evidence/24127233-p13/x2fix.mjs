// Targeted re-check of the two X2 findings (#113) on one server build. Usage: node x2fix.mjs <server dir> <out.json>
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
  return o;
};
const send = async (method, path, { token, body } = {}) => {
  const r = await fetch(base + path, { method, headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(body && { 'Content-Type': 'application/json' }) }, body: body && JSON.stringify(body) });
  const text = await r.text();
  return { status: r.status, body: JSON.parse(text), text };
};
const results = [];
const check = (code, name, pass, actual) => results.push({ code, name, verdict: pass ? 'PASS' : 'FAIL', actual });
const seed = spawnSync(process.execPath, ['src/seed.js'], { cwd: dir, encoding: 'utf8' });
if (seed.status !== 0) throw new Error(seed.stderr);
const server = spawn(process.execPath, ['src/server.js'], { cwd: dir, stdio: 'ignore' });
try {
  for (let i = 0; ; i++) { try { await fetch(base + '/api/x'); break; } catch (e) { if (i > 50) throw e; await new Promise((r) => setTimeout(r, 100)); } }
  await client.connect();
  const login = await send('POST', '/api/auth/login', { body: { email: 'exec@clubflow.test', password: 'exec-demo' } });
  const token = login.body.token;
  if (!token) throw new Error('login failed: ' + login.text);
  const S = '/api/campaigns/sab-2026/schedule';
  const at = (h) => `2026-11-07T${h}:00+07:00`;
  const row = (h, roomId) => ({ applicationId: 'A03', start: at(h), interviewerId: 'u-int-content', roomId });
  const gen = await send('POST', `${S}/generate`, { token, body: { date: '2026-11-07', start: '09:00', end: '12:00', slotMinutes: 20 } });
  if (gen.status !== 201) throw new Error('generate: ' + gen.text);
  for (const [name, rows] of [
    ['A03 twice, different times', [row('10:00', 'r-a'), row('10:20', 'r-a')]],
    ['A03 twice, identical rows', [row('10:00', 'r-a'), row('10:00', 'r-a')]],
  ]) {
    const before = await dump(), get = (await send('GET', S, { token })).text;
    const r = await send('PATCH', S, { token, body: { rows } });
    const same = JSON.stringify(await dump()) === JSON.stringify(before) && (await send('GET', S, { token })).text === get;
    check('R6', name, r.status === 400 && r.body.error?.code === 'VALIDATION_ERROR' && !!r.body.error.fields?.['rows[1].applicationId'] && same, `${r.status} ${r.text}; all tables and GET unchanged=${same}`);
  }
  const ok = await send('PATCH', S, { token, body: { rows: [row('10:00', 'r-a')] } });
  const moved = ok.body.schedule?.rows.find((x) => x.applicationId === 'A03')?.start === at('10:00');
  check('R6', 'control: the same row once is saved', ok.status === 200 && moved, `${ok.status}; moved=${moved}`);
  for (const [name, method, path, opt] of [
    ['NUL in sign-in e-mail', 'POST', '/api/auth/login', { body: { email: 'a\u0000b@x.test', password: 'x' } }],
    ['NUL in public campaign id', 'GET', '/api/campaigns/%00', {}],
    ['NUL in schedule campaign id', 'GET', '/api/campaigns/%00/schedule', { token }],
    ['NUL in results campaign id', 'GET', '/api/campaigns/%00/results', { token }],
  ]) {
    const before = JSON.stringify(await dump());
    const r = await send(method, path, opt);
    const same = JSON.stringify(await dump()) === before;
    check('S1', name, r.status === 400 && r.body.error?.code === 'VALIDATION_ERROR' && !r.body.token && same, `${r.status} ${r.text}; all tables unchanged=${same}`);
  }
  const alive = await send('GET', S, { token });
  check('S1', 'control: server still answers', alive.status === 200, String(alive.status));
} finally {
  await client.end().catch(() => {});
  server.kill();
}
writeFileSync(out, JSON.stringify({ head, aiAssisted: true, humanRun: false, results }, null, 2) + '\n');
for (const r of results) console.log(r.verdict, r.code, r.name, '|', r.actual);
