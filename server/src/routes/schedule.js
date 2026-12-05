// 05-schedule.md: GET, POST generate, PATCH (Save Changes), POST confirm.
import { Router } from 'express';
import { config } from '../config.js';
import { withTransaction } from '../db.js';
import { badRequest, conflict } from '../errors.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { confirmSchedule, loadContext, READ_ONLY, saveDraft } from '../data/schedule.js';
import {
  confirmProblems,
  generateRows,
  hhmm,
  markConflicts,
  presentRow,
  slotOf,
  slotProblems,
  toVN,
} from '../schedule.js';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export const scheduleRouter = Router();
scheduleRouter.use('/:campaignId/schedule', requireAuth, requireRole('executive'));

function scheduleBody(ctx) {
  const { status, params, confirmed_at: confirmedAt } = ctx.schedule;
  return {
    schedule: {
      campaignId: ctx.campaign.id,
      status,
      // jsonb does not keep key order; answer in the contract's order.
      params: params && { date: params.date, start: params.start, end: params.end, slotMinutes: params.slotMinutes },
      rows: status === 'none' ? [] : markConflicts(ctx, ctx.rows).map((r) => presentRow(ctx, r)),
      confirmedAt: confirmedAt ? toVN(confirmedAt.getTime()) : null,
    },
  };
}

scheduleRouter.get('/:campaignId/schedule', async (req, res) => {
  res.json(await withTransaction(async (db) => scheduleBody(await loadContext(db, req.params.campaignId))));
});

scheduleRouter.post('/:campaignId/schedule/generate', async (req, res) => {
  const body = await withTransaction(async (db) => {
    const ctx = await loadContext(db, req.params.campaignId);
    if (ctx.schedule.status === 'confirmed') throw conflict(READ_ONLY);

    const { date, start, end, slotMinutes } = req.body ?? {};
    const fields = {};
    if (date !== ctx.campaign.interviewDate) fields.date = `Use the interview date ${ctx.campaign.interviewDate}.`;
    if (typeof start !== 'string' || !TIME.test(start)) fields.start = 'Enter a start time as HH:MM.';
    if (typeof end !== 'string' || !TIME.test(end)) fields.end = 'Enter an end time as HH:MM.';
    else if (!fields.start && end <= start) fields.end = 'The end must be after the start.';
    if (![15, 20, 30].includes(slotMinutes)) fields.slotMinutes = 'Choose 15, 20 or 30 minutes.';
    else if (slotMinutes !== ctx.campaign.slotMinutes)
      fields.slotMinutes = `The interview setup uses ${ctx.campaign.slotMinutes} minutes.`;
    if (Object.keys(fields).length) throw badRequest(fields);

    // BR-13: nothing Shortlisted means the interview step is skipped.
    if (![...ctx.apps.values()].some((a) => a.status === 'shortlisted'))
      throw conflict('No application is Shortlisted, so there are no interviews to schedule.');

    const params = { date, start, end, slotMinutes };
    ctx.rows = generateRows(ctx, params);
    markConflicts(ctx, ctx.rows);
    await saveDraft(db, ctx.campaign.id, params, ctx.rows);
    ctx.schedule = { ...ctx.schedule, status: 'draft', params };
    return scheduleBody(ctx);
  });
  res.status(201).json(body);
});

scheduleRouter.patch('/:campaignId/schedule', async (req, res) => {
  const body = await withTransaction(async (db) => {
    const ctx = await loadContext(db, req.params.campaignId);
    if (ctx.schedule.status === 'none') throw conflict('Generate a draft first.');
    if (ctx.schedule.status === 'confirmed') throw conflict(READ_ONLY);

    const items = req.body?.rows;
    if (!Array.isArray(items) || !items.length) throw badRequest({ rows: 'Send at least one row.' });

    // BR-10 for every sent row; an overlap alone is not an error, it becomes a Conflict below.
    const fields = {};
    const changes = items.map((item, i) => {
      const at = `rows[${i}]`;
      const row = ctx.rows.find((r) => r.applicationId === item?.applicationId);
      const first = items.findIndex((x) => x?.applicationId === item?.applicationId);
      if (row && first < i) {
        fields[`${at}.applicationId`] = `${row.applicationId} is already in rows[${first}].`;
        return null;
      }
      if (!row) {
        fields[`${at}.applicationId`] = 'Not a row of this schedule.';
        return null;
      }
      const app = ctx.apps.get(row.applicationId);
      const name = ctx.names.get(app.applicantId);
      const startMs = typeof item.start === 'string' ? Date.parse(item.start) : NaN;
      const w = ctx.windows.find((x) => x.start === startMs);
      const slot = w && slotOf(ctx, w);
      const label = w ? `${hhmm(w.start)}–${hhmm(w.end)}` : 'that time';
      const problems = slotProblems(ctx, app, slot, item.interviewerId);
      if (problems.start) fields[`${at}.start`] = `${name} did not choose ${label}.`;
      else if (!slot.fits)
        fields[`${at}.start`] = `The window ${label} is shorter than a ${ctx.campaign.slotMinutes}-minute interview.`;
      if (problems.interviewerId === 'not assigned')
        fields[`${at}.interviewerId`] =
          `This interviewer does not interview for ${ctx.campaign.positions.get(app.positionId).title}.`;
      if (problems.interviewerId === 'not available')
        fields[`${at}.interviewerId`] = `${ctx.names.get(item.interviewerId)} is not available ${label}.`;
      if (!ctx.rooms.some((r) => r.id === item.roomId))
        fields[`${at}.roomId`] = 'Choose a room of the interview setup.';
      return { row, slot, item };
    });
    if (Object.keys(fields).length) throw badRequest(fields, 'Some rows cannot be saved.');

    for (const { row, slot, item } of changes) {
      Object.assign(row, { start: slot.start, end: slot.end, interviewerId: item.interviewerId, roomId: item.roomId });
    }
    markConflicts(ctx, ctx.rows);
    await saveDraft(db, ctx.campaign.id, ctx.schedule.params, ctx.rows);
    return scheduleBody(ctx);
  });
  res.json(body);
});

// Approve & Confirm Schedule (BR-13). The schedule row is locked by loadContext, so the check and the
// update see the same state; assertNotConfirmed in other routes waits for this transaction.
scheduleRouter.post('/:campaignId/schedule/confirm', async (req, res) => {
  res.json(
    await withTransaction(async (db) => {
      const ctx = await loadContext(db, req.params.campaignId);
      if (ctx.schedule.status === 'none') throw conflict('Generate a draft first.');
      if (ctx.schedule.status === 'confirmed') throw conflict('The schedule is already confirmed.');
      markConflicts(ctx, ctx.rows);
      const problems = confirmProblems(ctx, Date.parse(config.appToday));
      if (problems.length) throw conflict(`Cannot confirm: ${problems.join('; ')}.`);
      const confirmedAt = await confirmSchedule(db, ctx.campaign.id);
      ctx.schedule = { ...ctx.schedule, status: 'confirmed', confirmed_at: confirmedAt };
      return scheduleBody(ctx);
    }),
  );
});
