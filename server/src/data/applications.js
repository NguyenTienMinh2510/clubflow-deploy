// Contract 04. Serialize application writes behind the schedule, then campaign,
// then application row. Values always remain SQL parameters.
import { withTransaction } from '../db.js';
import { badRequest, forbidden, notFound, conflict } from '../errors.js';
import { loadCampaign, timestamp } from './campaigns.js';
import { assertNotConfirmed } from './schedule.js';
import { config } from '../config.js';
import { accepting } from './campaigns.js';
import { randomUUID } from 'node:crypto';
import { mkdir, open, unlink, readFile, realpath, lstat } from 'node:fs/promises';
import { join, resolve, basename, dirname } from 'node:path';

const missing = () => notFound('The resource was not found.');
const denied = () => forbidden('You may not access this resource.');
const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const count = (value) => Array.from(value).length;
const normalized = (value) =>
  String(value)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[đĐ]/gu, 'd')
    .toLowerCase()
    .trim()
    .replace(/\s+/gu, ' ');
const queryError = () => badRequest({}, 'Query parameters are not supported.');

export function noQuery(params) {
  if ([...params].length) throw queryError();
}

async function rows(db, campaignId = null, applicantId = null, id = null) {
  return (
    await db.query(
      `SELECT a.*, u.name AS applicant_name, u.student_id, u.faculty,
    c.name AS campaign_name, p.title AS position_title,
    s.status AS schedule_status, s.confirmed_at,
    i.status AS interview_status, i.starts_at AS interview_start, i.ends_at AS interview_end,
    i.interviewer_id, i.room_id, rooms.name AS room_name,
    r.status AS results_status, rd.decision,
    ARRAY(SELECT aw.window_id FROM application_windows aw WHERE aw.application_id=a.id ORDER BY aw.window_id) AS window_ids
    FROM applications a JOIN users u ON u.id=a.applicant_id
    JOIN campaigns c ON c.id=a.campaign_id JOIN positions p ON p.id=a.position_id
    LEFT JOIN schedules s ON s.campaign_id=a.campaign_id
    LEFT JOIN interviews i ON i.application_id=a.id AND i.campaign_id=a.campaign_id
    LEFT JOIN rooms ON rooms.id=i.room_id
    LEFT JOIN results r ON r.campaign_id=a.campaign_id
    LEFT JOIN result_decisions rd ON rd.application_id=a.id
    WHERE ($1::text IS NULL OR a.campaign_id=$1)
      AND ($2::text IS NULL OR a.applicant_id=$2) AND ($3::text IS NULL OR a.id=$3)`,
      [campaignId, applicantId, id],
    )
  ).rows;
}

function summary(a) {
  if (a.schedule_status == null || a.results_status == null)
    throw new Error('Canonical application state is unavailable.');
  const assigned =
    a.schedule_status === 'confirmed' &&
    a.confirmed_at &&
    a.interview_status === 'proposed' &&
    a.interviewer_id &&
    a.room_id &&
    a.interview_start &&
    a.interview_end;
  return {
    id: a.id,
    campaignId: a.campaign_id,
    applicantId: a.applicant_id,
    positionId: a.position_id,
    submittedAt: timestamp(a.submitted_at),
    status: a.status,
    campaign: { id: a.campaign_id, name: a.campaign_name },
    position: { id: a.position_id, title: a.position_title },
    interview: assigned
      ? {
          start: timestamp(a.interview_start),
          end: timestamp(a.interview_end),
          room: { id: a.room_id, name: a.room_name },
        }
      : null,
    result: a.results_status === 'published' && a.status !== 'rejected' ? a.decision : null,
  };
}
const applicant = (a) => ({ name: a.applicant_name, studentId: a.student_id, faculty: a.faculty });
const listRow = (a) => ({ ...summary(a), applicant: applicant(a), email: a.email, phone: a.phone });
function detail(a, executive) {
  return {
    ...summary(a),
    email: a.email,
    phone: a.phone,
    statement: a.statement,
    windowIds: a.window_ids,
    cv: a.cv_file_name && a.cv_path ? { fileName: a.cv_file_name, sizeBytes: a.cv_size_bytes } : null,
    applicant: applicant(a),
    rejectionReason: a.status === 'rejected' ? a.rejection_reason : null,
    ...(executive ? { note: a.note, reviewLocked: a.schedule_status === 'confirmed' } : {}),
  };
}

