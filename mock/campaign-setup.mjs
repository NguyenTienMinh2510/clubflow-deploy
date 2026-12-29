// Campaign-owned mock handlers, contracts 02/03. Node built-ins only.
import { randomUUID } from 'node:crypto';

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
    if ((req.headers['content-type'] || '').split(';')[0].trim().toLowerCase() !== 'application/json') {
      fail(400, 'VALIDATION_ERROR', 'Send a JSON object.', {});
    }
    const body = await readJson(req);
    if (!object(body)) fail(400, 'VALIDATION_ERROR', 'Send a JSON object.', {});
    const fields = Object.create(null);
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
  const vietnamTimestamp = (value) => new Date(instant(value) + 7 * 60 * 60 * 1000).toISOString().replace(/Z$/, '').replace(/\.000$/, '') + '+07:00';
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
  function assertCampaignWritable(c) {
    if (confirmed(c)) conflict('The campaign configuration is locked after schedule confirmation.');
    if (c.status === 'published' && (c.closedEarlyAt || instant(now()) >= instant(c.closesAt))) conflict('Campaign configuration cannot change after acceptance has ended.');
  }
  const campaignWrite = (operation) => async ({req,params}) => {
    const c = protectedCampaign(req,params);
    assertCampaignWritable(c);
    const {body,fields} = await bodyOf(req,[...contentKeys,'interviewDate','interviewWindows']);
    assertCampaignWritable(c);
    validateContent(c,body,fields,operation === 'publish'); invalid(fields);
    snapshotGuard(c,body); referenceGuard(c,body.positions,operation === 'publish' || (operation === 'draft' && c.status !== 'published'));
    const values = normalizeContent(body,operation !== 'preview');
    if (operation === 'preview') return {status:200,body:{campaign:{...publicView(c,values),status:'draft',acceptingApplications:false}}};
    drafts.set(c.id,copy(values));
    if (operation === 'publish') { Object.assign(c,copy(values),{status:'published'}); drafts.delete(c.id); }
    return {status:200,body:{campaign:editable(c)}};
  };
  const byOpening = (a, b) => instant(a.opensAt) - instant(b.opensAt) || (a.id < b.id ? -1 : 1);
  const freeDate = (day, id) => {
    if (db.campaigns.some((c) => c.id !== id && c.interviewDate === day)) invalid({interviewDate:'Another campaign already interviews on this date.'});
  };
  const routes = [
    ['GET','/api/campaigns',() => ({status:200,body:{campaigns:db.campaigns.filter((c) => c.status === 'published').sort(byOpening).map((c) => publicView(c))}})],
    ['GET','/api/campaigns/:campaignId',({params}) => {
      const c = db.campaigns.find((x) => x.id === params.campaignId && x.status === 'published');
      if (!c) fail(404,'NOT_FOUND',`No published campaign ${params.campaignId}.`);
      return {status:200,body:{campaign:publicView(c)}};
    }],
    ['GET','/api/executive/campaigns',({req}) => {
      requireRole(req,'executive');
      return {status:200,body:{now:now(),campaigns:[...db.campaigns].sort(byOpening).map((c) => ({id:c.id,
        name:(drafts.get(c.id) || c).name,status:drafts.has(c.id) ? 'draft' : c.status,interviewDate:c.interviewDate}))}};
    }],
    ['POST','/api/executive/campaigns',async ({req}) => {
      requireRole(req,'executive');
      const {body,fields} = await bodyOf(req,['club','name','opensAt','closesAt','interviewDate']);
      validateContent({positions:[]},body,fields,true); invalid(fields);
      freeDate(body.interviewDate);
      const c = {id:`c-${randomUUID()}`,club:body.club.trim(),name:body.name.trim(),description:'',instructions:'',
        opensAt:body.opensAt,closesAt:body.closesAt,status:'draft',interviewDate:body.interviewDate,slotMinutes:20,
        positions:[],interviewWindows:[],roomIds:db.rooms.map((r) => r.id)};
      db.campaigns.push(c);
      return {status:201,body:{campaign:editable(c)}};
    }],
    ['GET','/api/executive/campaigns/:campaignId',({req,params}) => ({status:200,body:{campaign:editable(protectedCampaign(req,params))}})],
    ...['draft','preview','publish'].map((operation) => [operation === 'draft' ? 'PUT' : 'POST',`/api/executive/campaigns/:campaignId/${operation}`,campaignWrite(operation)]),
    ['POST','/api/executive/campaigns/:campaignId/close-applications',async ({req,params}) => {
      const c = protectedCampaign(req,params);
      if (confirmed(c)) conflict('The campaign configuration is locked after schedule confirmation.');
      const body = await readJson(req);
      if (confirmed(c)) conflict('The campaign configuration is locked after schedule confirmation.');
      if (!object(body)) fail(400,'VALIDATION_ERROR','Send a JSON object.',{});
      invalid(Object.fromEntries(Object.keys(body).map((key) => [key,'This field is not accepted.'])));
      if (c.status !== 'published' || instant(now()) < instant(c.opensAt)) conflict('Applications cannot be closed before they open.');
      if (accepting(c)) c.closedEarlyAt = now();
      return {status:200,body:{campaign:publicView(c)}};
    }],
  ];
  return {routes, editable, freeDate, setup, campaignOf, catalogue, protectedCampaign, copy, object, date, instant, localDate,
    invalid, conflict, bodyOf, windows, snapshotGuard, confirmed, getSchedule, same, fail, unchangedWindows, vietnamTimestamp};
}

