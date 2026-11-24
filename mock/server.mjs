// ClubFlow mock API — answers exactly as docs/api/ says.
// Node built-in modules only: run with `node mock/server.mjs`, no npm install.
//
//   PORT       port to listen on (default 3001)
//   MOCK_MODE  normal (≈150 ms) | slow (2 s) | error (500 except sign-in) | empty (every list is [])
//
// Data starts from mock/data/*.json, every change stays in memory, a restart starts over.
// One log line per request: method, path, status.

import { createCampaignRoutes, createSetupRoutes } from './campaign-setup.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.PORT) || 3001;
const MODE = process.env.MOCK_MODE || 'normal';
const MODES = { normal: 150, slow: 2000, error: 150, empty: 150 };
if (!(MODE in MODES)) {
  console.error(`MOCK_MODE must be one of ${Object.keys(MODES).join(', ')}; got "${MODE}"`);
  process.exit(1);
}

// ---------- data ----------
const DATA_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data');
const db = {};
for (const file of fs.readdirSync(DATA_DIR).filter((f) => f.endsWith('.json'))) {
  db[path.basename(file, '.json')] = JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'));
}

// ---------- helpers ----------
class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    Object.assign(this, { status, code, fields });
  }
}

const publicUser = ({ id, name, email, role }) => ({ id, name, email, role });

// A made-up token that still works after a restart: token-<user id>.
const tokenFor = (user) => `token-${user.id}`;
function userFromToken(req) {
  const m = /^Bearer\s+token-(\S+)$/.exec(req.headers.authorization || '');
  return m ? db.users.find((u) => u.id === m[1]) : undefined;
}

// Throws 401/403 unless the caller is signed in with one of the roles.
function requireRole(req, ...roles) {
  const user = userFromToken(req);
  if (!user) throw new ApiError(401, 'UNAUTHENTICATED', 'Sign in first.');
  if (roles.length && !roles.includes(user.role)) throw new ApiError(403, 'FORBIDDEN', 'Your role may not do this.');
  return user;
}

// empty mode: every list in an answer becomes [], also inside objects.
function emptyLists(value) {
  if (Array.isArray(value)) return [];
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, emptyLists(v)]));
  }
  return value;
}

async function readJson(req) {
  let raw = '';
  for await (const chunk of req) raw += chunk;
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw new ApiError(400, 'VALIDATION_ERROR', 'The body is not valid JSON.', {});
  }
}

// ---------- routes ----------
// Each route: [method, path with :params, handler(ctx) → { status, body, headers? }].
// body: an object (sent as JSON) or a string/Buffer (CSV, PDF: pass headers with its Content-Type).
// Add a route only after its endpoint is in docs/api/.
const campaignApi = createCampaignRoutes({ db, ApiError, readJson, requireRole });
const routes = [
  ...campaignApi.routes,
  ...createSetupRoutes(campaignApi, { db }),
  ['POST', '/api/auth/login', async ({ req }) => {
    const { email, password } = await readJson(req);
    const fields = {};
    if (typeof email !== 'string' || !email.trim()) fields.email = 'Enter your e-mail.';
    if (typeof password !== 'string' || !password) fields.password = 'Enter your password.';
    if (Object.keys(fields).length) throw new ApiError(400, 'VALIDATION_ERROR', 'Some fields are not valid.', fields);
    const user = db.users.find((u) => u.password && u.email === email.trim().toLowerCase() && u.password === password);
    if (!user) throw new ApiError(401, 'UNAUTHENTICATED', 'The e-mail or password is not correct.');
    return { status: 200, body: { token: tokenFor(user), user: publicUser(user) } };
  }],
  ['GET', '/api/auth/me', ({ req }) => {
    const user = requireRole(req);
    return { status: 200, body: { user: publicUser(user) } };
  }],
];

const compiled = routes.map(([method, pattern, handler]) => {
  const names = [];
  const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, n) => (names.push(n), '([^/]+)')) + '/?$');
  return { method, pattern, re, names, handler };
});

function match(method, pathname) {
  for (const r of compiled) {
    const m = r.re.exec(pathname);
    if (m && r.method === method) {
      return { route: r, params: Object.fromEntries(r.names.map((n, i) => [n, decodeURIComponent(m[i + 1])])) };
    }
  }
  return null;
}

// ---------- server ----------
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  let status = 500;
  let body;
  let headers = {};
  try {
    await new Promise((r) => setTimeout(r, MODES[MODE]));
    const found = match(req.method, url.pathname);
    if (!found) throw new ApiError(404, 'NOT_FOUND', `No endpoint ${req.method} ${url.pathname}.`);
    if (MODE === 'error' && found.route.pattern !== '/api/auth/login') {
      throw new ApiError(500, 'SERVER_ERROR', 'The server failed (MOCK_MODE=error).');
    }
    ({ status, body, headers = {} } = await found.route.handler({ req, url, params: found.params, query: url.searchParams, db }));
    if (MODE === 'empty') body = emptyLists(body);
  } catch (err) {
    if (err instanceof ApiError) {
      status = err.status;
      body = { error: { code: err.code, message: err.message, ...(err.fields ? { fields: err.fields } : {}) } };
    } else {
      console.error(err);
      status = 500;
      body = { error: { code: 'SERVER_ERROR', message: 'The mock crashed; see its console.' } };
    }
  }
  if (body === undefined) {
    res.writeHead(status).end();
  } else if (typeof body === 'string' || Buffer.isBuffer(body)) {
    res.writeHead(status, headers).end(body);
  } else {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }).end(JSON.stringify(body));
  }
  console.log(`${req.method} ${url.pathname}${url.search} ${status}`);
});

server.listen(PORT, () => console.log(`ClubFlow mock on http://localhost:${PORT} (MOCK_MODE=${MODE})`));
