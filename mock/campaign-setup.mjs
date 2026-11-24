// Campaign-owned mock handlers, contracts 02/03. Node built-ins only.
// Coordinator integration: provide the shared now()/scheduleOf() callbacks when M4 lands.
export function createCampaignRoutes({ db, ApiError, readJson, requireRole,
  now = () => db.clock.now, getSchedule = (id) => db.schedules?.[id] || { status: 'none' } }) {
  const copy = (value) => structuredClone(value);
  const drafts = new Map();
  const allocated = new Set(db.campaigns.flatMap((c) => c.positions.map((p) => p.id)));
  let nextId = 1;
  for (const campaign of db.campaigns) {
    if (!Object.hasOwn(campaign, 'roomIds')) campaign.roomIds = db.rooms.map((r) => r.id);
  }
  const fail = (status, code, message, fields) => { throw new ApiError(status, code, message, fields); };
  const conflict = (message) => fail(409, 'CONFLICT', message);
  const invalid = (fields) => {
    if (Object.keys(fields).length) fail(400, 'VALIDATION_ERROR', 'Some fields are not valid.', fields);
  };
  const object = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const date = (x) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x)
    && Number.isFinite(Date.parse(x)) && new Date(x).toISOString().slice(0, 10) === x;
  const instant = (x) => {
    if (typeof x !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/.test(x)) return NaN;
    return date(x.slice(0, 10)) ? Date.parse(x) : NaN;
  };
  const localDate = (x) => new Date(instant(x) + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const campaignOf = (id) => {
    const c = db.campaigns.find((x) => x.id === id);
    if (!c) fail(404, 'NOT_FOUND', `No campaign ${id}.`);
    return c;
  };
  const applications = (c) => db.applications.filter((a) => a.campaignId === c.id);
  const confirmed = (c) => getSchedule(c.id).status === 'confirmed';
  const locks = (c) => ({ configuration: confirmed(c), interviewDate: applications(c).length > 0,
    interviewWindows: applications(c).length > 0 });
  const accepting = (c) => c.status === 'published' && instant(now()) >= instant(c.opensAt)
    && instant(now()) < instant(c.closesAt) && !c.closedEarlyAt && !confirmed(c);
  const setup = (c) => ({ campaignId: c.id, interviewDate: c.interviewDate,
    interviewWindows: copy(c.interviewWindows), slotMinutes: c.slotMinutes, roomIds: copy(c.roomIds),
    assignments: db.interviewers.filter((i) => i.campaignId === c.id).map((i) => ({
      interviewerId: i.userId, positionIds: copy(i.positionIds), availability: copy(i.availability) })), locks: locks(c) });
  const contentKeys = ['club', 'name', 'description', 'instructions', 'opensAt', 'closesAt', 'positions'];
  const content = (c) => Object.fromEntries(contentKeys.map((key) => [key, copy(c[key])]));
  const publicView = (c, values = c) => ({ id: c.id, ...content(values), status: 'published',
    interviewDate: c.interviewDate, interviewWindows: copy(c.interviewWindows), slotMinutes: c.slotMinutes,
    acceptingApplications: accepting(c), closedEarlyAt: c.closedEarlyAt ?? null });
  const editable = (c) => ({ ...publicView(c, drafts.get(c.id) || c),
    status: drafts.has(c.id) ? 'draft' : c.status, locks: locks(c) });
  const catalogue = (c) => c.status === 'published' ? c.positions : (drafts.get(c.id) || c).positions;
  async function bodyOf(req, keys) {
    if (!(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) {
      fail(400, 'VALIDATION_ERROR', 'Send a JSON object.', {});
    }
    const body = await readJson(req);
    if (!object(body)) fail(400, 'VALIDATION_ERROR', 'Send a JSON object.', {});
    const fields = {};
    for (const key of Object.keys(body)) if (!keys.includes(key)) fields[key] = 'This field is not accepted.';
    for (const key of keys) if (!Object.hasOwn(body, key)) fields[key] = 'Include this field.';
    return { body, fields };
  }
  function windows(value, day, fields) {
    if (!Array.isArray(value)) { fields.interviewWindows = 'Send a list of offered windows.'; return; }
    const ids = new Set();
    const valid = [];
    value.forEach((w, i) => {
      const prefix = `interviewWindows[${i}]`;
      if (!object(w)) { fields[prefix] = 'Enter an offered window.'; return; }
      if (typeof w.id !== 'string' || !w.id.trim() || ids.has(w.id)) fields[`${prefix}.id`] = 'Window ids must be unique nonblank strings.';
      ids.add(w.id);
      if (!Number.isFinite(instant(w.start))) fields[`${prefix}.start`] = 'Enter a valid timestamp with timezone.';
      if (!Number.isFinite(instant(w.end))) fields[`${prefix}.end`] = 'Enter a valid timestamp with timezone.';
      if (Number.isFinite(instant(w.start)) && Number.isFinite(instant(w.end))) {
        if (instant(w.end) <= instant(w.start)) fields[`${prefix}.end`] = 'End must be after start.';
        if (date(day) && (localDate(w.start) !== day || localDate(w.end) !== day)) fields[`${prefix}.start`] = 'Offered windows must be on the interview date.';
        if (valid.some((old) => instant(w.start) < instant(old.end) && instant(w.end) > instant(old.start))) fields[`${prefix}.start`] = 'Offered windows must not overlap.';
        valid.push(w);
      }
    });
  }
  const normalizedWindows = (ws) => ws.map((w) => [w.id, instant(w.start), instant(w.end)]).sort((a,b) => a[0].localeCompare(b[0]));
  const unchangedWindows = (a,b) => same(normalizedWindows(a), normalizedWindows(b));
  function snapshotGuard(c, body) {
    if (c.interviewDate !== body.interviewDate || !unchangedWindows(c.interviewWindows, body.interviewWindows)) {
      conflict(applications(c).length ? 'The interview date and offered windows are locked after the first application.'
        : 'The interview setup changed. Reload it before saving or publishing the campaign.');
    }
  }
  function referenceGuard(c, positions, replacing) {
    const ids = new Set(positions.map((p) => p.id).filter(Boolean));
    for (const a of applications(c)) if (!ids.has(a.positionId)) conflict(`Position ${a.positionId} has applications and cannot be removed.`);
    if (replacing && setup(c).assignments.some((a) => a.positionIds.some((id) => !ids.has(id)))) {
      conflict('A position is assigned to an interviewer. Remove its assignment in Interview Setup before deleting it.');
    }
  }
  function validateContent(c, body, fields, publish) {
    for (const key of ['club','name','description','instructions']) {
      if (!Object.hasOwn(body,key)) continue;
      if (typeof body[key] !== 'string' || (publish && !body[key].trim())) {
        fields[key] = key === 'name' ? 'Enter the campaign name.' : `Enter the campaign ${key}.`;
      }
    }
    for (const key of ['opensAt','closesAt']) if (Object.hasOwn(body,key)
      && !(body[key] === null && !publish) && !Number.isFinite(instant(body[key]))) fields[key] = 'Enter a valid timestamp with timezone.';
    if (Number.isFinite(instant(body.opensAt)) && Number.isFinite(instant(body.closesAt)) && instant(body.closesAt) <= instant(body.opensAt)) fields.closesAt = 'Closing must be after opening.';
    if (Object.hasOwn(body,'interviewDate') && !(body.interviewDate === null && !publish) && !date(body.interviewDate)) fields.interviewDate = 'Enter a valid interview date.';
    if (date(body.interviewDate) && Number.isFinite(instant(body.closesAt)) && body.interviewDate <= localDate(body.closesAt)) fields.interviewDate = 'Interview date must be after the acceptance period.';
    if (Object.hasOwn(body,'interviewWindows')) windows(body.interviewWindows,body.interviewDate,fields);
    if (publish && Array.isArray(body.interviewWindows) && !body.interviewWindows.length) fields.interviewWindows = 'Add at least one offered window.';
    if (!Object.hasOwn(body,'positions')) return;
    if (!Array.isArray(body.positions)) { fields.positions = 'Send a list of positions.'; return; }
    if (publish && !body.positions.length) fields.positions = 'Add at least one position.';
    const known = new Set([...c.positions,...(drafts.get(c.id)?.positions || [])].map((p) => p.id));
    const ids = new Set();
    body.positions.forEach((p,i) => {
      const prefix = `positions[${i}]`;
      if (!object(p)) { fields[prefix] = 'Enter a position.'; return; }
      for (const key of ['title','department','description','requirements']) {
        if ((publish && (typeof p[key] !== 'string' || !p[key].trim())) || (Object.hasOwn(p,key) && typeof p[key] !== 'string')) fields[`${prefix}.${key}`] = `Enter the position ${key}.`;
      }
      if (Object.hasOwn(p,'shortName') && typeof p.shortName !== 'string') fields[`${prefix}.shortName`] = 'Enter the position short name.';
      if (p.id !== undefined) {
        if (!known.has(p.id)) fields[`${prefix}.id`] = 'Choose an existing campaign position or omit the id for a new position.';
        else if (ids.has(p.id)) fields[`${prefix}.id`] = 'Position ids must be unique.';
        ids.add(p.id);
      }
      if ((publish || Object.hasOwn(p,'quota')) && !(p.quota === null && !publish) && !(Number.isInteger(p.quota) && p.quota > 0)) fields[`${prefix}.quota`] = 'Enter a positive whole-number quota.';
    });
  }
  function normalizeContent(body, persist) {
    const result = Object.fromEntries(contentKeys.map((key) => [key,copy(body[key])]));
    for (const key of ['club','name','description','instructions']) result[key] = result[key].trim();
    result.positions = result.positions.map((p) => {
      const value = {};
      if (p.id) value.id = p.id;
      else if (persist) {
        while (allocated.has(`p-new-${nextId}`)) nextId++;
        value.id = `p-new-${nextId++}`; allocated.add(value.id);
      }
      for (const key of ['title','department','description','requirements']) value[key] = (p[key] || '').trim();
      value.shortName = p.shortName === undefined ? value.title : p.shortName.trim();
      value.quota = p.quota ?? null;
      return value;
    });
    return result;
  }
  const protectedCampaign = (req, params) => { requireRole(req,'executive'); return campaignOf(params.campaignId); };
  const campaignWrite = (operation) => async ({req,params}) => {
    const c = protectedCampaign(req,params);
    if (confirmed(c)) conflict('The campaign configuration is locked after schedule confirmation.');
    if (c.status === 'published' && (c.closedEarlyAt || instant(now()) >= instant(c.closesAt))) conflict('Campaign configuration cannot change after acceptance has ended.');
    const {body,fields} = await bodyOf(req,[...contentKeys,'interviewDate','interviewWindows']);
    validateContent(c,body,fields,operation === 'publish'); invalid(fields);
    snapshotGuard(c,body); referenceGuard(c,body.positions,operation === 'publish' || (operation === 'draft' && c.status !== 'published'));
    const values = normalizeContent(body,operation !== 'preview');
    if (operation === 'preview') return {status:200,body:{campaign:{...publicView(c,values),status:'draft',acceptingApplications:false}}};
    drafts.set(c.id,copy(values));
    if (operation === 'publish') { Object.assign(c,copy(values),{status:'published'}); drafts.delete(c.id); }
    return {status:200,body:{campaign:editable(c)}};
  };
  const routes = [
    ['GET','/api/campaigns',() => ({status:200,body:{campaigns:db.campaigns.filter((c) => c.status === 'published').map((c) => publicView(c))}})],
    ['GET','/api/campaigns/:campaignId',({params}) => {
      const c = db.campaigns.find((x) => x.id === params.campaignId && x.status === 'published');
      if (!c) fail(404,'NOT_FOUND',`No published campaign ${params.campaignId}.`);
      return {status:200,body:{campaign:publicView(c)}};
    }],
    ['GET','/api/executive/campaigns/:campaignId',({req,params}) => ({status:200,body:{campaign:editable(protectedCampaign(req,params))}})],
    ...['draft','preview','publish'].map((operation) => [operation === 'draft' ? 'PUT' : 'POST',`/api/executive/campaigns/:campaignId/${operation}`,campaignWrite(operation)]),
    ['POST','/api/executive/campaigns/:campaignId/close-applications',async ({req,params}) => {
      const c = protectedCampaign(req,params);
      if (confirmed(c)) conflict('The campaign configuration is locked after schedule confirmation.');
      const body = await readJson(req);
      if (!object(body)) fail(400,'VALIDATION_ERROR','Send a JSON object.',{});
      invalid(Object.fromEntries(Object.keys(body).map((key) => [key,'This field is not accepted.'])));
      if (c.status !== 'published' || instant(now()) < instant(c.opensAt)) conflict('Applications cannot be closed before they open.');
      if (accepting(c)) c.closedEarlyAt = now();
      return {status:200,body:{campaign:publicView(c)}};
    }],
  ];
  return {routes, setup, campaignOf, catalogue, protectedCampaign, copy, object, date, instant, localDate,
    invalid, conflict, bodyOf, windows, snapshotGuard, confirmed, getSchedule, same, fail};
}
