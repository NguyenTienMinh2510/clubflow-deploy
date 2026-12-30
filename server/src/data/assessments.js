// Contract 06. Schedule-first transactions serialize confirmation and assessment creation.
import { withTransaction } from '../db.js';
import { badRequest, forbidden, notFound, conflict } from '../errors.js';
import { config } from '../config.js';
import { toVN } from '../schedule.js';

const missing = () => notFound('The resource was not found.');
const denied = () => forbidden('You may not access this resource.');
const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const validTime = (value) => value !== null && Number.isFinite(new Date(value).getTime());
const duplicate = () => conflict('This interview already has an assessment.');

function queryDate(params, allowDate = false) {
  for (const key of params.keys())
    if (!allowDate || key !== 'date') throw badRequest({}, 'Query parameters are not supported.');
  if (!params.has('date')) return null;
  const date = params.get('date');
  const time = Date.parse(date + 'T00:00:00+07:00');
  if (
    params.getAll('date').length !== 1 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number(date.slice(0, 4)) < 1 ||
    !Number.isFinite(time) ||
    toVN(time).slice(0, 10) !== date
  )
    throw badRequest({ date: 'Enter a valid date as YYYY-MM-DD.' });
  return date;
}

// In id order, so concurrent requests lock the schedules in the same order.
async function publishedCampaigns(db) {
  const { rows } = await db.query('SELECT id FROM campaigns WHERE status=$1 ORDER BY id', ['published']);
  return rows.map((row) => row.id);
}

async function schedule(db, campaignId) {
  const { rows } = await db.query('SELECT status,confirmed_at FROM schedules WHERE campaign_id=$1 FOR UPDATE', [
    campaignId,
  ]);
  if (!rows[0]) throw new Error('Canonical schedule state is unavailable.');
  return rows[0];
}

async function interviews(db, campaignId, id = null) {
  const { rows } = await db.query(
    `SELECT i.id,i.campaign_id,i.application_id,i.status,i.starts_at,i.ends_at,i.interviewer_id,i.room_id,
      a.campaign_id AS application_campaign_id,a.position_id,
      p.campaign_id AS position_campaign_id,p.title AS position_title,
      u.id AS applicant_id,u.name AS applicant_name,u.student_id,
      assigned.role AS interviewer_role,r.name AS room_name,
      EXISTS(SELECT 1 FROM interviewer_positions ip WHERE ip.campaign_id=i.campaign_id
        AND ip.user_id=i.interviewer_id AND ip.position_id=a.position_id) AS qualified,
      EXISTS(SELECT 1 FROM campaign_rooms cr WHERE cr.campaign_id=i.campaign_id AND cr.room_id=i.room_id) AS selected_room,
      EXISTS(SELECT 1 FROM assessments s WHERE s.interview_id=i.id) AS assessment_submitted
     FROM interviews i JOIN applications a ON a.id=i.application_id
     JOIN positions p ON p.id=a.position_id JOIN users u ON u.id=a.applicant_id
     LEFT JOIN users assigned ON assigned.id=i.interviewer_id LEFT JOIN rooms r ON r.id=i.room_id
     WHERE i.campaign_id=$1 AND ($2::text IS NULL OR i.id=$2) ORDER BY i.starts_at,i.id`,
    [campaignId, id],
  );
  return rows;
}

function canonical(row, state) {
  return (
    state.status === 'confirmed' &&
    validTime(state.confirmed_at) &&
    row.status === 'proposed' &&
    row.id === 'I-' + row.application_id &&
    row.campaign_id === row.application_campaign_id &&
    row.campaign_id === row.position_campaign_id &&
    row.interviewer_role === 'interviewer' &&
    row.qualified &&
    row.selected_room &&
    row.room_name &&
    validTime(row.starts_at) &&
    validTime(row.ends_at) &&
    row.ends_at > row.starts_at
  );
}

async function authorize(db, user, id, executiveRead = false) {
  const { rows: links } = await db.query(
    'SELECT i.campaign_id,a.id AS application_id FROM interviews i LEFT JOIN applications a ON a.id=i.application_id WHERE i.id=$1',
    [id],
  );
  if (!links[0]?.application_id) throw missing();
  const campaignId = links[0].campaign_id;
  const state = await schedule(db, campaignId);
  const { rows: locked } = await db.query('SELECT id FROM interviews WHERE id=$1 AND campaign_id=$2 FOR UPDATE', [
    id,
    campaignId,
  ]);
  if (!locked[0]) throw missing();
  const row = (await interviews(db, campaignId, id))[0];
  if (!row) throw missing();
  if (!(await publishedCampaigns(db)).includes(campaignId) || !canonical(row, state)) throw denied();
  if (user.role === 'executive' && executiveRead) {
    if (!(await db.query('SELECT id FROM users WHERE id=$1 AND role=$2', [user.id, 'executive'])).rowCount)
      throw denied();
  } else if (user.role !== 'interviewer' || row.interviewer_id !== user.id) throw denied();
  return row;
}

