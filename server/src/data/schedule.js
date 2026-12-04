// Reads and writes the schedule of one campaign (schedules + interviews). Call inside withTransaction.
import { config } from '../config.js';
import { conflict, notFound } from '../errors.js';

const ms = (date) => (date == null ? null : date.getTime());

// Everything the scheduling rules need, in one consistent read. Locks the schedule row FIRST, then
// reads: a write of 02/03/04 holds that row too (assertNotConfirmed), so every query below sees its
// committed result, never a campaign read before the wait. Lock order everywhere: schedules, then the rest.
export async function loadContext(db, campaignId) {
  const { rows: schedules } = await db.query(
    'SELECT status, params, confirmed_at FROM schedules WHERE campaign_id = $1 FOR UPDATE',
    [campaignId],
  );
  const { rows: campaigns } = await db.query(
    `SELECT id, status, opens_at, closes_at, closed_early_at, to_char(interview_date, 'YYYY-MM-DD') AS interview_date,
            slot_minutes FROM campaigns WHERE id = $1`,
    [campaignId],
  );
  if (!campaigns[0] || !schedules[0]) throw notFound(`No campaign ${campaignId}.`);
  // One after the other: a transaction client runs one query at a time.
  const q = async (text, params = [campaignId]) => (await db.query(text, params)).rows;
  const positions = await q('SELECT id, title, short_name FROM positions WHERE campaign_id = $1');
  const windows = await q(
    'SELECT id, starts_at, ends_at FROM interview_windows WHERE campaign_id = $1 ORDER BY starts_at, id',
  );
  const selected = await q('SELECT room_id FROM campaign_rooms WHERE campaign_id = $1 ORDER BY room_id');
  const interviewerPositions = await q(
    'SELECT user_id, position_id FROM interviewer_positions WHERE campaign_id = $1 ORDER BY user_id',
  );
  const availability = await q(
    'SELECT user_id, starts_at, ends_at FROM interviewer_availability WHERE campaign_id = $1',
  );
  const apps = await q(`SELECT a.id, a.applicant_id, a.position_id, a.status, a.submitted_at,
              coalesce(array_agg(aw.window_id) FILTER (WHERE aw.window_id IS NOT NULL), '{}') AS window_ids
         FROM applications a LEFT JOIN application_windows aw ON aw.application_id = a.id
        WHERE a.campaign_id = $1 GROUP BY a.id`);
  const interviews = await q(`SELECT application_id, status, starts_at, ends_at, interviewer_id, room_id, reason
         FROM interviews WHERE campaign_id = $1`);
  const users = await q('SELECT id, name FROM users', []);
  const rooms = await q('SELECT id, name FROM rooms', []);

  const interviewers = new Map();
  for (const { user_id, position_id } of interviewerPositions) {
    if (!interviewers.has(user_id))
      interviewers.set(user_id, { id: user_id, positionIds: new Set(), availability: [] });
    interviewers.get(user_id).positionIds.add(position_id);
  }
  for (const a of availability) {
    interviewers.get(a.user_id)?.availability.push({ start: ms(a.starts_at), end: ms(a.ends_at) });
  }
  const roomNames = new Map(rooms.map((r) => [r.id, r.name]));

  return {
    campaign: {
      id: campaigns[0].id,
      interviewDate: campaigns[0].interview_date,
      slotMinutes: campaigns[0].slot_minutes,
      status: campaigns[0].status,
      opensAt: ms(campaigns[0].opens_at),
      closesAt: ms(campaigns[0].closes_at),
      closedEarlyAt: ms(campaigns[0].closed_early_at),
      positions: new Map(positions.map((p) => [p.id, { title: p.title, shortName: p.short_name }])),
    },
    schedule: schedules[0],
    windows: windows.map((w) => ({ id: w.id, start: ms(w.starts_at), end: ms(w.ends_at) })),
    rooms: selected.map((r) => ({ id: r.room_id, name: roomNames.get(r.room_id) })),
    roomNames,
    interviewers, // in user id order: the fixed order first fit tries them in
    names: new Map(users.map((u) => [u.id, u.name])),
    apps: new Map(
      apps.map((a) => [
        a.id,
        {
          id: a.id,
          applicantId: a.applicant_id,
          positionId: a.position_id,
          status: a.status,
          submittedAt: ms(a.submitted_at),
          windowIds: new Set(a.window_ids),
        },
      ]),
    ),
    rows: interviews.map((i) => ({
      applicationId: i.application_id,
      status: i.status,
      start: ms(i.starts_at),
      end: ms(i.ends_at),
      interviewerId: i.interviewer_id,
      roomId: i.room_id,
      reason: i.reason,
    })),
  };
}

// Replaces the draft: every row is written again because a change can alter any row's status.
export async function saveDraft(db, campaignId, params, rows) {
  await db.query('DELETE FROM interviews WHERE campaign_id = $1', [campaignId]);
  for (const r of rows) {
    await db.query(
      `INSERT INTO interviews (id, campaign_id, application_id, status, starts_at, ends_at, interviewer_id, room_id, reason)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        `I-${r.applicationId}`,
        campaignId,
        r.applicationId,
        r.status,
        r.start == null ? null : new Date(r.start),
        r.end == null ? null : new Date(r.end),
        r.interviewerId,
        r.roomId,
        r.reason,
      ],
    );
  }
  await db.query("UPDATE schedules SET status = 'draft', params = $2 WHERE campaign_id = $1", [campaignId, params]);
}

// confirmedAt is the demo's now (APP_TODAY), never the machine clock, like publishedAt in 07.
export async function confirmSchedule(db, campaignId) {
  const { rows } = await db.query(
    "UPDATE schedules SET status = 'confirmed', confirmed_at = $2 WHERE campaign_id = $1 RETURNING confirmed_at",
    [campaignId, new Date(config.appToday)],
  );
  return rows[0].confirmed_at;
}

export const READ_ONLY = 'The schedule is confirmed and read-only.';

// R7 lock: every write to a campaign, its interview setup, its applications or its schedule calls this
// first, inside the same transaction. FOR SHARE waits for a Confirm in progress, so no write slips in after it.
export async function assertNotConfirmed(db, campaignId) {
  const { rows } = await db.query('SELECT status FROM schedules WHERE campaign_id = $1 FOR SHARE', [campaignId]);
  if (rows[0]?.status === 'confirmed') throw conflict(READ_ONLY);
}
