import { t } from '../lib/i18n.js'
// The campaign form: from the API, back to the API, and its checks. Used by steps 1 and 3.
const inVietnam = (value) => (value ? new Date(Date.parse(value) + 7 * 60 * 60 * 1000).toISOString().slice(0, 19) : '')
const offsetTime = (value) => (value ? `${value.length === 16 ? value + ':00' : value}+07:00` : null)

export const newPosition = (rowKey) => ({
  rowKey,
  customShort: false,
  title: '',
  shortName: '',
  department: '',
  quota: '',
  description: '',
  requirements: '',
})

const DAY = 24 * 60 * 60 * 1000
export const addDays = (date, days) => new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10)

// Moves a new campaign's later dates when an earlier one passes them: two weeks to apply, then interviews
// a week later on a day no other campaign uses.
export function inOrder(form, takenDates) {
  const next = { ...form }
  if (next.opensAt && next.closesAt <= next.opensAt)
    next.closesAt = `${addDays(next.opensAt.slice(0, 10), 14)}T${next.closesAt.slice(11) || '23:59:00'}`
  if (next.closesAt && next.interviewDate <= next.closesAt.slice(0, 10)) {
    next.interviewDate = addDays(next.closesAt.slice(0, 10), 7)
    while (takenDates.includes(next.interviewDate)) next.interviewDate = addDays(next.interviewDate, 1)
  }
  return next
}

export function blankCampaign(now, club) {
  return {
    status: 'draft',
    club,
    name: '',
    description: '',
    instructions: null,
    opensAt: `${inVietnam(now).slice(0, 10)}T00:00:00+07:00`,
    closesAt: '',
    interviewDate: '',
    interviewWindows: [],
    positions: [],
    locks: {},
  }
}

export function formFrom(campaign) {
  return {
    club: campaign.club,
    name: campaign.name,
    description: campaign.description,
    instructions: campaign.instructions,
    opensAt: inVietnam(campaign.opensAt),
    closesAt: inVietnam(campaign.closesAt),
    interviewDate: campaign.interviewDate,
    interviewWindows: campaign.interviewWindows,
    // The short name follows the title until someone gives it its own text
    positions: campaign.positions.map((p) => ({
      ...p,
      rowKey: p.id,
      customShort: p.shortName !== p.title,
      quota: p.quota ?? '',
    })),
  }
}

export function payload(form) {
  return {
    ...form,
    opensAt: offsetTime(form.opensAt),
    closesAt: offsetTime(form.closesAt),
    positions: form.positions.map(({ rowKey: _rowKey, customShort: _customShort, quota, ...position }) => ({
      ...position,
      quota: quota === '' ? null : Number(quota),
    })),
  }
}

export function createPayload(form) {
  const { club, name, opensAt, closesAt, interviewDate } = payload(form)
  return { club, name, opensAt, closesAt, interviewDate }
}

// operation: draft and preview accept gaps, create needs the names and dates, next needs all of
// step 1, publish needs everything.
export function errorsFor(form, operation) {
  const errors = {}
  const complete = operation === 'next' || operation === 'publish'
  const basics = complete || operation === 'create'
  for (const [key, message, required] of [
    ['club', 'Enter the club name.', basics],
    ['name', 'Enter the campaign name.', basics],
    ['description', 'Enter the campaign description.', complete],
    ['instructions', 'Enter the application instructions.', complete],
  ]) {
    if (required && !form[key].trim()) errors[key] = t(message)
  }
  if (basics && !form.opensAt) errors.opensAt = t('Enter the opening date and time.')
  if (basics && !form.closesAt) errors.closesAt = t('Enter the closing date and time.')
  if (form.opensAt && form.closesAt && Date.parse(offsetTime(form.closesAt)) <= Date.parse(offsetTime(form.opensAt)))
    errors.closesAt = t('Closing must be after opening.')
  if (basics && !form.interviewDate) errors.interviewDate = t('Enter the interview date.')
  if (form.interviewDate && form.closesAt && form.interviewDate <= form.closesAt.slice(0, 10))
    errors.interviewDate = t('Interview date must be after the acceptance period.')
  if (operation === 'publish' && !form.interviewWindows.length)
    errors.interviewWindows = t('Choose the interview times applicants can pick.')
  if (complete && !form.positions.length) errors.positions = t('Add at least one position.')
  form.positions.forEach((p, i) => {
    for (const [key, message] of [
      ['title', 'Enter the position title.'],
      ['department', 'Enter the position department.'],
      ['description', 'Enter the position description.'],
      ['requirements', 'Enter the position requirements.'],
    ])
      if (complete && !p[key]?.trim()) errors[`positions[${i}].${key}`] = t(message)
    if ((complete || p.quota !== '') && !(Number.isInteger(Number(p.quota)) && Number(p.quota) > 0))
      errors[`positions[${i}].quota`] = t('Enter a positive whole-number quota.')
  })
  return errors
}