export function createSetupRoutes(api, { db }) {
  const { editable, freeDate, setup, catalogue, protectedCampaign, copy, object, date, instant, localDate,
    invalid, conflict, bodyOf, windows, snapshotGuard, confirmed, getSchedule, same, unchangedWindows, vietnamTimestamp } = api;
  const set = (list) => [...list].sort();
  const routes = [
    ['GET','/api/executive/campaigns/:campaignId/interview-setup',({req,params}) =>
      ({status:200,body:{setup:setup(protectedCampaign(req,params))}})],
    ['GET','/api/executive/campaigns/:campaignId/rooms',({req,params}) => {
      protectedCampaign(req,params);
      return {status:200,body:{rooms:db.rooms.map(({id,name}) => ({id,name}))}};
    }],
    ['GET','/api/executive/campaigns/:campaignId/interviewers',({req,params}) => {
      const c = protectedCampaign(req,params);
      const assignments = setup(c).assignments;
      return {status:200,body:{interviewers:db.users.filter((u) => u.role === 'interviewer').map((u) => {
        const a = assignments.find((v) => v.interviewerId === u.id);
        return {id:u.id,name:u.name,positionIds:copy(a?.positionIds || []),availability:copy(a?.availability || [])};
      })}};
    }],
    ['PUT','/api/executive/campaigns/:campaignId/interview-setup',async ({req,params}) => {
      const c = protectedCampaign(req,params);
      if (confirmed(c)) conflict('The interview setup is locked after schedule confirmation.');
      const {body,fields} = await bodyOf(req,['interviewDate','interviewWindows','slotMinutes','roomIds','assignments']);
      if (confirmed(c)) conflict('The interview setup is locked after schedule confirmation.');
      if (Object.hasOwn(body,'interviewDate') && !date(body.interviewDate)) fields.interviewDate = 'Enter a valid interview date.';
      const {closesAt} = c.status === 'published' ? c : editable(c);
      if (date(body.interviewDate) && Number.isFinite(instant(closesAt)) && body.interviewDate <= localDate(closesAt)) fields.interviewDate = 'Interview date must be after the acceptance period.';
      if (Object.hasOwn(body,'interviewWindows')) {
        windows(body.interviewWindows,body.interviewDate,fields);
        if (Array.isArray(body.interviewWindows) && !body.interviewWindows.length) fields.interviewWindows = 'Add at least one offered window.';
      }
      if (Object.hasOwn(body,'slotMinutes') && ![15,20,30].includes(body.slotMinutes)) fields.slotMinutes = 'Choose 15, 20 or 30 minutes.';
      if (Object.hasOwn(body,'roomIds')) {
        if (!Array.isArray(body.roomIds)) fields.roomIds = 'Send a list of room ids.';
        else {
          const ids = new Set();
          body.roomIds.forEach((id,i) => {
            if (!db.rooms.some((r) => r.id === id)) fields[`roomIds[${i}]`] = 'Choose an existing room.';
            else if (ids.has(id)) fields[`roomIds[${i}]`] = 'Room ids must be unique.';
            ids.add(id);
          });
        }
      }
      if (Object.hasOwn(body,'assignments')) {
        if (!Array.isArray(body.assignments)) fields.assignments = 'Send a list of assignments.';
        else {
          const users = new Set();
          const positionIds = new Set(catalogue(c).map((p) => p.id));
          body.assignments.forEach((a,i) => {
            const prefix = `assignments[${i}]`;
            if (!object(a)) { fields[prefix] = 'Enter an assignment.'; return; }
            if (!db.users.some((u) => u.id === a.interviewerId && u.role === 'interviewer')) fields[`${prefix}.interviewerId`] = 'Choose an interviewer account.';
            else if (users.has(a.interviewerId)) fields[`${prefix}.interviewerId`] = 'Interviewer ids must be unique.';
            users.add(a.interviewerId);
            if (!Array.isArray(a.positionIds)) fields[`${prefix}.positionIds`] = 'Send a list of position ids.';
            else {
              const ids = new Set();
              a.positionIds.forEach((id,j) => {
                if (!positionIds.has(id)) fields[`${prefix}.positionIds[${j}]`] = 'Choose an existing campaign position.';
                else if (ids.has(id)) fields[`${prefix}.positionIds[${j}]`] = 'Position ids must be unique.';
                ids.add(id);
              });
            }
            if (!Array.isArray(a.availability)) fields[`${prefix}.availability`] = 'Send a list of availability ranges.';
            else {
              const ranges = [];
              a.availability.forEach((range,j) => {
                const key = `${prefix}.availability[${j}]`;
                if (!object(range)) { fields[key] = 'Enter an availability range.'; return; }
                if (!Number.isFinite(instant(range.start))) fields[`${key}.start`] = 'Enter a valid timestamp with timezone.';
                if (!Number.isFinite(instant(range.end))) fields[`${key}.end`] = 'Enter a valid timestamp with timezone.';
                if (Number.isFinite(instant(range.start)) && Number.isFinite(instant(range.end))) {
                  if (instant(range.end) <= instant(range.start)) fields[`${key}.end`] = 'End must be after start.';
                  if (date(body.interviewDate) && (localDate(range.start) !== body.interviewDate || localDate(range.end) !== body.interviewDate)) fields[`${key}.start`] = 'Availability must be on the interview date.';
                  if (ranges.some((old) => instant(range.start) < instant(old.end) && instant(range.end) > instant(old.start))) fields[`${key}.start`] = 'Availability ranges must not overlap.';
                  ranges.push(range);
                }
              });
            }
          });
        }
      }
      invalid(fields);
      freeDate(body.interviewDate,c.id);
      const old = setup(c);
      if (old.locks.interviewDate) snapshotGuard(c,body);
      if (getSchedule(c.id).status === 'draft') {
        const sameBase = body.interviewDate === old.interviewDate && unchangedWindows(body.interviewWindows,old.interviewWindows)
          && body.slotMinutes === old.slotMinutes && same(set(body.roomIds),set(old.roomIds));
        const extendOnly = old.assignments.length === body.assignments.length && old.assignments.every((a) => {
          const b = body.assignments.find((v) => v.interviewerId === a.interviewerId);
          return b && same(set(a.positionIds),set(b.positionIds)) && a.availability.every((range) =>
            b.availability.some((r) => instant(r.start) <= instant(range.start) && instant(r.end) >= instant(range.end)));
        });
        if (!sameBase || !extendOnly) conflict('Only unchanged setup or extended interviewer availability may be saved while a schedule draft exists.');
      }
      // Validate completely before applying either part of the canonical setup.
      // Semantically unchanged windows retain their exact canonical spelling/order,
      // because scheduling's display and slot lookup consume these saved values.
      const savedWindows = unchangedWindows(body.interviewWindows, old.interviewWindows)
        ? copy(old.interviewWindows)
        : body.interviewWindows.map((w) => ({id:w.id,start:vietnamTimestamp(w.start),end:vietnamTimestamp(w.end)}));
      Object.assign(c,{interviewDate:body.interviewDate,interviewWindows:savedWindows,
        slotMinutes:body.slotMinutes,roomIds:copy(body.roomIds)});
      db.interviewers = db.interviewers.filter((i) => i.campaignId !== c.id).concat(body.assignments.map((a) => ({
        campaignId:c.id,userId:a.interviewerId,positionIds:copy(a.positionIds),availability:a.availability.map((r) => ({start:vietnamTimestamp(r.start),end:vietnamTimestamp(r.end)}))
      })));
      return {status:200,body:{setup:setup(c)}};
    }],
  ];
  return routes;
}
