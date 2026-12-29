// Contract 02 persistence. All user-controlled values are query parameters.
// Schedule row first, campaign row second: shared serialization boundary for 02/03/05.
import { randomUUID } from 'node:crypto';
import { query, withTransaction } from '../db.js';
import { assertNotConfirmed } from './schedule.js';
import { config } from '../config.js';
import { badRequest, conflict, notFound } from '../errors.js';
import { contentKeys, instant, sameWindows, validateCampaign, validateNewCampaign } from '../campaign-validation.js';

export const timestamp = (value) =>
  value == null
    ? null
    : new Date(new Date(value).getTime() + 7 * 60 * 60 * 1000)
        .toISOString()
        .replace(/\.000Z$/, '+07:00')
        .replace(/Z$/, '+07:00');

export async function loadCampaign(db, id, write = false) {
  // Resolve before locks so unknown IDs retain their 404 semantics.
  const exists = await db.query('SELECT id FROM campaigns WHERE id = $1', [id]);
  if (!exists.rowCount) throw notFound(`No campaign ${id}.`);
  const schedules = await db.query(
    write
      ? 'SELECT status FROM schedules WHERE campaign_id = $1 FOR UPDATE'
      : 'SELECT status FROM schedules WHERE campaign_id = $1 FOR SHARE',
    [id],
  );
  const rows = await db.query(
    write
      ? "SELECT *, to_char(interview_date, 'YYYY-MM-DD') AS day FROM campaigns WHERE id = $1 FOR UPDATE"
      : "SELECT *, to_char(interview_date, 'YYYY-MM-DD') AS day FROM campaigns WHERE id = $1 FOR SHARE",
    [id],
  );
  const c = rows.rows[0];
  const positions = await db.query('SELECT * FROM positions WHERE campaign_id = $1 ORDER BY sort_order, id', [id]);
  const windows = await db.query('SELECT * FROM interview_windows WHERE campaign_id = $1 ORDER BY starts_at, id', [id]);
  const apps = await db.query('SELECT id, position_id FROM applications WHERE campaign_id = $1 ORDER BY id', [id]);
  const assignments = await db.query('SELECT position_id FROM interviewer_positions WHERE campaign_id = $1', [id]);
  return {
    id: c.id,
    club: c.club,
    name: c.name,
    description: c.description,
    instructions: c.instructions,
    opensAt: timestamp(c.opens_at),
    closesAt: timestamp(c.closes_at),
    status: c.status,
    closedEarlyAt: timestamp(c.closed_early_at),
    interviewDate: c.day,
    slotMinutes: c.slot_minutes,
    workingDraft: c.working_draft,
    scheduleStatus: schedules.rows[0]?.status ?? 'none',
    positions: positions.rows.map((p) => ({
      id: p.id,
      title: p.title,
      shortName: p.short_name,
      department: p.department,
      quota: p.quota,
      description: p.description,
      requirements: p.requirements,
    })),
    interviewWindows: windows.rows.map((w) => ({ id: w.id, start: timestamp(w.starts_at), end: timestamp(w.ends_at) })),
    applications: apps.rows,
    assignedPositions: assignments.rows.map((a) => a.position_id),
  };
}
export const accepting = (c) =>
  c.status === 'published' &&
  instant(config.appToday) >= instant(c.opensAt) &&
  instant(config.appToday) < instant(c.closesAt) &&
  !c.closedEarlyAt &&
  c.scheduleStatus !== 'confirmed';