async function filters(db, params, mode = 'list') {
  const allowed = [
    'campaignId',
    'q',
    'positionId',
    'status',
    ...(mode === 'statistics' ? [] : ['sortBy', 'sortOrder']),
    ...(mode === 'list' ? ['page', 'pageSize'] : []),
  ];
  for (const key of params.keys()) if (!allowed.includes(key) || params.getAll(key).length !== 1) throw queryError();
  const fields = {};
  const campaignId = params.get('campaignId')?.trim();
  if (!campaignId) fields.campaignId = 'Choose a campaign.';
  const rawQ = (params.get('q') ?? '').trim().replace(/\s+/gu, ' ');
  const q = normalized(rawQ);
  if (count(rawQ) > 100) fields.q = 'Use at most 100 characters.';
  const status = params.get('status');
  if (status !== null && !['submitted', 'shortlisted', 'rejected'].includes(status))
    fields.status = 'Choose a supported application status.';
  const sortBy = params.get('sortBy') ?? 'submittedAt',
    sortOrder = params.get('sortOrder') ?? 'asc';
  if (!['submittedAt', 'applicantName', 'positionTitle', 'status'].includes(sortBy))
    fields.sortBy = 'Choose a supported sort field.';
  if (!['asc', 'desc'].includes(sortOrder)) fields.sortOrder = 'Choose asc or desc.';
  const integer = (name, fallback, max) => {
    const raw = params.get(name);
    if (raw === null) return fallback;
    const n = Number(raw);
    if (!/^[1-9][0-9]*$/.test(raw) || !Number.isSafeInteger(n) || n > max)
      fields[name] = 'Enter a supported positive integer.';
    return n;
  };
  const page = integer('page', 1, Number.MAX_SAFE_INTEGER),
    pageSize = integer('pageSize', 10, 100);
  const positionId = params.get('positionId');
  if (positionId !== null && !positionId.trim()) fields.positionId = 'Choose a position.';
  if (Object.keys(fields).length) throw badRequest(fields);
  if (!(await db.query('SELECT id FROM campaigns WHERE id=$1', [campaignId])).rowCount) throw missing();
  if (positionId !== null) {
    const position = (await db.query('SELECT campaign_id FROM positions WHERE id=$1', [positionId])).rows[0];
    if (!position) throw missing();
    if (position.campaign_id !== campaignId) throw denied();
  }
  return { campaignId, q, positionId, status, sortBy, sortOrder, page, pageSize };
}

function codepoints(a, b) {
  const left = Array.from(a),
    right = Array.from(b);
  for (let i = 0; i < Math.min(left.length, right.length); i++) {
    const d = left[i].codePointAt(0) - right[i].codePointAt(0);
    if (d) return d;
  }
  return left.length - right.length;
}
function selection(all, f) {
  const filtered = all.filter(
    (a) =>
      (!f.positionId || a.position_id === f.positionId) &&
      (!f.status || a.status === f.status) &&
      (!f.q || [a.id, a.applicant_name, a.student_id, a.email].some((value) => normalized(value).includes(f.q))),
  );
  const value = (a) =>
    f.sortBy === 'submittedAt'
      ? new Date(a.submitted_at).getTime()
      : normalized(
          f.sortBy === 'applicantName' ? a.applicant_name : f.sortBy === 'positionTitle' ? a.position_title : a.status,
        );
  return filtered.sort((a, b) => {
    const av = value(a),
      bv = value(b);
    const primary = typeof av === 'number' ? av - bv : codepoints(av, bv);
    return primary * (f.sortOrder === 'desc' ? -1 : 1) || codepoints(a.id, b.id);
  });
}

