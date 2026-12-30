import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHmac, generateKeyPairSync } from 'node:crypto';
import jwt from 'jsonwebtoken';

const clientId = 'clubflow.apps.googleusercontent.com';
process.env.GOOGLE_CLIENT_ID = clientId;
const { startTestServer, send } = await import('./helpers.js');
const { findUserByEmail } = await import('../src/data/users.js');

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const pem = publicKey.export({ type: 'spki', format: 'pem' });
const email = '24127000@student.hcmus.edu.vn';
const profile = { name: 'Student', faculty: 'Information Technology', phone: '+84 901 234 567' };
const claims = {
  iss: 'https://accounts.google.com',
  aud: clientId,
  exp: Math.floor(Date.now() / 1000) + 3600,
  email: email.toUpperCase(),
  email_verified: true,
  hd: 'student.hcmus.edu.vn',
  name: 'Google Name',
};
function sign(overrides = {}, key = privateKey, kid = 'current') {
  return jwt.sign({ ...claims, ...overrides }, key, { algorithm: 'RS256', keyid: kid });
}

let srv;
let reads = 0;
const realFetch = globalThis.fetch;
before(async () => {
  globalThis.fetch = async (url, options) => {
    if (url !== 'https://www.googleapis.com/oauth2/v1/certs') return realFetch(url, options);
    reads++;
    return Response.json({ current: pem }, { headers: { 'Cache-Control': 'public, max-age=300' } });
  };
  srv = await startTestServer();
});
after(async () => {
  globalThis.fetch = realFetch;
  await srv.close();
});

const google = (credential) => send(srv, 'POST', '/api/auth/google', { body: { credential } });
const register = (body) => send(srv, 'POST', '/api/auth/register', { body });

test('Google sign-in exposes the client ID and offers registration without storing a user', async () => {
  const config = await send(srv, 'GET', '/api/auth/google');
  assert.equal(config.status, 200);
  assert.deepEqual(config.body, { clientId });
  const res = await google(sign());
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { registration: { name: claims.name, email, studentId: '24127000' } });
  assert.equal(await findUserByEmail(email), null);
});

test('register creates a passwordless applicant, rejects duplicates and allows sign-in', async () => {
  const credential = sign({ iss: 'accounts.google.com', email: '24127001@STUDENT.HCMUS.EDU.VN' });
  const body = {
    ...profile,
    credential,
    name: ' Student ',
    phone: ' +84 901 234 567 ',
    role: 'executive',
    email: 'exec@clubflow.test',
    studentId: '00000000',
  };
  const created = await register(body);
  assert.equal(created.status, 201);
  const user = {
    ...profile,
    id: created.body.user.id,
    email: '24127001@student.hcmus.edu.vn',
    studentId: '24127001',
    role: 'applicant',
  };
  assert.deepEqual(created.body.user, user);
  assert.equal((await findUserByEmail(user.email)).password_hash, null);
  const me = await send(srv, 'GET', '/api/auth/me', { token: created.body.token });
  assert.equal(me.status, 200);
  assert.deepEqual(me.body, { user });
  const duplicate = await register(body);
  assert.equal(duplicate.status, 409);
  assert.equal(duplicate.body.error.code, 'CONFLICT');
  const login = await google(credential);
  assert.equal(login.status, 200);
  assert.deepEqual(login.body.user, user);
  assert.ok(login.body.token);
});

test('an address without the student ID asks for it and stores what the student typed', async () => {
  const credential = sign({ email: 'nvan2410@clc.fitus.edu.vn' });
  const offer = await google(credential);
  assert.equal(offer.status, 200);
  assert.equal(offer.body.registration.studentId, null);
  for (const studentId of [undefined, '', '2412700', '241270001', 'abcdefgh', 24127000]) {
    const res = await register({ ...profile, credential, studentId });
    assert.equal(res.status, 400);
    assert.deepEqual(Object.keys(res.body.error.fields), ['studentId']);
  }
  const created = await register({ ...profile, credential, studentId: ' 24127003 ' });
  assert.equal(created.status, 201);
  assert.equal(created.body.user.studentId, '24127003');
});

