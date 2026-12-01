// Shared by every test file. Tests run one file at a time (--test-concurrency=1) on DATABASE_URL.
//
//   let srv;
//   before(async () => { srv = await startTestServer(); }); // fresh seed + listen on a free port
//   after(() => srv.close());
//   const res = await fetch(`${srv.url}/api/...`, { headers: authHeader(await login(srv, 'studentA')) });
import { createApp } from '../src/app.js';
import { pool } from '../src/db.js';
import { signToken } from '../src/middleware/auth.js';
import { seed } from '../src/seed.js';

// Names used by docs/api examples ({{token:<name>}}) and by test names.
export const USERS = {
  exec: 'u-exec',
  studentA: 'u-studenta',
  studentB: 'u-studentb',
  'int-content': 'u-int-content',
  'int-comms': 'u-int-comms',
  'int-events': 'u-int-events',
};

export async function startTestServer() {
  await seed();
  const server = createApp().listen(0);
  await new Promise((ok) => server.once('listening', ok));
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    close: async () => {
      await new Promise((ok) => server.close(ok));
      await pool.end();
    },
  };
}

// A token for a seeded user, made exactly as sign-in makes it (src/middleware/auth.js).
// Tests of sign-in itself must call POST /api/auth/login instead.
export async function login(srv, name) {
  const id = USERS[name];
  if (!id) throw new Error(`Unknown test user "${name}". Use one of: ${Object.keys(USERS).join(', ')}.`);
  const { rows } = await pool.query('SELECT id, role FROM users WHERE id = $1', [id]);
  return signToken(rows[0]);
}

export const authHeader = (token) => ({ Authorization: `Bearer ${token}` });

// JSON request helper: send(srv, 'POST', '/api/applications', { token, body }) → { status, body }
export async function send(srv, method, path, { token, body } = {}) {
  const res = await fetch(`${srv.url}${path}`, {
    method,
    headers: {
      ...(token ? authHeader(token) : {}),
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // not JSON (CSV, PDF): read res.headers / text instead
  }
  return { status: res.status, headers: res.headers, body: json, text };
}
