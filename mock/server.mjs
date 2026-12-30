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
import { createApplicationRoutes } from './applications-assessments.mjs';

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
for (const campaign of db.campaigns) {
  campaign.roomIds ??= db.rooms.map((room) => room.id);
}

// ---------- helpers ----------
class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    Object.assign(this, { status, code, fields });
  }
}

const publicUser = ({ id, name, email, role, studentId, faculty, phone }) =>
  role === 'applicant' ? { id, name, email, role, studentId, faculty, phone } : { id, name, email, role };

// A made-up token that still works after a restart: token-<user id>.
const tokenFor = (user) => `token-${user.id}`;
function userFromToken(req) {
  const m = /^Bearer\s+token-(\S+)$/.exec(req.headers.authorization || '');
  return m ? db.users.find((u) => u.id === m[1]) : undefined;
}

const faculties = [
  'Information Technology',
  'Mathematics and Computer Science',
  'Physics and Engineering Physics',
  'Chemistry',
  'Biology and Biotechnology',
  'Environment',
  'Geology',
  'Materials Science and Technology',
  'Electronics and Telecommunications',
  'Interdisciplinary Science',
];

function refuseGoogle(body, required) {
  const missing = required.filter((key) => typeof body[key] !== 'string' || !body[key].trim());
  if (missing.length) {
    const fields = Object.fromEntries(missing.map((key) => [key, 'This field is required.']));
    throw new ApiError(400, 'VALIDATION_ERROR', 'Some fields are not valid.', fields);
  }
  throw new ApiError(401, 'UNAUTHENTICATED', 'The Google sign-in is not valid. Try again.');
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

// ---------- time and campaign state (docs/api/README.md → Time on the mock) ----------
const AFTER_INTERVIEWS = '2026-11-07T12:00:00+07:00';
const schedules = {}; // campaignId → schedule (05-schedule.md)
const results = {}; // campaignId → { status, publishedAt, decisions: { applicationId: 'pass' | 'fail' } } (07-results.md)
const notifications = []; // { id, applicantId, applicationId, message, createdAt }

const scheduleOf = (campaignId) =>
  (schedules[campaignId] ||= { campaignId, status: 'none', params: null, rows: [], confirmedAt: null });
const resultsOf = (campaignId) => (results[campaignId] ||= { status: 'unpublished', publishedAt: null, decisions: {} });

// "Now" follows the state: the clock file until a schedule is confirmed, then after the interview day.
const now = () =>
  Object.values(schedules).some((s) => s.status === 'confirmed') ? AFTER_INTERVIEWS : db.clock.now;

function campaignOr404(campaignId) {
  const campaign = db.campaigns.find((c) => c.id === campaignId);
  if (!campaign) throw new ApiError(404, 'NOT_FOUND', `No campaign ${campaignId}.`);
  return campaign;
}

// Open for applications: published, before closing, not closed early (02-campaigns.md), schedule not confirmed.
const acceptsApplications = (c) =>
  c.status === 'published' && !c.closedEarlyAt && Date.parse(now()) >= Date.parse(c.opensAt) &&
  Date.parse(now()) < Date.parse(c.closesAt) && scheduleOf(c.id).status !== 'confirmed';

// ---------- schedule (05-schedule.md) ----------
const hhmm = (iso) => iso.slice(11, 16);
const userName = (id) => db.users.find((u) => u.id === id)?.name;
const selectedRooms = (campaign) => db.rooms.filter((room) => campaign.roomIds.includes(room.id));
const overlaps = (a, b) => Date.parse(a.start) < Date.parse(b.end) && Date.parse(b.start) < Date.parse(a.end);
const within = (slot, ranges) =>
  ranges.some((r) => Date.parse(r.start) <= Date.parse(slot.start) && Date.parse(slot.end) <= Date.parse(r.end));
const addMinutes = (iso, m) => new Date(Date.parse(iso) + (m + 420) * 60000).toISOString().slice(0, 19) + '+07:00';
// A slot starts at a window's start and lasts slotMinutes; never shortened. fits: false when it runs past the window.
const slotOf = (campaign, w) => {
  const end = addMinutes(w.start, campaign.slotMinutes);
  return { id: w.id, start: w.start, end, fits: Date.parse(end) <= Date.parse(w.end) };
};

function baseRow(campaign, app) {
  return {
    interviewId: `I-${app.id}`, applicationId: app.id, applicantName: userName(app.applicantId),
    positionId: app.positionId, positionTitle: campaign.positions.find((p) => p.id === app.positionId)?.title,
    status: 'unassigned', start: null, end: null, interviewerId: null, interviewerName: null, roomId: null, roomName: null, reason: null,
  };
}

function place(row, slot, interviewerId, roomId) {
  Object.assign(row, {
    status: 'proposed', start: slot.start, end: slot.end, reason: null,
    interviewerId, interviewerName: userName(interviewerId), roomId, roomName: db.rooms.find((r) => r.id === roomId).name,
  });
}

// BR-10: the slot is a window the applicant chose, the interviewer covers the position and is free then.
function slotProblems(campaign, app, slot, interviewerId) {
  const problems = {};
  if (!slot || !app.windowIds.includes(slot.id)) problems.start = 'did not choose';
  const iv = db.interviewers.find((i) => i.userId === interviewerId && i.campaignId === campaign.id);
  if (!iv || !iv.positionIds.includes(app.positionId)) problems.interviewerId = 'not assigned';
  else if (slot && !within(slot, iv.availability)) problems.interviewerId = 'not available';
  return problems;
}

// BR-11: overlapping time and a shared applicant, interviewer or room. Unassigned rows keep their reason.
function markConflicts(schedule) {
  const appOf = (row) => db.applications.find((a) => a.id === row.applicationId);
  const placed = schedule.rows.filter((r) => r.start);
  for (const row of placed) {
    const clash = placed.find((o) => o !== row && overlaps(row, o) &&
      (appOf(o).applicantId === appOf(row).applicantId || o.interviewerId === row.interviewerId || o.roomId === row.roomId));
    if (!clash) { row.status = 'proposed'; row.reason = null; continue; }
    const shared = appOf(clash).applicantId === appOf(row).applicantId ? `same applicant ${row.applicantName}`
      : clash.interviewerId === row.interviewerId ? `same interviewer ${row.interviewerName}` : `same room ${row.roomName}`;
    row.status = 'conflict';
    row.reason = `Overlaps ${clash.interviewId} (${clash.applicationId}, ${hhmm(clash.start)}–${hhmm(clash.end)}): ${shared}.`;
  }
  schedule.rows.sort((a, b) => (!a.start) - (!b.start) || (a.start || '').localeCompare(b.start || '') || a.applicationId.localeCompare(b.applicationId));
}

// Q-01 first fit: Shortlisted in submission order; earliest window; interviewers, then rooms, in id order.
function generate(campaign, params) {
  const from = Date.parse(`${params.date}T${params.start}:00+07:00`);
  const to = Date.parse(`${params.date}T${params.end}:00+07:00`);
  const windows = campaign.interviewWindows
    .filter((w) => Date.parse(w.start) >= from && Date.parse(w.end) <= to)
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  const slots = windows.map((w) => slotOf(campaign, w)).filter((s) => s.fits);
  const interviewers = db.interviewers.filter((i) => i.campaignId === campaign.id).sort((a, b) => a.userId.localeCompare(b.userId));
  const rooms = selectedRooms(campaign).sort((a, b) => a.id.localeCompare(b.id));
  const apps = db.applications
    .filter((a) => a.campaignId === campaign.id && a.status === 'shortlisted')
    .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt) || a.id.localeCompare(b.id));
  const rows = [];
  for (const app of apps) {
    const row = baseRow(campaign, app);
    let blockedByRoom = rooms.length === 0;
    const busy = (slot, test) => rows.some((r) => r.start && overlaps(r, slot) && test(r));
    found: for (const slot of slots) {
      if (!app.windowIds.includes(slot.id)) continue;
      if (busy(slot, (r) => db.applications.find((a) => a.id === r.applicationId).applicantId === app.applicantId)) continue;
      for (const iv of interviewers) {
        if (Object.keys(slotProblems(campaign, app, slot, iv.userId)).length || busy(slot, (r) => r.interviewerId === iv.userId)) continue;
        const room = rooms.find((rm) => !busy(slot, (r) => r.roomId === rm.id));
        if (room) { place(row, slot, iv.userId, room.id); break found; }
        blockedByRoom = true;
      }
    }
    if (!row.start) {
      const position = campaign.positions.find((p) => p.id === app.positionId);
      const chosen = windows.filter((w) => app.windowIds.includes(w.id));
      const span = chosen.length ? ` (${hhmm(chosen[0].start)}–${hhmm(chosen.at(-1).end)})` : '';
      row.reason = chosen.length && !slots.some((s) => app.windowIds.includes(s.id))
        ? `No window ${row.applicantName} chose${span} is long enough for a ${campaign.slotMinutes}-minute interview.`
        : `No ${position.shortName} interviewer is free in the windows ${row.applicantName} chose${span}.`;
      if (blockedByRoom) row.reason = 'No selected interview room is available.';
    }
    rows.push(row);
  }
  return rows;
}

