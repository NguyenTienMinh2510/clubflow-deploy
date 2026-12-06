import { spawn, spawnSync } from 'node:child_process';
const cwd = process.argv[2];
const env = { ...process.env, DATABASE_URL: 'postgres://x2@127.0.0.1:54741/x2', JWT_SECRET: 'x'.repeat(40) + Math.random(), PORT: '3987', UPLOAD_DIR: process.argv[3], APP_TODAY: '2026-10-20T10:00:00+07:00' };
spawnSync(process.execPath, ['src/seed.js'], { cwd, env, stdio: 'inherit' });
const server = spawn(process.execPath, ['src/server.js'], { cwd, env });
await new Promise((ok) => setTimeout(ok, 1200));
const base = 'http://127.0.0.1:3987';
const tok = async (e, p) => (await (await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: e, password: p }) })).json()).token;
const exec = await tok('exec@clubflow.test', 'exec-demo');
const a = await tok('studenta@clubflow.test', 'studenta-demo');
const iv = await tok('int-content@clubflow.test', 'int-content-demo');
const hit = async (label, method, path, token, body) => {
  const form = body instanceof FormData;
  const r = await fetch(base + path, { method, headers: { Authorization: 'Bearer ' + token, ...(body && !form ? { 'Content-Type': 'application/json' } : {}) }, body: form ? body : body && JSON.stringify(body) });
  console.log(r.status, label, (await r.text()).slice(0, 160));
};
await hit('GET app id NUL', 'GET', '/api/applications/%00', exec);
await hit('GET cv id NUL', 'GET', '/api/applications/%00/cv', exec);
await hit('list campaignId NUL', 'GET', '/api/applications?campaignId=%00', exec);
await hit('list q NUL', 'GET', '/api/applications?campaignId=sab-2026&q=%00', exec);
await hit('list positionId NUL', 'GET', '/api/applications?campaignId=sab-2026&positionId=%00', exec);
await hit('statistics NUL', 'GET', '/api/applications/statistics?campaignId=%00', exec);
await hit('export NUL', 'GET', '/api/applications/export.csv?campaignId=%00', exec);
await hit('note NUL', 'PATCH', '/api/applications/A01/note', exec, { note: 'a\u0000b' });
await hit('screening id NUL', 'PATCH', '/api/applications/%00/screening', exec, { status: 'shortlisted' });
await hit('screening reason NUL', 'PATCH', '/api/applications/A01/screening', exec, { status: 'rejected', rejectionReason: 'a\u0000' });
await hit('interview id NUL', 'GET', '/api/interviews/%00', iv);
await hit('assessment id NUL get', 'GET', '/api/interviews/%00/assessment', exec);
await hit('assessment id NUL post', 'POST', '/api/interviews/%00/assessment', iv, { comment: 'x' });
const pdf = new Blob(['%PDF-1.4\n%%EOF'], { type: 'application/pdf' });
for (const [name, extra] of [['statement NUL', { statement: 'a\u0000b' }], ['email NUL', { email: 'a\u0000@x.test' }], ['phone NUL', { phone: '0901\u0000' }], ['filename ok', {}]]) {
  const f = new FormData();
  const v = { campaignId: 'sab-2026', positionId: 'p-events', email: 'studenta@clubflow.test', phone: '0901 234 501', statement: 'I want to help.', ...extra };
  for (const [k, x] of Object.entries(v)) f.set(k, x);
  for (const w of ['w-0900','w-0920','w-0940']) f.append('windowIds', w);
  f.set('cv', pdf, 'cv.pdf');
  await hit('submit ' + name, 'POST', '/api/applications', a, f);
}
server.kill();