test('simultaneous registrations create exactly one account', async () => {
  const body = { ...profile, credential: sign({ email: '24127002@student.hcmus.edu.vn' }) };
  const results = await Promise.all([register(body), register(body)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
});

test('invalid signatures, algorithms, audiences, issuers and expiry return 401', async () => {
  const other = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const unsigned = (alg) => encode({ alg, kid: 'current' }) + '.' + encode(claims);
  const hs = unsigned('HS256');
  const { exp, ...noExpiry } = claims;
  for (const credential of [
    'not-a-token',
    encode({ typ: 'JWT' }) + '.eA.x',
    sign({}, other.privateKey),
    hs + '.' + createHmac('sha256', pem).update(hs).digest('base64url'),
    unsigned('none') + '.',
    sign({ aud: 'other' }),
    sign({ iss: 'other' }),
    sign({ exp: exp - 7200 }),
    jwt.sign(noExpiry, privateKey, { algorithm: 'RS256', keyid: 'current' }),
  ]) {
    const res = await google(credential);
    assert.equal(res.status, 401);
    assert.equal(res.body.error.code, 'UNAUTHENTICATED');
  }
});

test('only verified school accounts with a hosted domain qualify', async () => {
  for (const override of [
    { email_verified: false },
    { email_verified: 'true' },
    { hd: undefined },
    { hd: ' ' },
    { email: 'student@example.com' },
  ]) {
    const credential = sign(override);
    for (const res of [await google(credential), await register({ ...profile, credential })]) {
      assert.equal(res.status, 403);
      assert.equal(res.body.error.code, 'FORBIDDEN');
    }
  }
});

test('validation identifies all invalid fields before checking the token', async () => {
  const empty = await register({});
  assert.equal(empty.status, 400);
  assert.deepEqual(Object.keys(empty.body.error.fields).sort(), ['credential', 'faculty', 'name', 'phone']);
  for (const invalid of [
    { credential: ' ' },
    { name: ' ' },
    { name: 'a'.repeat(101) },
    { faculty: 'Other' },
    { phone: '1234 5678' },
    { phone: '1234567890123456' },
    { phone: '123+456789' },
    { phone: '123456789x' },
  ]) {
    const res = await register({ ...profile, credential: 'invalid', ...invalid });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
    assert.deepEqual(Object.keys(res.body.error.fields), Object.keys(invalid));
  }
  for (const credential of [undefined, ' ', 123]) {
    const res = await google(credential);
    assert.equal(res.status, 400);
    assert.deepEqual(Object.keys(res.body.error.fields), ['credential']);
  }
});

test('without a client ID both routes reject valid bodies after validation', () => {
  execFileSync(process.execPath, ['--input-type=module', '-'], {
    env: { ...process.env, GOOGLE_CLIENT_ID: '' },
    cwd: new URL('..', import.meta.url),
    input: `
    import assert from 'node:assert/strict';
    import { createApp } from './src/app.js';
    import { send } from './test/helpers.js';
    const server = createApp().listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve));
    const srv = { url: 'http://127.0.0.1:' + server.address().port };
    try {
      assert.deepEqual((await send(srv, 'GET', '/api/auth/google')).body, { clientId: null });
      for (const path of ['/api/auth/google', '/api/auth/register']) {
        assert.equal((await send(srv, 'POST', path, { body: {} })).status, 400);
        const body = { ...${JSON.stringify(profile)}, credential: 'invalid' };
        assert.equal((await send(srv, 'POST', path, { body })).status, 401);
      }
    } finally {
      server.close();
    }
  `,
  });
});

test('unknown key IDs share one refresh per minute and cached keys last until max-age', async (t) => {
  const now = Date.now();
  const clock = t.mock.method(Date, 'now', () => now + 61000);
  await google(sign({ email_verified: false }));
  const initial = reads;
  clock.mock.mockImplementation(() => now + 122000);
  await google(sign({ email_verified: false }));
  assert.equal(reads, initial);
  const results = await Promise.all(['a', 'b', 'c'].map((kid) => google(sign({}, privateKey, kid))));
  assert.deepEqual(
    results.map((r) => r.status),
    [401, 401, 401],
  );
  assert.equal(reads, initial + 1);
  clock.mock.mockImplementation(() => now + 423000);
  await google(sign({ email_verified: false }));
  assert.equal(reads, initial + 2);
});

test('unavailable certificates return a server error and do not cause repeated fetches', async (t) => {
  const later = Date.now() + 900000;
  t.mock.method(Date, 'now', () => later);
  let attempts = 0;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url !== 'https://www.googleapis.com/oauth2/v1/certs') return realFetch(url, options);
    attempts++;
    return new Response(null, { status: 503 });
  });
  for (const kid of ['current', 'unknown']) {
    const res = await google(sign({}, privateKey, kid));
    assert.equal(res.status, 500);
    assert.equal(res.body.error.code, 'SERVER_ERROR');
  }
  assert.equal(attempts, 1);
});