const presentInterview = (row) => ({
  id: row.id,
  applicationId: row.application_id,
  campaignId: row.campaign_id,
  positionId: row.position_id,
  interviewerId: row.interviewer_id,
  start: toVN(row.starts_at.getTime()),
  end: toVN(row.ends_at.getTime()),
  room: { id: row.room_id, name: row.room_name },
  applicant: { id: row.applicant_id, name: row.applicant_name, studentId: row.student_id },
  position: { id: row.position_id, title: row.position_title },
  assessmentSubmitted: row.assessment_submitted,
});
const presentAssessment = (row, applicationId) => ({
  id: row.id,
  interviewId: row.interview_id,
  applicationId,
  interviewerId: row.interviewer_id,
  comment: row.comment,
  scores: { fit: row.score_fit, communication: row.score_communication, motivation: row.score_motivation },
  recommendation: row.recommendation,
  submittedAt: toVN(row.submitted_at.getTime()),
});

export async function readInterviews(user, params) {
  const date = queryDate(params, true);
  return withTransaction(async (db) => {
    const mine = [];
    for (const campaignId of await publishedCampaigns(db)) {
      const state = await schedule(db, campaignId);
      if (state.status !== 'confirmed' || !validTime(state.confirmed_at)) continue;
      mine.push(
        ...(await interviews(db, campaignId)).filter(
          (row) =>
            canonical(row, state) &&
            row.interviewer_id === user.id &&
            (!date || toVN(row.starts_at.getTime()).slice(0, 10) === date),
        ),
      );
    }
    // Campaigns never share an interview date, so the start decides; rows of one campaign keep their order.
    return mine.sort((a, b) => a.starts_at - b.starts_at).map(presentInterview);
  });
}

export async function readInterview(user, id, params) {
  queryDate(params);
  return withTransaction(async (db) => presentInterview(await authorize(db, user, id)));
}

export async function readAssessment(user, id, params) {
  queryDate(params);
  return withTransaction(async (db) => {
    const row = await authorize(db, user, id, true);
    const { rows } = await db.query('SELECT * FROM assessments WHERE interview_id=$1', [id]);
    return rows[0] ? presentAssessment(rows[0], row.application_id) : null;
  });
}

function validate(body) {
  if (!object(body)) throw badRequest({}, 'Send a JSON object.');
  const fields = Object.create(null),
    scores = { fit: null, communication: null, motivation: null };
  for (const key of Object.keys(body))
    if (!['comment', 'scores', 'recommendation'].includes(key)) fields[key] = 'This field is not accepted.';
  if (typeof body.comment !== 'string' || !body.comment.trim()) fields.comment = 'Enter an assessment comment.';
  if (Object.hasOwn(body, 'scores')) {
    if (!object(body.scores)) fields.scores = 'Send a scores object.';
    else
      for (const [key, value] of Object.entries(body.scores)) {
        if (!Object.hasOwn(scores, key) || !Number.isInteger(value) || value < 1 || value > 5)
          fields['scores.' + key] = 'Choose an integer from 1 to 5 for a supported metric.';
        else scores[key] = value;
      }
  }
  if (Object.hasOwn(body, 'recommendation') && !['pass', 'fail'].includes(body.recommendation))
    fields.recommendation = 'Choose pass or fail.';
  if (Object.keys(fields).length) throw badRequest(fields);
  return { comment: body.comment.trim(), scores, recommendation: body.recommendation ?? null };
}

export async function createAssessment(user, id, params, readBody) {
  queryDate(params);
  return withTransaction(async (db) => {
    const row = await authorize(db, user, id);
    // The route supplies parsing only after actual assignment authorization, while the locks remain held.
    const value = validate(await readBody());
    if ((await db.query('SELECT id FROM assessments WHERE interview_id=$1', [id])).rowCount) throw duplicate();
    const now = Date.parse(config.appToday);
    if (!Number.isFinite(now)) throw new Error('The authoritative application clock is unavailable.');
    const { rows } = await db.query(
      `INSERT INTO assessments(id,interview_id,interviewer_id,comment,score_fit,score_communication,score_motivation,recommendation,submitted_at)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT(interview_id) DO NOTHING RETURNING *`,
      [
        'AS-' + id,
        id,
        user.id,
        value.comment,
        value.scores.fit,
        value.scores.communication,
        value.scores.motivation,
        value.recommendation,
        new Date(now),
      ],
    );
    if (!rows[0]) throw duplicate();
    return presentAssessment(rows[0], row.application_id);
  });
}