export async function readApplications(user, params) {
  return withTransaction(async (db) => {
    if (user.role === 'applicant') {
      noQuery(params);
      return {
        applications: (await rows(db, null, user.id))
          .sort((a, b) => new Date(a.submitted_at) - new Date(b.submitted_at) || codepoints(a.id, b.id))
          .map(summary),
      };
    }
    const f = await filters(db, params);
    const all = selection(await rows(db, f.campaignId), f);
    return {
      applications: all.slice((f.page - 1) * f.pageSize, f.page * f.pageSize).map(listRow),
      pagination: {
        page: f.page,
        pageSize: f.pageSize,
        totalItems: all.length,
        totalPages: Math.ceil(all.length / f.pageSize),
      },
    };
  });
}
export async function readApplication(user, id) {
  return withTransaction(async (db) => {
    const a = (await rows(db, null, null, id))[0];
    if (!a) throw missing();
    if (user.role === 'applicant' && a.applicant_id !== user.id) throw denied();
    return detail(a, user.role === 'executive');
  });
}

export async function changeApplication(id, body, operation, json) {
  return withTransaction(async (db) => {
    const reference = (await db.query('SELECT campaign_id FROM applications WHERE id=$1', [id])).rows[0];
    if (!reference) throw missing();
    await loadCampaign(db, reference.campaign_id, true);
    await assertNotConfirmed(db, reference.campaign_id);
    const a = (await db.query('SELECT * FROM applications WHERE id=$1 FOR UPDATE', [id])).rows[0];
    if (!a) throw missing();
    if (!json || !object(body)) throw badRequest({}, 'Send a JSON object.');
    const keys = operation === 'note' ? ['note'] : ['status', 'rejectionReason'];
    const fields = Object.fromEntries(
      Object.keys(body)
        .filter((key) => !keys.includes(key))
        .map((key) => [key, 'This field is not accepted.']),
    );
    if (operation === 'note') {
      if (typeof body.note !== 'string' || count(body.note) > 2000)
        fields.note = 'Enter a note of at most 2000 characters.';
      if (Object.keys(fields).length) throw badRequest(fields);
      await db.query('UPDATE applications SET note=$2 WHERE id=$1', [id, body.note]);
      return { id, note: body.note };
    }
    if (!['shortlisted', 'rejected'].includes(body.status)) fields.status = 'Choose Shortlisted or Rejected.';
    const supplied = Object.hasOwn(body, 'rejectionReason');
    if (
      supplied &&
      body.rejectionReason !== null &&
      (typeof body.rejectionReason !== 'string' || count(body.rejectionReason.trim()) > 500)
    )
      fields.rejectionReason = 'Enter a reason of at most 500 characters.';
    const reason = typeof body.rejectionReason === 'string' ? body.rejectionReason.trim() || null : null;
    if (body.status === 'shortlisted' && reason !== null)
      fields.rejectionReason = 'A shortlisted application cannot have a rejection reason.';
    if (Object.keys(fields).length) throw badRequest(fields);
    if (a.status !== 'submitted') {
      if (a.status !== body.status || (supplied && reason !== a.rejection_reason))
        throw conflict('This application has already been reviewed.');
      return { id, status: a.status, rejectionReason: a.rejection_reason };
    }
    await db.query('UPDATE applications SET status=$2,rejection_reason=$3 WHERE id=$1', [id, body.status, reason]);
    return { id, status: body.status, rejectionReason: reason };
  });
}