// ---------- results (07-results.md) ----------
function resultsBody(campaignId) {
  const schedule = scheduleOf(campaignId);
  const state = resultsOf(campaignId);
  const rows = schedule.status !== 'confirmed' ? [] : schedule.rows.map((r) => ({
    applicationId: r.applicationId, interviewId: r.interviewId, applicantName: r.applicantName,
    positionId: r.positionId, positionTitle: r.positionTitle, start: r.start,
    hasAssessment: (db.assessments || []).some((a) => a.applicationId === r.applicationId),
    decision: state.decisions[r.applicationId] || null,
  }));
  return { results: { campaignId, status: state.status, publishedAt: state.publishedAt, rows } };
}

// ---------- routes ----------
// Each route: [method, path with :params, handler(ctx) → { status, body, headers? }].
// body: an object (sent as JSON) or a string/Buffer (CSV, PDF: pass headers with its Content-Type).
// Add a route only after its endpoint is in docs/api/.
const campaignApi = createCampaignRoutes({ db, ApiError, readJson, requireRole, now, getSchedule: scheduleOf });
const routes = [
  ...campaignApi.routes,
  ...createSetupRoutes(campaignApi, { db }),
  ['POST', '/api/auth/sign-up', async ({ req }) => {
    const body = (await readJson(req)) ?? {};
    const fields = {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    if (!name || name.length > 100) fields.name = 'Enter a name of 1 to 100 characters.';
    if (!faculties.includes(body.faculty)) fields.faculty = 'Choose your faculty.';
    if (phone.length > 15 || !/^\+?[0-9 ]+$/.test(phone) || phone.replace(/\D/g, '').length < 9)
      fields.phone = 'Enter at least 9 digits and at most 15 characters.';
    const studentId = typeof body.studentId === 'string' ? body.studentId.trim() : '';
    if (!/^\d{8}$/.test(studentId)) fields.studentId = 'Enter your 8-digit student ID.';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const { password } = body;
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      fields.email = 'Enter a valid e-mail of at most 254 characters.';
    if (typeof password !== 'string' || Buffer.byteLength(password) > 72 || [...password].length < 8)
      fields.password = 'Enter at least 8 characters and at most 72 bytes.';
    if (Object.keys(fields).length) throw new ApiError(400, 'VALIDATION_ERROR', 'Some fields are not valid.', fields);
    if (db.users.some((u) => u.email.toLowerCase() === email))
      throw new ApiError(409, 'CONFLICT', 'An account with this e-mail already exists.');
    const user = {
      id: `u-sign-up-${db.users.length}`, name, email, password, role: 'applicant', studentId, faculty: body.faculty, phone,
    };
    db.users.push(user);
    return { status: 201, body: { token: tokenFor(user), user: publicUser(user) } };
  }],
  ['POST', '/api/auth/login', async ({ req }) => {
    const { email, password } = await readJson(req);
    const fields = {};
    if (typeof email !== 'string' || !email.trim()) fields.email = 'Enter your e-mail.';
    if (typeof password !== 'string' || !password) fields.password = 'Enter your password.';
    if (Object.keys(fields).length) throw new ApiError(400, 'VALIDATION_ERROR', 'Some fields are not valid.', fields);
    const user = db.users.find((u) => u.password && u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password);
    if (!user) throw new ApiError(401, 'UNAUTHENTICATED', 'The e-mail or password is not correct.');
    return { status: 200, body: { token: tokenFor(user), user: publicUser(user) } };
  }],
  ['GET', '/api/auth/me', ({ req }) => {
    const user = requireRole(req);
    return { status: 200, body: { user: publicUser(user) } };
  }],
  // The mock has no Google client, so the front end hides the button and every credential is refused.
  ['GET', '/api/auth/google', () => ({ status: 200, body: { clientId: null } })],
  ['POST', '/api/auth/google', async ({ req }) => refuseGoogle(await readJson(req), ['credential'])],
  ['POST', '/api/auth/register', async ({ req }) =>
    refuseGoogle(await readJson(req), ['credential', 'name', 'faculty', 'phone'])],

  // 05-schedule.md
  ...createApplicationRoutes({ db, ApiError, requireRole, now, getSchedule: scheduleOf, getResults: resultsOf, mode: MODE }),
  ['GET', '/api/campaigns/:campaignId/schedule', ({ req, params }) => {
    requireRole(req, 'executive');
    campaignOr404(params.campaignId);
    return { status: 200, body: { schedule: scheduleOf(params.campaignId) } };
  }],
  ['POST', '/api/campaigns/:campaignId/schedule/generate', async ({ req, params }) => {
    requireRole(req, 'executive');
    const campaign = campaignOr404(params.campaignId);
    const schedule = scheduleOf(campaign.id);
    if (schedule.status === 'confirmed') throw new ApiError(409, 'CONFLICT', 'The schedule is confirmed and read-only.');
    const { date, start, end, slotMinutes } = await readJson(req);
    const fields = {};
    const time = /^([01]\d|2[0-3]):[0-5]\d$/;
    if (date !== campaign.interviewDate) fields.date = `Use the interview date ${campaign.interviewDate}.`;
    if (typeof start !== 'string' || !time.test(start)) fields.start = 'Enter a start time as HH:MM.';
    if (typeof end !== 'string' || !time.test(end)) fields.end = 'Enter an end time as HH:MM.';
    else if (!fields.start && end <= start) fields.end = 'The end must be after the start.';
    if (![15, 20, 30].includes(slotMinutes)) fields.slotMinutes = 'Choose 15, 20 or 30 minutes.';
    else if (slotMinutes !== campaign.slotMinutes) fields.slotMinutes = `The interview setup uses ${campaign.slotMinutes} minutes.`;
    if (Object.keys(fields).length) throw new ApiError(400, 'VALIDATION_ERROR', 'Some fields are not valid.', fields);
    // BR-13: nothing Shortlisted → the interview step is skipped.
    if (!db.applications.some((a) => a.campaignId === campaign.id && a.status === 'shortlisted'))
      throw new ApiError(409, 'CONFLICT', 'No application is Shortlisted, so there are no interviews to schedule.');
    Object.assign(schedule, { status: 'draft', params: { date, start, end, slotMinutes }, rows: generate(campaign, { date, start, end }) });
    markConflicts(schedule);
    return { status: 201, body: { schedule } };
  }],
  ['PATCH', '/api/campaigns/:campaignId/schedule', async ({ req, params }) => {
    requireRole(req, 'executive');
    const campaign = campaignOr404(params.campaignId);
    const schedule = scheduleOf(campaign.id);
    if (schedule.status === 'none') throw new ApiError(409, 'CONFLICT', 'Generate a draft first.');
    if (schedule.status === 'confirmed') throw new ApiError(409, 'CONFLICT', 'The schedule is confirmed and read-only.');
    const { rows } = await readJson(req);
    if (!Array.isArray(rows) || !rows.length) throw new ApiError(400, 'VALIDATION_ERROR', 'Some fields are not valid.', { rows: 'Send at least one row.' });
    const fields = {};
    const rooms = selectedRooms(campaign);
    const changes = rows.map((item, i) => {
      const at = `rows[${i}]`;
      const row = schedule.rows.find((r) => r.applicationId === item?.applicationId);
      if (!row) { fields[`${at}.applicationId`] = 'Not a row of this schedule.'; return null; }
      const app = db.applications.find((a) => a.id === row.applicationId);
      const w = campaign.interviewWindows.find((x) => x.start === item.start);
      const slot = w && slotOf(campaign, w);
      const window = w ? `${hhmm(w.start)}–${hhmm(w.end)}` : 'that time';
      const problems = slotProblems(campaign, app, slot, item.interviewerId);
      if (problems.start) fields[`${at}.start`] = `${row.applicantName} did not choose ${window}.`;
      else if (!slot.fits) fields[`${at}.start`] = `The window ${window} is shorter than a ${campaign.slotMinutes}-minute interview.`;
      if (problems.interviewerId === 'not assigned') fields[`${at}.interviewerId`] = `This interviewer does not interview for ${row.positionTitle}.`;
      if (problems.interviewerId === 'not available') fields[`${at}.interviewerId`] = `${userName(item.interviewerId)} is not available ${window}.`;
      if (!rooms.some((r) => r.id === item.roomId)) fields[`${at}.roomId`] = 'Choose a room of the interview setup.';
      return { row, slot, item };
    });
    if (Object.keys(fields).length) throw new ApiError(400, 'VALIDATION_ERROR', 'Some rows cannot be saved.', fields);
    for (const { row, slot, item } of changes) place(row, slot, item.interviewerId, item.roomId);
    markConflicts(schedule);
    return { status: 200, body: { schedule } };
  }],
  ['POST', '/api/campaigns/:campaignId/schedule/confirm', ({ req, params }) => {
    requireRole(req, 'executive');
    const campaign = campaignOr404(params.campaignId);
    const schedule = scheduleOf(campaign.id);
    if (schedule.status === 'none') throw new ApiError(409, 'CONFLICT', 'Generate a draft first.');
    if (schedule.status === 'confirmed') throw new ApiError(409, 'CONFLICT', 'The schedule is already confirmed.');
    // BR-13: applications closed, all reviewed, one row per Shortlisted application, every row Proposed.
    const apps = db.applications.filter((a) => a.campaignId === campaign.id);
    const list = [];
    if (acceptsApplications(campaign)) list.push('the campaign still accepts applications');
    for (const a of apps.filter((x) => x.status === 'submitted')) list.push(`${a.id} (${userName(a.applicantId)}) is still Pending Review`);
    for (const a of apps.filter((x) => x.status === 'shortlisted' && !schedule.rows.some((r) => r.applicationId === x.id)))
      list.push(`${a.id} (${userName(a.applicantId)}) is Shortlisted but has no row; generate the schedule again`);
    for (const r of schedule.rows.filter((x) => x.status !== 'proposed'))
      list.push(`${r.applicationId} (${r.applicantName}) is ${r.status === 'conflict' ? 'in Conflict' : 'Unassigned'}`);
    if (list.length) throw new ApiError(409, 'CONFLICT', `Cannot confirm: ${list.join('; ')}.`);
    Object.assign(schedule, { status: 'confirmed', confirmedAt: now() });
    return { status: 200, body: { schedule } };
  }],

  // 07-results.md
  ['GET', '/api/campaigns/:campaignId/results', ({ req, params }) => {
    requireRole(req, 'executive');
    return { status: 200, body: resultsBody(campaignOr404(params.campaignId).id) };
  }],
  ['PATCH', '/api/campaigns/:campaignId/results', async ({ req, params }) => {
    requireRole(req, 'executive');
    const campaignId = campaignOr404(params.campaignId).id;
    if (scheduleOf(campaignId).status !== 'confirmed') throw new ApiError(409, 'CONFLICT', 'Confirm the schedule first.');
    const state = resultsOf(campaignId);
    if (state.status === 'published') throw new ApiError(409, 'CONFLICT', 'The results are published and read-only.');
    const { rows } = await readJson(req);
    if (!Array.isArray(rows) || !rows.length) throw new ApiError(400, 'VALIDATION_ERROR', 'Some fields are not valid.', { rows: 'Send at least one row.' });
    const known = scheduleOf(campaignId).rows.map((r) => r.applicationId);
    const fields = {};
    rows.forEach((item, i) => {
      if (!known.includes(item?.applicationId)) fields[`rows[${i}].applicationId`] = `${item?.applicationId ?? 'This application'} has no interview to decide on.`;
      if (!['pass', 'fail'].includes(item?.decision)) fields[`rows[${i}].decision`] = 'Choose pass or fail.';
    });
    if (Object.keys(fields).length) throw new ApiError(400, 'VALIDATION_ERROR', 'Some rows cannot be saved.', fields);
    for (const item of rows) state.decisions[item.applicationId] = item.decision;
    return { status: 200, body: resultsBody(campaignId) };
  }],
  ['POST', '/api/campaigns/:campaignId/results/publish', ({ req, params }) => {
    requireRole(req, 'executive');
    const campaignId = campaignOr404(params.campaignId).id;
    if (scheduleOf(campaignId).status !== 'confirmed') throw new ApiError(409, 'CONFLICT', 'Confirm the schedule first.');
    const state = resultsOf(campaignId);
    if (state.status === 'published') throw new ApiError(409, 'CONFLICT', 'The results are already published.');
    const { rows } = resultsBody(campaignId).results;
    const missing = rows.filter((r) => !r.decision);
    if (missing.length) {
      throw new ApiError(409, 'CONFLICT', `Cannot publish: no decision for ${missing.map((r) => `${r.applicationId} (${r.applicantName})`).join(', ')}.`);
    }
    Object.assign(state, { status: 'published', publishedAt: now() });
    for (const r of rows) {
      notifications.push({
        id: `N-${r.applicationId}`, applicantId: db.applications.find((a) => a.id === r.applicationId).applicantId,
        applicationId: r.applicationId, createdAt: state.publishedAt,
        message: `Your result for ${r.positionTitle} (${r.applicationId}): ${r.decision === 'pass' ? 'Pass' : 'Fail'}.`,
      });
    }
    return { status: 200, body: resultsBody(campaignId) };
  }],
  ['GET', '/api/notifications', ({ req }) => {
    const user = requireRole(req, 'applicant');
    const mine = notifications
      .filter((n) => n.applicantId === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id))
      .map(({ id, applicationId, message, createdAt }) => ({ id, applicationId, message, createdAt }));
    return { status: 200, body: { notifications: mine } };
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
  let headers = /^\/api\/(applications|interviews)(?:\/|$)/.test(url.pathname)
    ? { 'Cache-Control': 'private, no-store' } : {};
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
    res.writeHead(status, { ...headers, 'Content-Type': 'application/json; charset=utf-8' }).end(JSON.stringify(body));
  }
  console.log(`${req.method} ${url.pathname}${url.search} ${status}`);
});

server.listen(PORT, () => console.log(`ClubFlow mock on http://localhost:${PORT} (MOCK_MODE=${MODE})`));
