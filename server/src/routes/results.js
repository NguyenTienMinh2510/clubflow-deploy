// 07-results.md: GET and PATCH results, POST publish (executive); GET notifications (applicant).
import { Router } from 'express';
import { config } from '../config.js';
import { query, withTransaction } from '../db.js';
import { badRequest, conflict, notFound } from '../errors.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { toVN } from '../schedule.js';

export const resultsRouter = Router();
resultsRouter.use('/:campaignId/results', requireAuth, requireRole('executive'));

export const notificationsRouter = Router();
notificationsRouter.use(requireAuth, requireRole('applicant'));

const LABEL = { pass: 'Pass', fail: 'Fail' };

// Locks the campaign's results row, so PATCH and Publish of one campaign run one after the other:
// a decision cannot slip in after Publish has checked the rows.
async function load(db, campaignId) {
  const { rows: results } = await db.query(
    `SELECT r.status, r.published_at, s.status AS schedule_status
       FROM results r JOIN schedules s ON s.campaign_id = r.campaign_id
      WHERE r.campaign_id = $1 FOR UPDATE OF r`,
    [campaignId],
  );
  if (!results[0]) throw notFound(`No campaign ${campaignId}.`);
  const { schedule_status: scheduleStatus, ...state } = results[0];
  // One row per interview of the confirmed schedule; none before Confirm.
  const { rows } = await db.query(
    `SELECT i.application_id, i.id AS interview_id, u.name AS applicant_name, a.applicant_id,
            p.id AS position_id, p.title AS position_title, i.starts_at,
            EXISTS (SELECT 1 FROM assessments s WHERE s.interview_id = i.id) AS has_assessment, d.decision
       FROM interviews i
       JOIN applications a ON a.id = i.application_id
       JOIN users u ON u.id = a.applicant_id
       JOIN positions p ON p.id = a.position_id
       LEFT JOIN result_decisions d ON d.application_id = i.application_id
      WHERE i.campaign_id = $1 AND $2
      ORDER BY i.starts_at, i.application_id`,
    [campaignId, scheduleStatus === 'confirmed'],
  );
  return { campaignId, confirmed: scheduleStatus === 'confirmed', ...state, rows };
}

const body = (r) => ({
  results: {
    campaignId: r.campaignId,
    status: r.status,
    publishedAt: r.published_at ? toVN(r.published_at.getTime()) : null,
    rows: r.rows.map((x) => ({
      applicationId: x.application_id,
      interviewId: x.interview_id,
      applicantName: x.applicant_name,
      positionId: x.position_id,
      positionTitle: x.position_title,
      start: toVN(x.starts_at.getTime()),
      hasAssessment: x.has_assessment,
      decision: x.decision,
    })),
  },
});

function assertOpen(r) {
  if (!r.confirmed) throw conflict('The schedule is not confirmed yet.');
  if (r.status === 'published') throw conflict('The results are published and read-only.');
}

resultsRouter.get('/:campaignId/results', async (req, res) => {
  res.json(body(await withTransaction((db) => load(db, req.params.campaignId))));
});

resultsRouter.patch('/:campaignId/results', async (req, res) => {
  const result = await withTransaction(async (db) => {
    const r = await load(db, req.params.campaignId);
    assertOpen(r);
    const items = req.body?.rows;
    if (!Array.isArray(items) || !items.length) throw badRequest({ rows: 'Send at least one row.' });
    const fields = {};
    items.forEach((item, i) => {
      const id = item?.applicationId;
      if (!r.rows.some((x) => x.application_id === id))
        fields[`rows[${i}].applicationId`] =
          typeof id === 'string' && id ? `${id} has no interview to decide on.` : 'Choose an application.';
      // Only the strings themselves: String(['pass']) is 'pass', and pg would send the array as SQL.
      const decision = item?.decision;
      if (typeof decision !== 'string' || !Object.hasOwn(LABEL, decision))
        fields[`rows[${i}].decision`] = 'Choose pass or fail.';
    });
    if (Object.keys(fields).length) throw badRequest(fields);
    for (const { applicationId, decision } of items) {
      await db.query(
        `INSERT INTO result_decisions (application_id, decision) VALUES ($1, $2)
         ON CONFLICT (application_id) DO UPDATE SET decision = EXCLUDED.decision`,
        [applicationId, decision],
      );
    }
    return load(db, req.params.campaignId);
  });
  res.json(body(result));
});

// Publish Results: one transaction marks the campaign published and writes one notification per application.
resultsRouter.post('/:campaignId/results/publish', async (req, res) => {
  const result = await withTransaction(async (db) => {
    const r = await load(db, req.params.campaignId);
    assertOpen(r);
    const missing = r.rows.filter((x) => !x.decision);
    if (missing.length)
      throw conflict(
        `Cannot publish: no decision for ${missing.map((x) => `${x.application_id} (${x.applicant_name})`).join(', ')}.`,
      );
    const now = new Date(config.appToday);
    await db.query("UPDATE results SET status = 'published', published_at = $2 WHERE campaign_id = $1", [
      r.campaignId,
      now,
    ]);
    for (const x of r.rows) {
      await db.query(
        'INSERT INTO notifications (id, applicant_id, application_id, message, created_at) VALUES ($1, $2, $3, $4, $5)',
        [
          `N-${x.application_id}`,
          x.applicant_id,
          x.application_id,
          `Your result for ${x.position_title} (${x.application_id}): ${LABEL[x.decision]}.`,
          now,
        ],
      );
    }
    return load(db, r.campaignId);
  });
  res.json(body(result));
});

notificationsRouter.get('/', async (req, res) => {
  const { rows } = await query(
    `SELECT id, application_id, message, created_at FROM notifications
      WHERE applicant_id = $1 ORDER BY created_at DESC, id`,
    [req.user.id],
  );
  res.json({
    notifications: rows.map((n) => ({
      id: n.id,
      applicationId: n.application_id,
      message: n.message,
      createdAt: toVN(n.created_at.getTime()),
    })),
  });
});