export async function createApplication(user, body, file) {
  let createdPath;
  try {
    return await withTransaction(async (db) => {
      const identifiers = {};
      for (const key of ['campaignId', 'positionId'])
        if (typeof body?.[key] !== 'string' || !body[key].trim())
          identifiers[key] = 'Choose a ' + (key === 'campaignId' ? 'campaign.' : 'position.');
      if (Object.keys(identifiers).length) throw badRequest(identifiers);
      let campaign;
      try {
        campaign = await loadCampaign(db, body.campaignId.trim(), true);
      } catch (error) {
        if (error.status === 404) throw missing();
        throw error;
      }
      const positionId = body.positionId.trim();
      if (!campaign.positions.some((p) => p.id === positionId)) throw missing();
      if (!(await db.query('SELECT id FROM users WHERE id=$1 AND role=$2', [user.id, 'applicant'])).rowCount)
        throw denied();
      const fields = {};
      for (const key of ['email', 'phone', 'statement'])
        if (typeof body[key] !== 'string' || !body[key].trim()) fields[key] = 'Include this field.';
      if (typeof body.email === 'string' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim()))
        fields.email = 'Enter a valid email address.';
      if (typeof body.statement === 'string' && body.statement.trim().split(/\s+/u).length > 300)
        fields.statement = 'The statement must be at most 300 words.';
      let windowIds;
      try {
        if (typeof body.windowIds !== 'string') throw Error();
        windowIds = JSON.parse(body.windowIds);
      } catch {
        windowIds = null;
      }
      if (
        !Array.isArray(windowIds) ||
        windowIds.length < 3 ||
        windowIds.some((id) => typeof id !== 'string' || !id.trim()) ||
        new Set(windowIds).size !== windowIds.length
      )
        fields.windowIds = 'Choose at least three distinct interview windows.';
      else if (windowIds.some((id) => !campaign.interviewWindows.some((w) => w.id === id)))
        fields.windowIds = 'Choose only interview windows offered by this campaign.';
      if (
        !file ||
        file.size === 0 ||
        file.mimetype.toLowerCase() !== 'application/pdf' ||
        !/\.pdf$/i.test(file.originalname) ||
        file.buffer.subarray(0, 5).toString('ascii') !== '%PDF-'
      )
        fields.cv = 'Upload a PDF file.';
      if (file?.size > 5 * 1024 * 1024) fields.cv = 'The CV must be at most 5 MB.';
      if (Object.keys(fields).length) throw badRequest(fields);
      const existing = (
        await db.query('SELECT id FROM applications WHERE applicant_id=$1 AND position_id=$2', [user.id, positionId])
      ).rows[0];
      if (existing) throw conflict(`You already applied for this position (${existing.id}).`);
      if (!accepting(campaign)) throw conflict('This campaign is not accepting applications.');
      await assertNotConfirmed(db, campaign.id);
      // Global allocator after schedule/campaign locks; no user-controlled SQL text.
      await db.query('SELECT pg_advisory_xact_lock(107,1)');
      const next = (
        await db.query("SELECT COALESCE(MAX(substring(id FROM '^A([0-9]+)$')::bigint),0)+1 AS value FROM applications")
      ).rows[0].value;
      const id = 'A' + String(next).padStart(2, '0');
      const stored = randomUUID() + '.pdf';
      await mkdir(config.uploadDir, { recursive: true });
      const target = join(config.uploadDir, stored);
      const handle = await open(target, 'wx', 0o600);
      createdPath = target;
      try {
        await handle.writeFile(file.buffer);
        await handle.sync();
      } finally {
        await handle.close();
      }
      const email = body.email.trim(),
        phone = body.phone.trim(),
        statement = body.statement.trim();
      await db.query(
        `INSERT INTO applications
        (id,campaign_id,position_id,applicant_id,submitted_at,status,rejection_reason,email,phone,statement,cv_file_name,cv_size_bytes,cv_path,note)
        VALUES ($1,$2,$3,$4,$5,'submitted',NULL,$6,$7,$8,$9,$10,$11,'')`,
        [
          id,
          campaign.id,
          positionId,
          user.id,
          config.appToday,
          email,
          phone,
          statement,
          file.originalname,
          file.size,
          stored,
        ],
      );
      for (const windowId of windowIds)
        await db.query('INSERT INTO application_windows(application_id,window_id) VALUES ($1,$2)', [id, windowId]);
      return {
        id,
        campaignId: campaign.id,
        positionId,
        applicantId: user.id,
        submittedAt: timestamp(config.appToday),
        status: 'submitted',
        email,
        phone,
        statement,
        windowIds,
        cv: { fileName: file.originalname, sizeBytes: file.size },
      };
    });
  } catch (error) {
    if (createdPath) {
      try {
        await unlink(createdPath);
      } catch (cleanup) {
        if (cleanup.code !== 'ENOENT') throw new AggregateError([error, cleanup], 'Upload rollback cleanup failed.');
      }
    }
    throw error;
  }
}

