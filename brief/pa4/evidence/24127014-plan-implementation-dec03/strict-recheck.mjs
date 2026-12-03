// Run from the checkout under review. DATABASE_URL must name a disposable database.
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';

const root = process.cwd();
const out = resolve(process.env.REVIEW_OUTPUT);
const file = process.argv[2];
assert.ok(process.env.DATABASE_URL, 'Set a disposable DATABASE_URL. This runner reseeds it.');
assert.ok(process.env.REVIEW_UPLOAD_DIR, 'Set REVIEW_UPLOAD_DIR outside the evidence directory.');
assert.ok(['02-campaigns.md', '03-interview-setup.md'].includes(file));
mkdirSync(out, { recursive: true });
const socket = createServer();
await new Promise((done) => socket.listen(0, '127.0.0.1', done));
const port = socket.address().port;
await new Promise((done) => socket.close(done));
const env = { ...process.env, PORT: String(port), JWT_SECRET: randomUUID(),
  APP_TODAY: '2026-10-20T10:00:00+07:00', UPLOAD_DIR: resolve(process.env.REVIEW_UPLOAD_DIR) };
writeFileSync(resolve(out, 'seed.txt'), execFileSync(process.execPath, ['src/seed.js'], {
  cwd: resolve(root, 'server'), env, encoding: 'utf8', windowsHide: true,
}));
const server = spawn(process.execPath, ['server/src/server.js'], {
  cwd: root, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
});
let log = '';
server.stdout.on('data', (chunk) => { log += chunk; });
server.stderr.on('data', (chunk) => { log += chunk; });
try {
  let ready = false;
  for (let attempt = 0; attempt < 100; attempt++) {
    assert.equal(server.exitCode, null, 'API exited before becoming ready');
    try {
      const response = await fetch(`http://127.0.0.1:${port}/api/campaigns`);
      if (response.ok) { ready = true; break; }
    } catch { /* Cold startup: try again. */ }
    await new Promise((done) => setTimeout(done, 100));
  }
  assert.ok(ready, 'API did not become ready');
  const checker = spawn(process.execPath, ['tools/contract-check.mjs', '--base',
    `http://127.0.0.1:${port}`, '--strict-values', '--only', file,
    '--json', resolve(out, 'contract.json')], {
    cwd: root, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  checker.stdout.on('data', (chunk) => { output += chunk; });
  checker.stderr.on('data', (chunk) => { output += chunk; });
  const exitCode = await new Promise((done, reject) => {
    checker.once('error', reject);
    checker.once('exit', done);
  });
  writeFileSync(resolve(out, 'checker.txt'), output);
  const receipt = { file, exitCode, strictValues: true, head: execFileSync('git',
    ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8', windowsHide: true }).trim() };
  writeFileSync(resolve(out, 'receipt.json'), JSON.stringify(receipt, null, 2));
  console.log(JSON.stringify(receipt));
  assert.equal(exitCode, 0, output);
} finally {
  if (server.exitCode === null) {
    const stopped = new Promise((done) => server.once('exit', done));
    server.kill();
    await stopped;
  }
  writeFileSync(resolve(out, 'server.txt'), log);
}
