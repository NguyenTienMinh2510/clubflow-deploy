// Scheduling rules of 05-schedule.md, free of HTTP and SQL. Times are epoch milliseconds inside this module.
// ctx (src/data/schedule.js → loadContext): campaign, windows, rooms, interviewers, apps, names.

const MINUTE = 60_000;
const VN_OFFSET = 7 * 60 * MINUTE;

// Every time the API sends is Vietnam time with an explicit offset, as in the contract examples.
export const toVN = (ms) => (ms == null ? null : new Date(ms + VN_OFFSET).toISOString().slice(0, 19) + '+07:00');
export const hhmm = (ms) => toVN(ms).slice(11, 16);
const overlaps = (a, b) => a.start < b.end && b.start < a.end;
const within = (slot, ranges) => ranges.some((r) => r.start <= slot.start && slot.end <= r.end);

// A slot starts at a window's start and lasts slotMinutes; it is never shortened (BR-10).
export const slotOf = (ctx, w) => {
  const end = w.start + ctx.campaign.slotMinutes * MINUTE;
  return { windowId: w.id, start: w.start, end, fits: end <= w.end };
};

const emptyRow = (applicationId) => ({
  applicationId,
  status: 'unassigned',
  start: null,
  end: null,
  interviewerId: null,
  roomId: null,
  reason: null,
});

// BR-10: the applicant chose the window, the interviewer covers the position and is available then.
export function slotProblems(ctx, app, slot, interviewerId) {
  const problems = {};
  if (!slot || !app.windowIds.has(slot.windowId)) problems.start = 'not chosen';
  const iv = ctx.interviewers.get(interviewerId);
  if (!iv || !iv.positionIds.has(app.positionId)) problems.interviewerId = 'not assigned';
  else if (slot && !within(slot, iv.availability)) problems.interviewerId = 'not available';
  return problems;
}

// Q-01 first fit: Shortlisted in submission order; earliest slot; interviewers, then rooms, in id order.
export function generateRows(ctx, params) {
  const from = Date.parse(`${params.date}T${params.start}:00+07:00`);
  const to = Date.parse(`${params.date}T${params.end}:00+07:00`);
  const windows = ctx.windows.filter((w) => w.start >= from && w.end <= to);
  const slots = windows.map((w) => slotOf(ctx, w)).filter((s) => s.fits);
  const apps = [...ctx.apps.values()]
    .filter((a) => a.status === 'shortlisted')
    .sort((a, b) => a.submittedAt - b.submittedAt || a.id.localeCompare(b.id));

  const rows = [];
  for (const app of apps) {
    const row = emptyRow(app.id);
    const busy = (slot, same) => rows.some((r) => r.start != null && overlaps(r, slot) && same(r));
    let blockedByRoom = ctx.rooms.length === 0;
    found: for (const slot of slots) {
      if (!app.windowIds.has(slot.windowId)) continue;
      if (busy(slot, (r) => ctx.apps.get(r.applicationId).applicantId === app.applicantId)) continue;
      for (const iv of ctx.interviewers.values()) {
        if (Object.keys(slotProblems(ctx, app, slot, iv.id)).length) continue;
        if (busy(slot, (r) => r.interviewerId === iv.id)) continue;
        const room = ctx.rooms.find((rm) => !busy(slot, (r) => r.roomId === rm.id));
        if (room) {
          Object.assign(row, {
            status: 'proposed',
            start: slot.start,
            end: slot.end,
            interviewerId: iv.id,
            roomId: room.id,
          });
          break found;
        }
        blockedByRoom = true;
      }
    }
    if (row.start == null) row.reason = unassignedReason(ctx, app, windows, slots, blockedByRoom);
    rows.push(row);
  }
  return rows;
}