export async function applicationStatistics(params) {
  return withTransaction(async (db) => {
    const f = await filters(db, params, 'statistics');
    const all = selection(await rows(db, f.campaignId), f);
    const byStatus = { submitted: 0, shortlisted: 0, rejected: 0 };
    for (const row of all) byStatus[row.status]++;
    return { totalApplications: all.length, totalApplicants: new Set(all.map((a) => a.applicant_id)).size, byStatus };
  });
}

export async function exportApplications(params) {
  return withTransaction(async (db) => {
    const f = await filters(db, params, 'export');
    const all = selection(await rows(db, f.campaignId), f);
    const headers = [
      'id',
      'applicantName',
      'studentId',
      'email',
      'campaignId',
      'campaignName',
      'positionId',
      'positionTitle',
      'submittedAt',
      'status',
    ];
    const cell = (value) => {
      let text = String(value ?? '');
      if (/^[=+\-@]/u.test(text.trimStart()) || /^[\t\r\n]/u.test(text)) text = "'" + text;
      return '"' + text.replaceAll('"', '""') + '"';
    };
    const records = all.map((a) => [
      a.id,
      a.applicant_name,
      a.student_id,
      a.email,
      a.campaign_id,
      a.campaign_name,
      a.position_id,
      a.position_title,
      timestamp(a.submitted_at),
      a.status,
    ]);
    return Buffer.from(
      '\uFEFF' + [headers, ...records].map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n',
      'utf8',
    );
  });
}

export async function applicationCv(user, id) {
  return withTransaction(async (db) => {
    const a = (await rows(db, null, null, id))[0];
    if (!a) throw missing();
    if (user.role === 'applicant' && a.applicant_id !== user.id) throw denied();
    if (user.role === 'interviewer') {
      if (
        a.schedule_status !== 'confirmed' ||
        !a.confirmed_at ||
        a.interviewer_id !== user.id ||
        a.interview_status !== 'proposed'
      )
        throw denied();
      const qualified = await db.query(
        `SELECT 1 FROM interviewer_positions ip JOIN users u ON u.id=ip.user_id
        WHERE ip.campaign_id=$1 AND ip.user_id=$2 AND ip.position_id=$3 AND u.role=$4`,
        [a.campaign_id, user.id, a.position_id, 'interviewer'],
      );
      if (!qualified.rowCount) throw denied();
    }
    if (!a.cv_path || !a.cv_file_name || !a.cv_size_bytes || basename(a.cv_path) !== a.cv_path) throw missing();
    try {
      const root = await realpath(config.uploadDir),
        target = resolve(root, a.cv_path);
      const info = await lstat(target);
      if (!info.isFile() || info.isSymbolicLink() || info.size > 5 * 1024 * 1024) throw missing();
      const actual = await realpath(target);
      if (dirname(actual) !== root) throw missing();
      const bytes = await readFile(actual);
      if (!bytes.length || bytes.subarray(0, 5).toString('ascii') !== '%PDF-') throw missing();
      return bytes;
    } catch (error) {
      if (['ENOENT', 'ENOTDIR'].includes(error.code)) throw missing();
      throw error;
    }
  });
}
