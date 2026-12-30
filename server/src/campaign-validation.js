// Validation for contract 02; no storage, clock or mock dependency.
import { badRequest } from './errors.js';
const object = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const date = (x) =>
  typeof x === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(x) &&
  Number.isFinite(Date.parse(x)) &&
  new Date(x).toISOString().slice(0, 10) === x;
const instant = (x) => {
  if (typeof x !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/.test(x))
    return NaN;
  return date(x.slice(0, 10)) ? Date.parse(x) : NaN;
};
const localDate = (x) => new Date(instant(x) + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
function windows(value, day, fields) {
  if (!Array.isArray(value)) {
    fields.interviewWindows = 'Send a list of offered windows.';
    return;
  }
  const ids = new Set();
  const valid = [];
  value.forEach((w, i) => {
    const prefix = `interviewWindows[${i}]`;
    if (!object(w)) {
      fields[prefix] = 'Enter an offered window.';
      return;
    }
    if (typeof w.id !== 'string' || !w.id.trim() || ids.has(w.id))
      fields[`${prefix}.id`] = 'Window ids must be unique nonblank strings.';
    ids.add(w.id);
    if (!Number.isFinite(instant(w.start))) fields[`${prefix}.start`] = 'Enter a valid timestamp with timezone.';
    if (!Number.isFinite(instant(w.end))) fields[`${prefix}.end`] = 'Enter a valid timestamp with timezone.';
    if (Number.isFinite(instant(w.start)) && Number.isFinite(instant(w.end))) {
      if (instant(w.end) <= instant(w.start)) fields[`${prefix}.end`] = 'End must be after start.';
      if (date(day) && (localDate(w.start) !== day || localDate(w.end) !== day))
        fields[`${prefix}.start`] = 'Offered windows must be on the interview date.';
      if (valid.some((old) => instant(w.start) < instant(old.end) && instant(w.end) > instant(old.start)))
        fields[`${prefix}.start`] = 'Offered windows must not overlap.';
      valid.push(w);
    }
  });
}
function validateContent(c, body, fields, publish) {
  for (const key of ['club', 'name', 'description', 'instructions']) {
    if (!Object.hasOwn(body, key)) continue;
    if (typeof body[key] !== 'string' || (publish && !body[key].trim())) {
      fields[key] = key === 'name' ? 'Enter the campaign name.' : `Enter the campaign ${key}.`;
    }
  }
  for (const key of ['opensAt', 'closesAt'])
    if (Object.hasOwn(body, key) && !(body[key] === null && !publish) && !Number.isFinite(instant(body[key])))
      fields[key] = 'Enter a valid timestamp with timezone.';
  if (
    Number.isFinite(instant(body.opensAt)) &&
    Number.isFinite(instant(body.closesAt)) &&
    instant(body.closesAt) <= instant(body.opensAt)
  )
    fields.closesAt = 'Closing must be after opening.';
  if (Object.hasOwn(body, 'interviewDate') && !(body.interviewDate === null && !publish) && !date(body.interviewDate))
    fields.interviewDate = 'Enter a valid interview date.';
  if (
    date(body.interviewDate) &&
    Number.isFinite(instant(body.closesAt)) &&
    body.interviewDate <= localDate(body.closesAt)
  )
    fields.interviewDate = 'Interview date must be after the acceptance period.';
  if (Object.hasOwn(body, 'interviewWindows')) windows(body.interviewWindows, body.interviewDate, fields);
  if (publish && Array.isArray(body.interviewWindows) && !body.interviewWindows.length)
    fields.interviewWindows = 'Add at least one offered window.';
  if (!Object.hasOwn(body, 'positions')) return;
  if (!Array.isArray(body.positions)) {
    fields.positions = 'Send a list of positions.';
    return;
  }
  if (publish && !body.positions.length) fields.positions = 'Add at least one position.';
  const known = new Set([...c.positions, ...(c.workingDraft?.positions || [])].map((p) => p.id));
  const ids = new Set();
  body.positions.forEach((p, i) => {
    const prefix = `positions[${i}]`;
    if (!object(p)) {
      fields[prefix] = 'Enter a position.';
      return;
    }
    for (const key of ['title', 'department', 'description', 'requirements']) {
      if (
        (publish && (typeof p[key] !== 'string' || !p[key].trim())) ||
        (Object.hasOwn(p, key) && typeof p[key] !== 'string')
      )
        fields[`${prefix}.${key}`] = `Enter the position ${key}.`;
    }
    if (Object.hasOwn(p, 'shortName') && typeof p.shortName !== 'string')
      fields[`${prefix}.shortName`] = 'Enter the position short name.';
    if (p.id !== undefined) {
      if (!known.has(p.id))
        fields[`${prefix}.id`] = 'Choose an existing campaign position or omit the id for a new position.';
      else if (ids.has(p.id)) fields[`${prefix}.id`] = 'Position ids must be unique.';
      ids.add(p.id);
    }
    if (
      (publish || Object.hasOwn(p, 'quota')) &&
      !(p.quota === null && !publish) &&
      !(Number.isInteger(p.quota) && p.quota > 0)
    )
      fields[`${prefix}.quota`] = 'Enter a positive whole-number quota.';
  });
}

export { instant, localDate, date, object, windows };
export const contentKeys = ['club', 'name', 'description', 'instructions', 'opensAt', 'closesAt', 'positions'];
export const writeKeys = [...contentKeys, 'interviewDate', 'interviewWindows'];
export function validateCampaign(c, body, publish) {
  if (!object(body)) throw badRequest({}, 'Send a JSON object.');
  const fields = Object.create(null);
  for (const key of Object.keys(body)) if (!writeKeys.includes(key)) fields[key] = 'This field is not accepted.';
  for (const key of writeKeys) if (!Object.hasOwn(body, key)) fields[key] = 'Include this field.';
  validateContent(c, body, fields, publish);
  if (Object.keys(fields).length) throw badRequest(fields);
}
export function validateNewCampaign(body) {
  if (!object(body)) throw badRequest({}, 'Send a JSON object.');
  const keys = ['club', 'name', 'opensAt', 'closesAt', 'interviewDate'];
  const fields = Object.create(null);
  for (const key of Object.keys(body)) if (!keys.includes(key)) fields[key] = 'This field is not accepted.';
  for (const key of keys) if (!Object.hasOwn(body, key)) fields[key] = 'Include this field.';
  validateContent({ positions: [] }, body, fields, true);
  if (Object.keys(fields).length) throw badRequest(fields);
}
export function sameWindows(a, b) {
  const normalized = (ws) =>
    ws.map((w) => [w.id, instant(w.start), instant(w.end)]).sort((x, y) => x[0].localeCompare(y[0]));
  return JSON.stringify(normalized(a)) === JSON.stringify(normalized(b));
}
