import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import bcrypt from 'bcryptjs';
import { findUserByEmail, signInWithGoogle } from '../src/data/users.js';
import { send, startTestServer } from './helpers.js';

let srv;
before(async () => {
  srv = await startTestServer();
});
after(() => srv.close());

const profile = { name: 'Lê Minh Khang', studentId: '24127999', faculty: 'Chemistry', phone: '0901 234 599' };
const account = { ...profile, email: 'khang@example.com', password: ' winter-round-26 ' };

async function post(path, body) {
  const res = await send(srv, 'POST', '/api/auth/' + path, { body });
  if (body.password) assert.ok(!res.text.includes(body.password));
  assert.doesNotMatch(res.text, /password_hash|\$2[aby]\$/);
  return res;
}

test('sign-up always creates an applicant and the untrimmed password works with mixed-case login', async () => {
  const { email, password } = account;
  const created = await post('sign-up', {
    ...account,
    email: ' Khang@example.com ',
    role: 'executive',
    name: ' Lê Minh Khang ',
    studentId: ' 24127999 ',
    phone: ' 0901 234 599 ',
  });
  assert.equal(created.status, 201);
  const { token, user } = created.body;
  assert.ok(token && user.id);
  assert.deepEqual(user, { ...profile, id: user.id, email, role: 'applicant' });
  const row = await findUserByEmail(email);
  assert.equal(row.email_verified, false);
  assert.equal(bcrypt.getRounds(row.password_hash), 10);
  const login = await post('login', { email: email.toUpperCase(), password });
  assert.equal(login.status, 200);
  assert.deepEqual(login.body.user, user);
  assert.equal((await post('login', { email, password: password.trim() })).status, 401);
  const duplicate = await post('sign-up', { ...account, email: email.toUpperCase() });
  assert.equal(duplicate.status, 409);
  assert.equal(duplicate.body.error.code, 'CONFLICT');
});

test('sign-up names all missing fields and rejects each invalid value', async () => {
  const empty = await post('sign-up', {});
  assert.equal(empty.status, 400);
  assert.deepEqual(Object.keys(empty.body.error.fields).sort(), Object.keys(account).sort());
  for (const [field, value] of [
    ['name', ' '],
    ['name', 'a'.repeat(101)],
    ['faculty', 'Unknown'],
    ['studentId', '1234567x'],
    ['phone', '1234 5678'],
    ['phone', '1'.repeat(16)],
    ['email', 'user@example'],
    ['email', 'a b@example.com'],
    ['email', 'a'.repeat(249) + '@ex.co'],
    ['password', '1234567'],
    ['password', '🔑'.repeat(7)],
    ['password', 'x'.repeat(73)],
    ['password', 'é'.repeat(37)],
  ]) {
    const res = await post('sign-up', { ...account, [field]: value });
    assert.equal(res.status, 400, field);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
    assert.deepEqual(Object.keys(res.body.error.fields), [field]);
  }
});

test('three concurrent requests for one address create one account at the 72-byte limit', async () => {
  const results = await Promise.all(
    ['Race', 'RACE', 'race'].map((name) =>
      post('sign-up', { ...account, email: name + '@example.com', password: 'é'.repeat(36) }),
    ),
  );
  assert.deepEqual(results.map((res) => res.status).sort(), [201, 409, 409]);
});

test('Google removes only the unverified password and keeps the account', async () => {
  const email = '24127999@student.hcmus.edu.vn';
  const created = await post('sign-up', { ...account, email });
  assert.equal(created.status, 201);
  const user = await signInWithGoogle(email);
  assert.equal(user.id, created.body.user.id);
  assert.equal(user.email_verified, true);
  assert.equal(user.password_hash, null);
  assert.equal((await post('login', { email, password: account.password })).status, 401);
  assert.deepEqual(await signInWithGoogle(email), user);
  const seeded = await findUserByEmail('studenta@clubflow.test');
  assert.ok(seeded.password_hash);
  assert.deepEqual(await signInWithGoogle(seeded.email), seeded);
});
