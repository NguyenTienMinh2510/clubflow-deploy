// S3 handlers for the already merged 04/06 contracts. No independent clock or schedule store.
import fs from 'node:fs';

export function createApplicationRoutes({ db, ApiError, requireRole, now, getSchedule, getResults,
  mode = 'normal', canManageCampaign = (_user, campaign) => campaign.id === db.campaigns[0]?.id }) {
  for (const callback of [requireRole, now, getSchedule, getResults, canManageCampaign]) {
    if (typeof callback !== 'function') throw new TypeError('S3 requires authoritative integration callbacks.');
  }
  db.assessments ??= [];
  const privateHeaders = { 'Cache-Control': 'private, no-store' };
  const fail = (status, code, message, fields) => { throw new ApiError(status, code, message, fields); };
  const missing = () => fail(404, 'NOT_FOUND', 'The resource was not found.');
  const denied = () => fail(403, 'FORBIDDEN', 'You may not access this resource.');
  const conflict = (message) => fail(409, 'CONFLICT', message);
  const invalid = (fields, message = 'Some fields are not valid.') => {
    if (Object.keys(fields).length) fail(400, 'VALIDATION_ERROR', message, fields);
  };
  const badBody = (message = 'Send a JSON object.') => fail(400, 'VALIDATION_ERROR', message, {});
  const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
  const text = (value) => typeof value === 'string' && value.trim().length > 0;
  const copy = (value) => structuredClone(value);
  const cmp = (a, b) => a < b ? -1 : a > b ? 1 : 0;
  const normalized = (value) => String(value).normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[đĐ]/gu, 'd').toLowerCase().trim().replace(/\s+/gu, ' ');
  const instant = (value) => {
    if (typeof value !== 'string'
      || !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/u.test(value)) return NaN;
    const day = value.slice(0, 10);
    return Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day ? Date.parse(value) : NaN;
  };
  const authoritativeTime = () => {
    const value = now();
    if (!Number.isFinite(instant(value))) throw new Error('Invalid authoritative clock.');
    return value;
  };
  const scheduleOf = (id) => {
    const value = getSchedule(id);
    if (!object(value) || !['none', 'draft', 'confirmed'].includes(value.status) || !Array.isArray(value.rows)) {
      throw new Error('Canonical schedule unavailable.');
    }
    return value;
  };
  const resultsOf = (id) => {
    const value = getResults(id);
    if (!object(value) || !['unpublished', 'published'].includes(value.status) || !object(value.decisions)) {
      throw new Error('Canonical results unavailable.');
    }
    return value;
  };
  const campaignOf = (id) => db.campaigns.find((c) => c.id === id) || missing();
  const appOf = (id) => db.applications.find((a) => a.id === id) || missing();
  const positionOf = (c, id) => c.positions.find((p) => p.id === id) || missing();
  const profileOf = (id) => {
    const user = db.users.find((u) => u.id === id);
    if (!user) throw new Error('Application profile unavailable.');
    return user;
  };
  const manage = (user, campaign) => { if (!canManageCampaign(user, campaign)) denied(); };
  const owner = (user, app) => {
    if (user.role === 'executive') manage(user, campaignOf(app.campaignId));
    else if (app.applicantId !== user.id) denied();
  };
  function queries(query, allowed = [], repeatedDate = false) {
    for (const key of query.keys()) {
      if (!allowed.includes(key) || (query.getAll(key).length !== 1 && !(repeatedDate && key === 'date'))) {
        badBody('Query parameters are not supported.');
      }
    }
  }
  async function jsonBody(req) {
    if ((req.headers['content-type'] || '').split(';')[0].trim().toLowerCase() !== 'application/json') badBody();
    const chunks = [];
    for await (const chunk of req) chunks.push(Buffer.from(chunk));
    let body;
    try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { badBody('The body is not valid JSON.'); }
    if (!object(body)) badBody();
    return body;
  }
  const reply = (body, status = 200, headers = {}) => ({ status, body, headers: { ...privateHeaders, ...headers } });
  const locked = (app) => scheduleOf(app.campaignId).status === 'confirmed';
  const editGuard = (app) => { if (locked(app)) conflict('The schedule is confirmed and read-only.'); };

  // A readable protected seed stand-in, padded to the metadata's actual byte count.
  // Uploaded bytes are kept only in this process and never exposed through a public URL.
  const cvBytes = new Map();
  const template = fs.readFileSync(new URL('./data/cv.pdf', import.meta.url));
  const xrefOffset = template.indexOf('xref\n');
  for (const app of db.applications) {
    if (app.cv && Number.isSafeInteger(app.cv.sizeBytes) && app.cv.sizeBytes >= template.length
      && app.cv.sizeBytes <= 5242880) {
      const padding = Buffer.alloc(app.cv.sizeBytes - template.length, 32);
      if (padding.length) padding[padding.length - 1] = 10;
      const tail = template.subarray(xrefOffset).toString('ascii').replace(/startxref\n\d+\n/u,
        `startxref\n${String(xrefOffset + padding.length).padStart(10, '0')}\n`);
      cvBytes.set(app.id, Buffer.concat([template.subarray(0, xrefOffset), padding, Buffer.from(tail, 'ascii')]));
    }
  }
  const assessmentOf = (id) => db.assessments.find((a) => a.interviewId === id);
  function assignment(app, user, executiveAllowed = false) {
    const campaign = campaignOf(app.campaignId);
    const schedule = scheduleOf(campaign.id);
    const row = schedule.rows.find((r) => r.applicationId === app.id && r.interviewId === `I-${app.id}`);
    if (schedule.status !== 'confirmed' || !Number.isFinite(instant(schedule.confirmedAt)) || !row) denied();
    if (executiveAllowed && user.role === 'executive') manage(user, campaign);
    else if (row.interviewerId !== user.id || !db.interviewers.some((i) => i.userId === user.id
      && i.campaignId === campaign.id && i.positionIds.includes(app.positionId))) denied();
    if (!Number.isFinite(instant(row.start)) || !Number.isFinite(instant(row.end)) || !row.roomId || !row.roomName) {
      throw new Error('Invalid canonical interview.');
    }
    return row;
  }
  function interviewResource(id) {
    // Even before a draft exists, I-<applicationId> identifies an existing but inaccessible interview.
    if (!id.startsWith('I-')) missing();
    return appOf(id.slice(2));
  }
  function summary(app) {
    const campaign = campaignOf(app.campaignId);
    const position = positionOf(campaign, app.positionId);
    const schedule = scheduleOf(campaign.id);
    const state = resultsOf(campaign.id);
    const row = schedule.status === 'confirmed' && app.status !== 'rejected'
      ? schedule.rows.find((r) => r.applicationId === app.id) : null;
    return { id: app.id, campaignId: app.campaignId, applicantId: app.applicantId, positionId: app.positionId,
      submittedAt: app.submittedAt, status: app.status, campaign: { id: campaign.id, name: campaign.name },
      position: { id: position.id, title: position.title },
      interview: row ? { start: row.start, end: row.end, room: { id: row.roomId, name: row.roomName } } : null,
      result: state.status === 'published' && app.status !== 'rejected' ? state.decisions[app.id] ?? null : null };
  }
  const applicantProfile = (app) => {
    const { name, studentId, faculty } = profileOf(app.applicantId);
    return { name, studentId, faculty };
  };
  const listRow = (app) => ({ ...summary(app), applicant: applicantProfile(app), email: app.email, phone: app.phone });
  function detail(app, user) {
    return { ...summary(app), email: app.email, phone: app.phone, statement: app.statement,
      windowIds: [...app.windowIds], cv: app.cv ? { fileName: app.cv.fileName, sizeBytes: app.cv.sizeBytes } : null,
      applicant: applicantProfile(app), rejectionReason: app.status === 'rejected' ? app.rejectionReason ?? null : null,
      ...(user.role === 'executive' ? { note: app.note ?? '', reviewLocked: locked(app) } : {}) };
  }
  const interviewRead = (app, row) => {
    const user = profileOf(app.applicantId);
    const position = positionOf(campaignOf(app.campaignId), app.positionId);
    return { id: row.interviewId, applicationId: app.id, campaignId: app.campaignId, positionId: app.positionId,
      interviewerId: row.interviewerId, start: row.start, end: row.end, room: { id: row.roomId, name: row.roomName },
      applicant: { id: user.id, name: user.name, studentId: user.studentId },
      position: { id: position.id, title: position.title }, assessmentSubmitted: Boolean(assessmentOf(row.interviewId)) };
  };
  function relation(user, query, extra = []) {
    queries(query, ['campaignId', 'q', 'positionId', 'status', ...extra]);
    const fields = Object.create(null);
    const campaignId = query.get('campaignId');
    if (!text(campaignId)) fields.campaignId = 'Choose a campaign.';
    const q = (query.get('q') ?? '').trim().replace(/\s+/gu, ' ');
    if ([...q].length > 100) fields.q = 'Search must be at most 100 characters.';
    if (query.has('positionId') && !text(query.get('positionId'))) fields.positionId = 'Choose a position.';
    if (query.has('status') && !['submitted', 'shortlisted', 'rejected'].includes(query.get('status'))) fields.status = 'Choose a screening status.';
    invalid(fields);
    // Validate supported sort/pagination values before resolving or authorizing a resource.
    if (extra.includes('sortBy')) sorted([], query);
    if (extra.includes('page')) { pageNumber(query, 'page', 1); pageNumber(query, 'pageSize', 10, 100); }
    const campaign = campaignOf(campaignId);
    manage(user, campaign);
    if (query.has('positionId')) positionOf(campaign, query.get('positionId'));
    const search = normalized(q);
    const rows = mode === 'empty' ? [] : db.applications.filter((a) => a.campaignId === campaign.id
      && (!query.has('positionId') || a.positionId === query.get('positionId'))
      && (!query.has('status') || a.status === query.get('status'))
      && (!search || [a.id, profileOf(a.applicantId).name, profileOf(a.applicantId).studentId, a.email]
        .some((value) => normalized(value).includes(search))));
    return rows;
  }
  function sorted(rows, query) {
    const sortBy = query.get('sortBy') ?? 'submittedAt';
    const order = query.get('sortOrder') ?? 'asc';
    const fields = Object.create(null);
    if (!['submittedAt', 'applicantName', 'positionTitle', 'status'].includes(sortBy)) fields.sortBy = 'Choose a supported sort field.';
    if (!['asc', 'desc'].includes(order)) fields.sortOrder = 'Choose asc or desc.';
    invalid(fields);
    const key = (a) => sortBy === 'submittedAt' ? Date.parse(a.submittedAt) : sortBy === 'applicantName'
      ? normalized(profileOf(a.applicantId).name) : sortBy === 'positionTitle'
        ? normalized(positionOf(campaignOf(a.campaignId), a.positionId).title) : a.status;
    return [...rows].sort((a, b) => cmp(key(a), key(b)) * (order === 'desc' ? -1 : 1) || cmp(a.id, b.id));
  }
  function pageNumber(query, key, fallback, max = Number.MAX_SAFE_INTEGER) {
    const value = query.get(key) ?? String(fallback);
    if (!/^[1-9]\d*$/u.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) > max) {
      invalid({ [key]: `Choose a positive integer no greater than ${max}.` });
    }
    return Number(value);
  }
  async function submit(req, query) {
    const user = requireRole(req, 'applicant');
    queries(query);
    let form;
    try {
      const contentType = req.headers['content-type'] || '';
      if (!/^multipart\/form-data\s*;/iu.test(contentType)) badBody('Send a valid multipart form.');
      const chunks = [];
      for await (const chunk of req) chunks.push(Buffer.from(chunk));
      form = await new Response(Buffer.concat(chunks), { headers: { 'Content-Type': contentType } }).formData();
    } catch (error) {
      if (error instanceof ApiError) throw error;
      badBody('Send a valid multipart form.');
    }
    const fields = Object.create(null);
    const values = Object.create(null);
    for (const key of ['campaignId', 'positionId', 'email', 'phone', 'statement', 'windowIds', 'cv']) {
      const all = form.getAll(key);
      if (all.length !== 1) fields[key] = 'Include this field exactly once.';
      values[key] = all[0];
    }
    for (const key of ['campaignId', 'positionId']) {
      if (!text(values[key])) fields[key] = `Choose a ${key === 'campaignId' ? 'campaign' : 'position'}.`;
    }
    invalid(Object.fromEntries(Object.entries(fields).filter(([key]) => ['campaignId', 'positionId'].includes(key))));
    const campaign = campaignOf(values.campaignId);
    positionOf(campaign, values.positionId);
    if (!text(values.email) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(values.email.trim())) fields.email = 'Enter a valid e-mail.';
    if (!text(values.phone)) fields.phone = 'Enter your phone number.';
    if (!text(values.statement)) fields.statement = 'Enter a motivation statement.';
    else if (values.statement.trim().split(/\s+/u).length > 300) fields.statement = 'The statement must be at most 300 words.';
    let windows;
    try { windows = typeof values.windowIds === 'string' ? JSON.parse(values.windowIds) : null; } catch { windows = null; }
    if (!Array.isArray(windows) || windows.length < 3 || windows.some((w) => !text(w)) || new Set(windows).size !== windows.length) {
      fields.windowIds = 'Choose at least three distinct interview windows.';
    } else if (windows.some((id) => !campaign.interviewWindows.some((w) => w.id === id))) {
      fields.windowIds = 'Choose only interview windows offered by this campaign.';
    }
    const cv = values.cv;
    let bytes;
    if (!cv || typeof cv === 'string' || typeof cv.arrayBuffer !== 'function') fields.cv = 'Upload a PDF file.';
    else {
      bytes = Buffer.from(await cv.arrayBuffer());
      if (!cv.size || cv.type.toLowerCase() !== 'application/pdf' || !/\.pdf$/iu.test(cv.name)
        || bytes.subarray(0, 5).toString('ascii') !== '%PDF-') fields.cv = 'Upload a PDF file.';
      else if (cv.size > 5242880) fields.cv = 'The CV must be at most 5 MB.';
    }
    invalid(fields);
    // All asynchronous work has finished. Re-read duplicate/intake state and create without another await.
    const existing = db.applications.find((a) => a.applicantId === user.id && a.campaignId === campaign.id && a.positionId === values.positionId);
    if (existing) {
      conflict(`You already applied for this position (${existing.id}).`);
    }
    const submittedAt = authoritativeTime();
    if (!Number.isFinite(instant(campaign.opensAt)) || !Number.isFinite(instant(campaign.closesAt))) {
      throw new Error('Invalid canonical intake timestamps.');
    }
    if (campaign.status !== 'published' || campaign.closedEarlyAt || instant(submittedAt) < instant(campaign.opensAt)
      || instant(submittedAt) >= instant(campaign.closesAt) || scheduleOf(campaign.id).status === 'confirmed') {
      conflict('This campaign is not accepting applications.');
    }
    const next = Math.max(0, ...db.applications.map((a) => /^A\d+$/u.test(a.id) ? Number(a.id.slice(1)) : 0)) + 1;
    const app = { id: `A${String(next).padStart(2, '0')}`, campaignId: campaign.id, positionId: values.positionId,
      applicantId: user.id, submittedAt, status: 'submitted', email: values.email.trim(), phone: values.phone.trim(),
      statement: values.statement.trim(), windowIds: [...windows], cv: { fileName: cv.name, sizeBytes: bytes.length } };
    db.applications.push(app);
    cvBytes.set(app.id, bytes);
    return reply({ application: copy(app) }, 201);
  }
  const routes = [
    ['POST', '/api/applications', ({ req, query }) => submit(req, query)],
    ['GET', '/api/applications', ({ req, query }) => {
      const user = requireRole(req, 'applicant', 'executive');
      if (user.role === 'applicant') {
        queries(query);
        return reply({ applications: (mode === 'empty' ? [] : db.applications.filter((a) => a.applicantId === user.id))
          .sort((a, b) => Date.parse(a.submittedAt) - Date.parse(b.submittedAt) || cmp(a.id, b.id)).map(summary) });
      }
      const rows = sorted(relation(user, query, ['sortBy', 'sortOrder', 'page', 'pageSize']), query);
      const page = pageNumber(query, 'page', 1);
      const pageSize = pageNumber(query, 'pageSize', 10, 100);
      // An out-of-range huge page remains empty without unsafe integer offset arithmetic.
      const totalPages = Math.ceil(rows.length / pageSize);
      return reply({ applications: page > totalPages ? [] : rows.slice((page - 1) * pageSize, page * pageSize).map(listRow),
        pagination: { page, pageSize, totalItems: rows.length, totalPages } });
    }],
    // Literal paths precede :id in the shared first-match router.
    ['GET', '/api/applications/statistics', ({ req, query }) => {
      const user = requireRole(req, 'executive');
      const rows = relation(user, query);
      const byStatus = { submitted: 0, shortlisted: 0, rejected: 0 };
      for (const app of rows) byStatus[app.status]++;
      return reply({ totalApplications: rows.length, totalApplicants: new Set(rows.map((a) => a.applicantId)).size, byStatus });
    }],
    ['GET', '/api/applications/export.csv', ({ req, query }) => {
      const user = requireRole(req, 'executive');
      const rows = sorted(relation(user, query, ['sortBy', 'sortOrder']), query);
      const columns = ['id', 'applicantName', 'studentId', 'email', 'campaignId', 'campaignName', 'positionId', 'positionTitle', 'submittedAt', 'status'];
      const cell = (value) => {
        let s = String(value);
        if (/^[\t\r\n]/u.test(s) || /^[\s]*[=+\-@]/u.test(s)) s = "'" + s;
        return '"' + s.replace(/"/gu, '""') + '"';
      };
      const records = rows.map((a) => [a.id, profileOf(a.applicantId).name, profileOf(a.applicantId).studentId, a.email,
        a.campaignId, campaignOf(a.campaignId).name, a.positionId, positionOf(campaignOf(a.campaignId), a.positionId).title, a.submittedAt, a.status]);
      return reply('\uFEFF' + [columns, ...records].map((record) => record.map(cell).join(',')).join('\r\n') + '\r\n', 200,
        { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="clubflow-applications.csv"' });
    }],
    ['GET', '/api/applications/:id', ({ req, params, query }) => {
      const user = requireRole(req, 'applicant', 'executive');
      queries(query);
      const app = appOf(params.id);
      owner(user, app);
      return reply({ application: detail(app, user) });
    }],
    ['GET', '/api/applications/:id/cv', ({ req, params, query }) => {
      const user = requireRole(req, 'applicant', 'executive', 'interviewer');
      queries(query);
      const app = appOf(params.id);
      if (user.role === 'interviewer') assignment(app, user);
      else owner(user, app);
      if (!app.cv || !cvBytes.has(app.id)) missing();
      return reply(cvBytes.get(app.id), 200, { 'Content-Type': 'application/pdf', 'Content-Disposition': 'inline; filename="cv.pdf"' });
    }],
    ['PATCH', '/api/applications/:id/note', async ({ req, params, query }) => {
      const user = requireRole(req, 'executive');
      queries(query);
      const app = appOf(params.id);
      owner(user, app);
      editGuard(app);
      const body = await jsonBody(req);
      if (typeof body.note !== 'string' || [...body.note].length > 2000) invalid({ note: 'Enter a note of at most 2000 characters.' });
      editGuard(app);
      app.note = body.note;
      return reply({ application: { id: app.id, note: app.note } });
    }],
    ['PATCH', '/api/applications/:id/screening', async ({ req, params, query }) => {
      const user = requireRole(req, 'executive');
      queries(query);
      const app = appOf(params.id);
      owner(user, app);
      editGuard(app);
      const body = await jsonBody(req);
      const fields = Object.create(null);
      if (!['shortlisted', 'rejected'].includes(body.status)) fields.status = 'Choose shortlisted or rejected.';
      let reason = null;
      if (body.rejectionReason !== undefined && body.rejectionReason !== null) {
        if (typeof body.rejectionReason !== 'string' || [...body.rejectionReason.trim()].length > 500) fields.rejectionReason = 'Enter a reason of at most 500 characters.';
        else reason = body.rejectionReason.trim() || null;
      }
      if (body.status === 'shortlisted' && reason !== null) fields.rejectionReason = 'A shortlisted application cannot have a rejection reason.';
      invalid(fields);
      editGuard(app);
      if (app.status !== 'submitted') {
        if (app.status !== body.status || (Object.hasOwn(body, 'rejectionReason') && reason !== (app.rejectionReason ?? null))) {
          conflict('This application has already been screened.');
        }
      } else { app.status = body.status; app.rejectionReason = reason; }
      return reply({ application: { id: app.id, status: app.status, rejectionReason: app.rejectionReason ?? null } });
    }],
    ['GET', '/api/interviews', ({ req, query }) => {
      const user = requireRole(req, 'interviewer');
      queries(query, ['date'], true);
      const date = query.get('date');
      if (query.has('date') && (query.getAll('date').length !== 1 || !/^\d{4}-\d{2}-\d{2}$/u.test(date)
        || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date)) invalid({ date: 'Enter a valid date as YYYY-MM-DD.' });
      const interviews = [];
      const campaign = db.campaigns[0];
      if (!campaign) throw new Error('Active campaign unavailable.');
      const schedule = scheduleOf(campaign.id);
      if (mode !== 'empty' && schedule.status === 'confirmed' && Number.isFinite(instant(schedule.confirmedAt))) {
        for (const row of schedule.rows.filter((r) => r.interviewerId === user.id)) {
          const app = appOf(row.applicationId);
          if (app.campaignId !== campaign.id) throw new Error('Canonical campaign mismatch.');
          assignment(app, user);
          const day = new Date(instant(row.start) + 7 * 3600000).toISOString().slice(0, 10);
          if (date === null || date === day) interviews.push(interviewRead(app, row));
        }
      }
      interviews.sort((a, b) => instant(a.start) - instant(b.start) || cmp(a.id, b.id));
      return reply({ interviews });
    }],
    ['GET', '/api/interviews/:id', ({ req, params, query }) => {
      const user = requireRole(req, 'interviewer');
      queries(query);
      const app = interviewResource(params.id);
      return reply({ interview: interviewRead(app, assignment(app, user)) });
    }],
    ['GET', '/api/interviews/:id/assessment', ({ req, params, query }) => {
      const user = requireRole(req, 'interviewer', 'executive');
      queries(query);
      const app = interviewResource(params.id);
      assignment(app, user, true);
      return reply({ assessment: copy(assessmentOf(params.id) ?? null) });
    }],
    ['POST', '/api/interviews/:id/assessment', async ({ req, params, query }) => {
      const user = requireRole(req, 'interviewer');
      queries(query);
      const app = interviewResource(params.id);
      assignment(app, user);
      const body = await jsonBody(req);
      const fields = Object.create(null);
      for (const key of Object.keys(body)) if (!['comment', 'scores', 'recommendation'].includes(key)) fields[key] = 'This field is not accepted.';
      if (!text(body.comment)) fields.comment = 'Enter an assessment comment.';
      const scores = { fit: null, communication: null, motivation: null };
      if (Object.hasOwn(body, 'scores')) {
        if (!object(body.scores)) fields.scores = 'Send a scores object.';
        else for (const [key, value] of Object.entries(body.scores)) {
          if (!Object.hasOwn(scores, key) || !Number.isInteger(value) || value < 1 || value > 5) fields[`scores.${key}`] = 'Choose an integer from 1 to 5 for a supported metric.';
          else scores[key] = value;
        }
      }
      if (Object.hasOwn(body, 'recommendation') && !['pass', 'fail'].includes(body.recommendation)) fields.recommendation = 'Choose pass or fail.';
      invalid(fields);
      // Revalidate after body I/O. Uniqueness/time check and insertion are one synchronous section.
      const row = assignment(app, user);
      if (assessmentOf(params.id)) conflict('This interview already has an assessment.');
      const submittedAt = authoritativeTime();
      if (instant(submittedAt) < instant(row.end)) conflict('The interview has not ended yet.');
      const assessment = { id: `AS-${params.id}`, interviewId: params.id, applicationId: app.id, interviewerId: user.id,
        comment: body.comment.trim(), scores, recommendation: body.recommendation ?? null, submittedAt };
      db.assessments.push(assessment);
      return reply({ assessment: copy(assessment) }, 201);
    }],
  ];
  // Existing shared server error serialization keeps the same ApiError class. Carry no-store on failures too.
  return routes.map(([method, pattern, handler]) => [method, pattern, async (ctx) => {
    try { return await handler(ctx); } catch (error) {
      if (!(error instanceof ApiError)) {
        console.error(error);
        return reply({ error: { code: 'SERVER_ERROR', message: 'The mock crashed; see its console.' } }, 500);
      }
      return reply({ error: { code: error.code, message: error.message, ...(error.fields ? { fields: error.fields } : {}) } }, error.status);
    }
  }]);
}