function unassignedReason(ctx, app, windows, slots, blockedByRoom) {
  if (blockedByRoom) return 'No selected interview room is available.';
  const name = ctx.names.get(app.applicantId);
  const chosen = windows.filter((w) => app.windowIds.has(w.id));
  const span = chosen.length ? ` (${hhmm(chosen[0].start)}–${hhmm(chosen.at(-1).end)})` : '';
  if (chosen.length && !slots.some((s) => app.windowIds.has(s.windowId)))
    return `No window ${name} chose${span} is long enough for a ${ctx.campaign.slotMinutes}-minute interview.`;
  return `No ${ctx.campaign.positions.get(app.positionId).shortName} interviewer is free in the windows ${name} chose${span}.`;
}

// BR-11, run on every row after any change: overlapping time plus a shared applicant, interviewer or room.
// The reason names every interview it overlaps and what they share. Unassigned rows keep their reason.
export function markConflicts(ctx, rows) {
  const applicant = (r) => ctx.apps.get(r.applicationId).applicantId;
  const placed = rows.filter((r) => r.start != null);
  for (const row of placed) {
    const clashes = [];
    for (const other of placed) {
      if (other === row || !overlaps(row, other)) continue;
      const shared = [];
      if (applicant(other) === applicant(row)) shared.push(`same applicant ${ctx.names.get(applicant(row))}`);
      if (other.interviewerId === row.interviewerId)
        shared.push(`same interviewer ${ctx.names.get(row.interviewerId)}`);
      if (other.roomId === row.roomId) shared.push(`same room ${ctx.roomNames.get(row.roomId)}`);
      if (shared.length)
        clashes.push(
          `Overlaps I-${other.applicationId} (${other.applicationId}, ${hhmm(other.start)}–${hhmm(other.end)}): ${shared.join(' and ')}.`,
        );
    }
    row.status = clashes.length ? 'conflict' : 'proposed';
    row.reason = clashes.length ? clashes.join(' ') : null;
  }
  // Ordered by start, then application id; Unassigned rows last.
  rows.sort(
    (a, b) =>
      (a.start == null) - (b.start == null) ||
      (a.start ?? 0) - (b.start ?? 0) ||
      a.applicationId.localeCompare(b.applicationId),
  );
  return rows;
}

// 02-campaigns.md: published, opened, not past closing and not closed early.
export const acceptsApplications = (campaign, now) =>
  campaign.status === 'published' &&
  campaign.closedEarlyAt == null &&
  campaign.opensAt <= now &&
  now < campaign.closesAt;

// BR-13, one entry per problem, in the order the contract's messages list them. Rows must be marked first.
export function confirmProblems(ctx, now) {
  const label = (id) => `${id} (${ctx.names.get(ctx.apps.get(id).applicantId)})`;
  const apps = [...ctx.apps.values()].sort((a, b) => a.id.localeCompare(b.id));
  const hasRow = new Set(ctx.rows.map((r) => r.applicationId));
  return [
    ...(acceptsApplications(ctx.campaign, now) ? ['the campaign still accepts applications'] : []),
    ...apps.filter((a) => a.status === 'submitted').map((a) => `${label(a.id)} is still Pending Review`),
    ...apps
      .filter((a) => a.status === 'shortlisted' && !hasRow.has(a.id))
      .map((a) => `${label(a.id)} is Shortlisted but has no row; generate the schedule again`),
    ...ctx.rows
      .filter((r) => r.status !== 'proposed')
      .map((r) => `${label(r.applicationId)} is ${r.status === 'conflict' ? 'in Conflict' : 'Unassigned'}`),
  ];
}

// The row object of 05-schedule.md.
export function presentRow(ctx, row) {
  const app = ctx.apps.get(row.applicationId);
  return {
    interviewId: `I-${row.applicationId}`,
    applicationId: row.applicationId,
    applicantName: ctx.names.get(app.applicantId),
    positionId: app.positionId,
    positionTitle: ctx.campaign.positions.get(app.positionId).title,
    status: row.status,
    start: toVN(row.start),
    end: toVN(row.end),
    interviewerId: row.interviewerId,
    interviewerName: row.interviewerId ? ctx.names.get(row.interviewerId) : null,
    roomId: row.roomId,
    roomName: row.roomId ? ctx.roomNames.get(row.roomId) : null,
    reason: row.reason,
  };
}