export function publicView(c, values = c) {
  return {
    id: c.id,
    ...Object.fromEntries(contentKeys.map((k) => [k, values[k]])),
    status: 'published',
    interviewDate: c.interviewDate,
    interviewWindows: c.interviewWindows,
    slotMinutes: c.slotMinutes,
    acceptingApplications: accepting(c),
    closedEarlyAt: c.closedEarlyAt,
  };
}
export function editableView(c) {
  return {
    ...publicView(c, c.workingDraft ?? c),
    status: c.workingDraft ? 'draft' : c.status,
    locks: {
      configuration: c.scheduleStatus === 'confirmed',
      interviewDate: c.applications.length > 0,
      interviewWindows: c.applications.length > 0,
    },
  };
}
export async function readCampaign(id, executive = false) {
  return withTransaction(async (db) => {
    let c;
    try {
      c = await loadCampaign(db, id);
    } catch (err) {
      if (!executive && err.status === 404) throw notFound(`No published campaign ${id}.`);
      throw err;
    }
    if (!executive && c.status !== 'published') throw notFound(`No published campaign ${id}.`);
    return executive ? editableView(c) : publicView(c);
  });
}
export async function listCampaigns() {
  return withTransaction(async (db) => {
    const { rows } = await db.query("SELECT id FROM campaigns WHERE status = 'published' ORDER BY opens_at, id");
    const result = [];
    for (const { id } of rows) result.push(publicView(await loadCampaign(db, id)));
    return result;
  });
}
export async function listAllCampaigns() {
  const { rows } = await query(
    `SELECT id, COALESCE(working_draft->>'name', name) AS name,
        CASE WHEN working_draft IS NULL THEN status ELSE 'draft' END AS status,
        to_char(interview_date, 'YYYY-MM-DD') AS "interviewDate"
       FROM campaigns ORDER BY opens_at, id`,
  );
  return { now: config.appToday, campaigns: rows };
}
export async function assertFreeInterviewDate(db, date, id = null) {
  const taken = await db.query('SELECT 1 FROM campaigns WHERE interview_date = $1 AND id IS DISTINCT FROM $2', [
    date,
    id,
  ]);
  if (taken.rowCount) throw badRequest({ interviewDate: 'Another campaign already interviews on this date.' });
}
export async function createCampaign(body, json) {
  if (!json) throw badRequest({}, 'Send a JSON object.');
  validateNewCampaign(body);
  return withTransaction(async (db) => {
    await assertFreeInterviewDate(db, body.interviewDate);
    const id = `c-${randomUUID()}`;
    await db.query(
      `INSERT INTO campaigns (id,club,name,description,instructions,opens_at,closes_at,status,interview_date,slot_minutes)
       VALUES ($1,$2,$3,'','',$4,$5,'draft',$6,20)`,
      [id, body.club.trim(), body.name.trim(), body.opensAt, body.closesAt, body.interviewDate],
    );
    await db.query('INSERT INTO campaign_rooms (campaign_id, room_id) SELECT $1, id FROM rooms', [id]);
    await db.query("INSERT INTO schedules (campaign_id, status) VALUES ($1, 'none')", [id]);
    await db.query("INSERT INTO results (campaign_id, status) VALUES ($1, 'unpublished')", [id]);
    return editableView(await loadCampaign(db, id));
  });
}
function writable(c) {
  if (c.status === 'published' && (c.closedEarlyAt || instant(config.appToday) >= instant(c.closesAt)))
    throw conflict('Campaign configuration cannot change after acceptance has ended.');
}
function snapshotAndReferences(c, body, replacing) {
  if (c.interviewDate !== body.interviewDate || !sameWindows(c.interviewWindows, body.interviewWindows))
    throw conflict(
      c.applications.length
        ? 'The interview date and offered windows are locked after the first application.'
        : 'The interview setup changed. Reload it before saving or publishing the campaign.',
    );
  const ids = new Set(body.positions.map((p) => p.id).filter(Boolean));
  for (const a of c.applications)
    if (!ids.has(a.position_id)) throw conflict(`Position ${a.position_id} has applications and cannot be removed.`);
  if (replacing && c.assignedPositions.some((id) => !ids.has(id)))
    throw conflict(
      'A position is assigned to an interviewer. Remove its assignment in Interview Setup before deleting it.',
    );
}
function normalizedContent(body, persist) {
  const values = Object.fromEntries(contentKeys.map((key) => [key, structuredClone(body[key])]));
  for (const key of ['club', 'name', 'description', 'instructions']) values[key] = values[key].trim();
  values.positions = values.positions.map((p) => {
    const row = {};
    if (p.id !== undefined) row.id = p.id;
    else if (persist) row.id = `p-${randomUUID()}`;
    for (const key of ['title', 'department', 'description', 'requirements']) row[key] = (p[key] ?? '').trim();
    row.shortName = p.shortName === undefined ? row.title : p.shortName.trim();
    row.quota = p.quota ?? null;
    return row;
  });
  return values;
}
async function replacePositions(db, id, positions) {
  // IDs referenced by applications/interviewer assignments are guarded above and by FKs.
  await db.query('DELETE FROM positions WHERE campaign_id = $1 AND NOT (id = ANY($2::text[]))', [
    id,
    positions.map((p) => p.id),
  ]);
  for (const [index, p] of positions.entries())
    await db.query(
      `
    INSERT INTO positions (id,campaign_id,sort_order,title,short_name,department,quota,description,requirements)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
    ON CONFLICT (id) DO UPDATE SET sort_order=EXCLUDED.sort_order,title=EXCLUDED.title,
      short_name=EXCLUDED.short_name,department=EXCLUDED.department,quota=EXCLUDED.quota,
      description=EXCLUDED.description,requirements=EXCLUDED.requirements
    WHERE positions.campaign_id = EXCLUDED.campaign_id`,
      [p.id, id, index, p.title, p.shortName, p.department, p.quota, p.description, p.requirements],
    );
}
export async function writeCampaign(id, body, operation, json = true) {
  return withTransaction(async (db) => {
    const c = await loadCampaign(db, id, true);
    // Keep the existing exclusive schedule lock before the shared check: no SHARE->UPDATE upgrade.
    await assertNotConfirmed(db, id);
    writable(c);
    if (!json) throw badRequest({}, 'Send a JSON object.');
    validateCampaign(c, body, operation === 'publish');
    const replacing = operation === 'publish' || (operation === 'draft' && c.status !== 'published');
    snapshotAndReferences(c, body, replacing);
    const values = normalizedContent(body, operation !== 'preview');
    if (operation === 'preview') return { ...publicView(c, values), status: 'draft', acceptingApplications: false };
    if (replacing) await replacePositions(db, id, values.positions);
    if (operation === 'publish') {
      await db.query(
        `UPDATE campaigns SET club=$2,name=$3,description=$4,instructions=$5,
        opens_at=$6,closes_at=$7,status='published',working_draft=NULL WHERE id=$1`,
        [id, values.club, values.name, values.description, values.instructions, values.opensAt, values.closesAt],
      );
    } else await db.query('UPDATE campaigns SET working_draft=$2 WHERE id=$1', [id, values]);
    return editableView(await loadCampaign(db, id, true));
  });
}
export async function closeCampaign(id, body, json = true) {
  return withTransaction(async (db) => {
    const c = await loadCampaign(db, id, true);
    await assertNotConfirmed(db, id);
    if (!json || body === null || typeof body !== 'object' || Array.isArray(body))
      throw badRequest({}, 'Send a JSON object.');
    const fields = Object.fromEntries(Object.keys(body).map((key) => [key, 'This field is not accepted.']));
    if (Object.keys(fields).length) throw badRequest(fields);
    if (c.status !== 'published' || instant(config.appToday) < instant(c.opensAt))
      throw conflict('Applications cannot be closed before they open.');
    if (accepting(c)) await db.query('UPDATE campaigns SET closed_early_at=$2 WHERE id=$1', [id, config.appToday]);
    return publicView(await loadCampaign(db, id, true));
  });
}
