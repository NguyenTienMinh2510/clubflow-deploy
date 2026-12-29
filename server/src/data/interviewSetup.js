// Contract 03: one persisted setup; no catalogue fallback for an empty saved selection.
import { withTransaction } from '../db.js';
import { assertNotConfirmed } from './schedule.js';
import { badRequest, conflict } from '../errors.js';
import { assertFreeInterviewDate, loadCampaign, editableView, timestamp } from './campaigns.js';
import { date, object, windows, instant, localDate, sameWindows } from '../campaign-validation.js';
const keys = ['interviewDate', 'interviewWindows', 'slotMinutes', 'roomIds', 'assignments'];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const set = (items) => [...items].sort();

async function context(db, id, write = false) {
  const c = await loadCampaign(db, id, write);
  if (c.status !== 'published' && c.workingDraft) c.closesAt = c.workingDraft.closesAt;
  c.rooms = (await db.query('SELECT id,name FROM rooms ORDER BY id')).rows;
  c.users = (
    await db.query(
      `SELECT u.id,u.name,u.role FROM users u
  LEFT JOIN interviewer_positions ip ON ip.user_id=u.id AND ip.campaign_id=$1
  LEFT JOIN positions p ON p.id=ip.position_id
  WHERE u.role='interviewer' GROUP BY u.id ORDER BY min(p.sort_order) NULLS LAST,u.id`,
      [id],
    )
  ).rows;
  c.roomIds = (
    await db.query('SELECT room_id FROM campaign_rooms WHERE campaign_id=$1 ORDER BY room_id', [id])
  ).rows.map((r) => r.room_id);
  const positions = (
    await db.query(
      `SELECT ip.user_id,ip.position_id FROM interviewer_positions ip
  JOIN positions p ON p.id=ip.position_id WHERE ip.campaign_id=$1 ORDER BY p.sort_order,ip.position_id`,
      [id],
    )
  ).rows;
  const availability = (
    await db.query(
      'SELECT user_id,starts_at,ends_at FROM interviewer_availability WHERE campaign_id=$1 ORDER BY starts_at,ends_at,id',
      [id],
    )
  ).rows;
  c.interviewers = c.users.map((u) => ({
    id: u.id,
    name: u.name,
    positionIds: positions.filter((p) => p.user_id === u.id).map((p) => p.position_id),
    availability: availability
      .filter((a) => a.user_id === u.id)
      .map((a) => ({ start: timestamp(a.starts_at), end: timestamp(a.ends_at) })),
  }));
  c.assignments = c.interviewers
    .filter((u) => u.positionIds.length || u.availability.length)
    .map((u) => ({ interviewerId: u.id, positionIds: u.positionIds, availability: u.availability }));
  return c;
}
const setupOf = (c) => ({
  campaignId: c.id,
  interviewDate: c.interviewDate,
  interviewWindows: c.interviewWindows,
  slotMinutes: c.slotMinutes,
  roomIds: c.roomIds,
  assignments: c.assignments,
  locks: editableView(c).locks,
});
export async function readSetup(id, resource = 'setup') {
  return withTransaction(async (db) => {
    const c = await context(db, id);
    if (resource === 'rooms') return c.rooms;
    if (resource === 'interviewers') return c.interviewers;
    return setupOf(c);
  });
}
function validate(c, body) {
  if (!object(body)) throw badRequest({}, 'Send a JSON object.');
  const fields = Object.create(null);
  for (const key of Object.keys(body)) if (!keys.includes(key)) fields[key] = 'This field is not accepted.';
  for (const key of keys) if (!Object.hasOwn(body, key)) fields[key] = 'Include this field.';
  if (Object.hasOwn(body, 'interviewDate') && !date(body.interviewDate))
    fields.interviewDate = 'Enter a valid interview date.';
  if (date(body.interviewDate) && Number.isFinite(instant(c.closesAt)) && body.interviewDate <= localDate(c.closesAt))
    fields.interviewDate = 'Interview date must be after the acceptance period.';
  if (Object.hasOwn(body, 'interviewWindows')) {
    windows(body.interviewWindows, body.interviewDate, fields);
    if (Array.isArray(body.interviewWindows) && !body.interviewWindows.length)
      fields.interviewWindows = 'Add at least one offered window.';
  }
  if (Object.hasOwn(body, 'slotMinutes') && ![15, 20, 30].includes(body.slotMinutes))
    fields.slotMinutes = 'Choose 15, 20 or 30 minutes.';
  if (Object.hasOwn(body, 'roomIds')) {
    if (!Array.isArray(body.roomIds)) fields.roomIds = 'Send a list of room ids.';
    else {
      const ids = new Set();
      body.roomIds.forEach((id, i) => {
        if (!c.rooms.some((r) => r.id === id)) fields[`roomIds[${i}]`] = 'Choose an existing room.';
        else if (ids.has(id)) fields[`roomIds[${i}]`] = 'Room ids must be unique.';
        ids.add(id);
      });
    }
  }
  if (Object.hasOwn(body, 'assignments')) {
    if (!Array.isArray(body.assignments)) fields.assignments = 'Send a list of assignments.';
    else {
      const users = new Set();
      const positionIds = new Set(
        (c.status === 'published' ? c.positions : (c.workingDraft ?? c).positions).map((p) => p.id),
      );
      body.assignments.forEach((a, i) => {
        const prefix = `assignments[${i}]`;
        if (!object(a)) {
          fields[prefix] = 'Enter an assignment.';
          return;
        }
        if (!c.users.some((u) => u.id === a.interviewerId && u.role === 'interviewer'))
          fields[`${prefix}.interviewerId`] = 'Choose an interviewer account.';
        else if (users.has(a.interviewerId)) fields[`${prefix}.interviewerId`] = 'Interviewer ids must be unique.';
        users.add(a.interviewerId);
        if (!Array.isArray(a.positionIds)) fields[`${prefix}.positionIds`] = 'Send a list of position ids.';
        else {
          const ids = new Set();
          a.positionIds.forEach((id, j) => {
            if (!positionIds.has(id)) fields[`${prefix}.positionIds[${j}]`] = 'Choose an existing campaign position.';
            else if (ids.has(id)) fields[`${prefix}.positionIds[${j}]`] = 'Position ids must be unique.';
            ids.add(id);
          });
        }
        if (!Array.isArray(a.availability)) fields[`${prefix}.availability`] = 'Send a list of availability ranges.';
        else {
          const ranges = [];
          a.availability.forEach((range, j) => {
            const key = `${prefix}.availability[${j}]`;
            if (!object(range)) {
              fields[key] = 'Enter an availability range.';
              return;
            }
            if (!Number.isFinite(instant(range.start)))
              fields[`${key}.start`] = 'Enter a valid timestamp with timezone.';
            if (!Number.isFinite(instant(range.end))) fields[`${key}.end`] = 'Enter a valid timestamp with timezone.';
            if (Number.isFinite(instant(range.start)) && Number.isFinite(instant(range.end))) {
              if (instant(range.end) <= instant(range.start)) fields[`${key}.end`] = 'End must be after start.';
              if (
                date(body.interviewDate) &&
                (localDate(range.start) !== body.interviewDate || localDate(range.end) !== body.interviewDate)
              )
                fields[`${key}.start`] = 'Availability must be on the interview date.';
              if (
                ranges.some((old) => instant(range.start) < instant(old.end) && instant(range.end) > instant(old.start))
              )
                fields[`${key}.start`] = 'Availability ranges must not overlap.';
              ranges.push(range);
            }
          });
        }
      });
    }
  }

  if (Object.keys(fields).length) throw badRequest(fields);
}
function guards(c, body) {
  const old = setupOf(c);
  if (
    c.applications.length &&
    (old.interviewDate !== body.interviewDate || !sameWindows(old.interviewWindows, body.interviewWindows))
  )
    throw conflict('The interview date and offered windows are locked after the first application.');
  if (c.scheduleStatus === 'draft') {
    const sameBase =
      body.interviewDate === old.interviewDate &&
      sameWindows(body.interviewWindows, old.interviewWindows) &&
      body.slotMinutes === old.slotMinutes &&
      same(set(body.roomIds), set(old.roomIds));
    const extendOnly =
      old.assignments.length === body.assignments.length &&
      old.assignments.every((a) => {
        const b = body.assignments.find((v) => v.interviewerId === a.interviewerId);
        return (
          b &&
          same(set(a.positionIds), set(b.positionIds)) &&
          a.availability.every((range) =>
            b.availability.some(
              (r) => instant(r.start) <= instant(range.start) && instant(r.end) >= instant(range.end),
            ),
          )
        );
      });
    if (!sameBase || !extendOnly)
      throw conflict(
        'Only unchanged setup or extended interviewer availability may be saved while a schedule draft exists.',
      );
  }
}
export async function writeSetup(id, body, json = true) {
  return withTransaction(async (db) => {
    const c = await context(db, id, true);
    // context() already holds the exclusive schedule lock, matching Confirm's lock order.
    await assertNotConfirmed(db, id);
    if (!json) throw badRequest({}, 'Send a JSON object.');
    validate(c, body);
    await assertFreeInterviewDate(db, body.interviewDate, id);
    guards(c, body);
    if (!sameWindows(body.interviewWindows, c.interviewWindows)) {
      await db.query('DELETE FROM interview_windows WHERE campaign_id=$1', [id]);
      for (const w of body.interviewWindows)
        await db.query('INSERT INTO interview_windows(id,campaign_id,starts_at,ends_at) VALUES($1,$2,$3,$4)', [
          w.id,
          id,
          w.start,
          w.end,
        ]);
    }
    await db.query('UPDATE campaigns SET interview_date=$2,slot_minutes=$3 WHERE id=$1', [
      id,
      body.interviewDate,
      body.slotMinutes,
    ]);
    await db.query('DELETE FROM campaign_rooms WHERE campaign_id=$1', [id]);
    for (const room of body.roomIds)
      await db.query('INSERT INTO campaign_rooms(campaign_id,room_id) VALUES($1,$2)', [id, room]);
    await db.query('DELETE FROM interviewer_positions WHERE campaign_id=$1', [id]);
    await db.query('DELETE FROM interviewer_availability WHERE campaign_id=$1', [id]);
    for (const a of body.assignments) {
      for (const position of a.positionIds)
        await db.query('INSERT INTO interviewer_positions(campaign_id,user_id,position_id) VALUES($1,$2,$3)', [
          id,
          a.interviewerId,
          position,
        ]);
      for (const r of a.availability)
        await db.query(
          'INSERT INTO interviewer_availability(campaign_id,user_id,starts_at,ends_at) VALUES($1,$2,$3,$4)',
          [id, a.interviewerId, r.start, r.end],
        );
    }
    return setupOf(await context(db, id, true));
  });
}
