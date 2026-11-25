// Temporary integration assembly only. Never edits the coordinator's server or A3 source.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('../../', import.meta.url));
export async function startS3({ mode = 'normal', campaignRef = process.env.S3_CAMPAIGN_REF,
  prepare = () => {} } = {}) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'clubflow-s3-'));
  const cleanup = () => {
    const target = path.resolve(directory);
    if (path.dirname(target) !== path.resolve(os.tmpdir()) || !/^clubflow-s3-[\w-]+$/u.test(path.basename(target))) {
      throw new Error('Refusing to remove an unexpected temporary path.');
    }
    fs.rmSync(target, { recursive: true, force: true });
  };
  const gitFile = (file) => {
    const result = spawnSync('git', ['show', `${campaignRef}:${file}`], { cwd: root, encoding: 'utf8' });
    if (result.status !== 0) throw new Error(result.stderr);
    return result.stdout;
  };
  let child;
  try {
    fs.cpSync(path.join(root, 'mock/data'), path.join(directory, 'data'), { recursive: true });
    fs.copyFileSync(path.join(root, 'mock/applications-assessments.mjs'), path.join(directory, 'applications-assessments.mjs'));
    let source = campaignRef ? gitFile('mock/server.mjs') : fs.readFileSync(path.join(root, 'mock/server.mjs'), 'utf8');
    if (source.includes("from './campaign-setup.mjs'")) {
      fs.writeFileSync(path.join(directory, 'campaign-setup.mjs'), campaignRef ? gitFile('mock/campaign-setup.mjs')
        : fs.readFileSync(path.join(root, 'mock/campaign-setup.mjs')));
    }
    if (source.includes('createApplicationRoutes')) throw new Error('S3 already registered; retire the temporary assembly first.');
    source = "import { createApplicationRoutes } from './applications-assessments.mjs';\n" + source;
    source = source.replace('const routes = [', `const routes = [
  ...createApplicationRoutes({ db, ApiError, requireRole, now, getSchedule: scheduleOf, getResults: resultsOf, mode: MODE }),`);
    // Required shared integration: headers must also cover the server-level error-mode override.
    source = source.replace('let headers = {};', `let headers = /^\\/api\\/(applications|interviews)(?:\\/|$)/.test(url.pathname)
    ? { 'Cache-Control': 'private, no-store' } : {};`);
    source = source.replace("res.writeHead(status, { 'Content-Type':", "res.writeHead(status, { ...headers, 'Content-Type':");
    // Handler replies carry their own headers; exceptions keep the initialized private headers.
    source = source.replace('const PORT = Number(process.env.PORT) || 3001;', 'const PORT = 0;');
    source = source.replace('http://localhost:${PORT}', 'http://127.0.0.1:${server.address().port}');
    fs.writeFileSync(path.join(directory, 'server.mjs'), source);
    prepare(directory);
    let logs = '';
    let errors = '';
    child = spawn(process.execPath, [path.join(directory, 'server.mjs')], {
      env: { ...process.env, MOCK_MODE: mode }, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true,
    });
    child.stdout.on('data', (data) => { logs += data; });
    child.stderr.on('data', (data) => { errors += data; });
    const base = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`Mock did not start: ${errors}`)), 10000);
      child.once('exit', (code) => { clearTimeout(timer); reject(new Error(`Mock exited ${code}: ${errors}`)); });
      child.stdout.on('data', () => {
        const match = /http:\/\/127\.0\.0\.1:\d+/u.exec(logs);
        if (match) { clearTimeout(timer); resolve(match[0]); }
      });
    });
    return { base, directory, logs: () => logs, errors: () => errors, async waitForLog(line) {
      if (logs.includes(line)) return;
      await new Promise((resolve, reject) => {
        const done = () => { if (logs.includes(line)) { clearTimeout(timer); child.stdout.off('data', done); resolve(); } };
        const timer = setTimeout(() => { child.stdout.off('data', done); reject(new Error(`Missing request log: ${line}`)); }, 2000);
        child.stdout.on('data', done);
        done();
      });
    }, async stop() {
      if (child.exitCode === null) { const exited = new Promise((resolve) => child.once('exit', resolve)); child.kill(); await exited; }
      cleanup();
    } };
  } catch (error) {
    child?.kill();
    cleanup();
    throw error;
  }
}

export async function request(base, route, { user = 'u-exec', method = 'GET', body, headers = {} } = {}) {
  const response = await fetch(base + route, { method, headers: {
    ...(user ? { Authorization: `Bearer token-${user}` } : {}),
    ...(body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}), ...headers,
  }, body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body) });
  const bytes = Buffer.from(await response.arrayBuffer());
  return { status: response.status, headers: response.headers, bytes,
    body: response.headers.get('content-type')?.startsWith('application/json') ? JSON.parse(bytes) : bytes.toString('utf8') };
}

export function applicationForm(overrides = {}) {
  const form = new FormData();
  for (const [key, value] of Object.entries({ campaignId: 'sab-2026', positionId: 'p-events',
    email: 'studenta@clubflow.test', phone: '0901 234 501', statement: 'I want to help organize club events.',
    windowIds: JSON.stringify(['w-0900', 'w-0920', 'w-0940']), ...overrides })) form.append(key, value);
  const bytes = fs.readFileSync(path.join(root, 'mock/data/cv.pdf'));
  form.append('cv', new Blob([bytes], { type: 'application/pdf' }), 'cv.pdf');
  return form;
}
