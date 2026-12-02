// 01-auth: sign-in, GET /api/auth/me and the token checks (PA#4 criterion 5), plus S1, S2, S3.
// Every refusal test also sends a request that must succeed, so a route that refuses everything never passes.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import jwt from 'jsonwebtoken';
import { config } from '../src/config.js';
import { startTestServer, send } from './helpers.js';

const STUDENT_A = { email: 'studenta@clubflow.test', password: 'studenta-demo' };
const STUDENT_A_USER = {
  id: 'u-studenta',
  name: 'Nguyễn Hoài An',
  email: 'studenta@clubflow.test',
  role: 'applicant',
  studentId: '24127301',
  faculty: 'Information Technology',
  phone: '0901 234 501',
};

const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
const now = () => Math.floor(Date.now() / 1000);

let srv;
before(async () => {
  srv = await startTestServer();
});
after(() => srv.close());

async function signIn(body) {
  return send(srv, 'POST', '/api/auth/login', { body });
}

// A token that /me must refuse, next to a real sign-in token that /me must accept.
async function assertTokenRefused(badToken) {
  const refused = await send(srv, 'GET', '/api/auth/me', { token: badToken });
  const ok = await signIn(STUDENT_A);
  const me = await send(srv, 'GET', '/api/auth/me', { token: ok.body.token });
  assert.equal(refused.status, 401);
  assert.equal(refused.body.error.code, 'UNAUTHENTICATED');
  assert.equal(me.status, 200, 'a real sign-in token must still work');
  assert.deepEqual(me.body, { user: STUDENT_A_USER });
}

test('sign-in with a demo account returns a token and the user object', async () => {
  const res = await signIn(STUDENT_A);
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.user, STUDENT_A_USER);
  const payload = jwt.verify(res.body.token, config.jwtSecret, { algorithms: ['HS256'] });
  assert.equal(payload.sub, 'u-studenta');
  assert.equal(payload.role, 'applicant');
  assert.ok(payload.exp - payload.iat <= 24 * 3600, 'exp is at most 24 hours');
});

test('GET /api/auth/me returns the executive without applicant fields', async () => {
  const login = await signIn({ email: 'exec@clubflow.test', password: 'exec-demo' });
  const res = await send(srv, 'GET', '/api/auth/me', { token: login.body.token });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, {
    user: { id: 'u-exec', name: 'Đặng Hải Yến', email: 'exec@clubflow.test', role: 'executive' },
  });
});

test('no token returns 401', async () => {
  const res = await send(srv, 'GET', '/api/auth/me');
  assert.equal(res.status, 401);
  assert.equal(res.body.error.code, 'UNAUTHENTICATED');
});

test('a token signed with another secret returns 401', async () => {
  const forged = jwt.sign({ sub: 'u-exec', role: 'executive' }, 'another-secret', { expiresIn: '1h' });
  await assertTokenRefused(forged);
});

test('a token with alg none returns 401', async () => {
  const unsigned = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: 'u-exec', role: 'executive', iat: now(), exp: now() + 3600 })}.`;
  await assertTokenRefused(unsigned);
});

test('an expired token returns 401', async () => {
  const expired = jwt.sign(
    { sub: 'u-studenta', role: 'applicant', iat: now() - 7200, exp: now() - 3600 },
    config.jwtSecret,
  );
  await assertTokenRefused(expired);
});

test('a token whose payload was edited returns 401', async () => {
  const { body } = await signIn(STUDENT_A);
  const [header, payload, signature] = body.token.split('.');
  const edited = { ...JSON.parse(Buffer.from(payload, 'base64url').toString()), role: 'executive', sub: 'u-exec' };
  await assertTokenRefused(`${header}.${b64(edited)}.${signature}`);
});

test('a valid token for an account that does not exist returns 401', async () => {
  await assertTokenRefused(jwt.sign({ sub: 'u-nobody', role: 'executive' }, config.jwtSecret, { expiresIn: '1h' }));
});

test('a wrong password and an unknown e-mail get the same answer', async () => {
  const wrongPassword = await signIn({ email: STUDENT_A.email, password: 'wrong' });
  const unknownEmail = await signIn({ email: 'nobody@clubflow.test', password: 'studenta-demo' });
  const ok = await signIn(STUDENT_A);
  assert.equal(wrongPassword.status, 401);
  assert.equal(wrongPassword.body.error.code, 'UNAUTHENTICATED');
  assert.deepEqual(unknownEmail.body, wrongPassword.body);
  assert.equal(unknownEmail.status, wrongPassword.status);
  assert.equal(ok.status, 200);
});

test('a role in the sign-in body is ignored', async () => {
  const res = await signIn({ ...STUDENT_A, role: 'executive' });
  assert.equal(res.status, 200);
  assert.equal(res.body.user.role, 'applicant');
  assert.equal(jwt.decode(res.body.token).role, 'applicant');
  const me = await send(srv, 'GET', '/api/auth/me', { token: res.body.token });
  assert.equal(me.body.user.role, 'applicant');
});

test('a missing or empty e-mail or password returns 400 naming each field', async () => {
  const empty = await signIn({ email: '', password: '' });
  const missing = await signIn({});
  const notText = await signIn({ email: 42, password: ['x'] });
  const ok = await signIn(STUDENT_A);
  for (const res of [empty, missing, notText]) {
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
    assert.deepEqual(Object.keys(res.body.error.fields).sort(), ['email', 'password']);
  }
  assert.equal(ok.status, 200);
});

test("S1 sign-in with ' OR '1'='1 fails", async () => {
  const injection = "' OR '1'='1";
  const inEmail = await signIn({ email: injection, password: injection });
  const inPassword = await signIn({ email: STUDENT_A.email, password: injection });
  const commented = await signIn({ email: "studenta@clubflow.test' --", password: 'x' });
  const ok = await signIn(STUDENT_A);
  for (const res of [inEmail, inPassword, commented]) {
    assert.equal(res.status, 401);
    assert.equal(res.body.token, undefined);
  }
  assert.equal(ok.status, 200);
});

test('S2 the server refuses to start without JWT_SECRET', async () => {
  // An empty value counts as missing and stops server/.env from filling it in.
  const child = spawn(process.execPath, ['src/server.js'], {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    env: { ...process.env, JWT_SECRET: '', PORT: '0' },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  let stderr = '';
  child.stderr.on('data', (d) => (stderr += d));
  const code = await new Promise((resolve) => {
    const timer = setTimeout(() => {
      child.kill();
      resolve('still running after 5 s');
    }, 5000);
    child.on('exit', (c) => {
      clearTimeout(timer);
      resolve(c);
    });
  });
  assert.notEqual(code, 0);
  assert.notEqual(code, 'still running after 5 s');
  assert.match(stderr, /JWT_SECRET/);
});

test('S3 an unknown origin gets no CORS header', async () => {
  const origin = 'https://attacker.example';
  const preflight = await fetch(`${srv.url}/api/auth/login`, {
    method: 'OPTIONS',
    headers: { Origin: origin, 'Access-Control-Request-Method': 'POST' },
  });
  const post = await fetch(`${srv.url}/api/auth/login`, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify(STUDENT_A),
  });
  assert.equal(preflight.headers.get('access-control-allow-origin'), null);
  assert.equal(post.headers.get('access-control-allow-origin'), null);
  assert.equal(post.headers.get('access-control-allow-credentials'), null);
  assert.equal(post.status, 200, 'same-origin clients (the Vite proxy) still sign in');
});
