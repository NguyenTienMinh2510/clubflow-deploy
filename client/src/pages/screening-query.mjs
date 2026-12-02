export const screeningStatuses = {
  submitted: 'Pending Review',
  shortlisted: 'Shortlisted',
  rejected: 'Rejected at CV screening',
}
export const codePoints = (value) => Array.from(value).length
export const normalizeSearch = (value) => value.trim().replace(/\s+/gu, ' ')
const positive = (value, fallback) =>
  /^[1-9]\d*$/u.test(value ?? '') && Number.isSafeInteger(Number(value)) ? Number(value) : fallback

export function readScreeningQuery(params) {
  return {
    campaignId: params.get('campaignId') || '',
    q: params.get('q') || '',
    positionId: params.get('positionId') || '',
    status: params.get('status') || '',
    sortBy: ['submittedAt', 'applicantName', 'positionTitle', 'status'].includes(params.get('sortBy'))
      ? params.get('sortBy')
      : 'submittedAt',
    sortOrder: params.get('sortOrder') === 'desc' ? 'desc' : 'asc',
    page: positive(params.get('page'), 1),
    pageSize: [10, 25, 50, 100].includes(Number(params.get('pageSize'))) ? Number(params.get('pageSize')) : 10,
    applicationId: params.get('applicationId') || '',
  }
}

export function screeningPath(kind, query, campaignId) {
  const params = new URLSearchParams({ campaignId })
  for (const key of ['q', 'positionId', 'status'])
    if (query[key]) params.set(key, key === 'q' ? normalizeSearch(query[key]) : query[key])
  if (kind !== 'statistics') for (const key of ['sortBy', 'sortOrder']) params.set(key, query[key])
  if (kind === 'list') for (const key of ['page', 'pageSize']) params.set(key, String(query[key]))
  return `/api/applications${kind === 'list' ? '' : `/${kind}`}?${params}`
}

export function validateNote(note) {
  return codePoints(note) > 2000 ? 'Use at most 2,000 characters for the internal note.' : ''
}

export function validateReason(reason) {
  return codePoints(reason.trim()) > 500 ? 'Use at most 500 characters for the public rejection reason.' : ''
}
