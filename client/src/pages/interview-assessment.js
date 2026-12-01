// Contract 06: omitted optional values stay omitted; no client clock grants access.
export const SCORE_METRICS = ['fit', 'communication', 'motivation']

export function assessmentErrors(values, badInput = {}) {
  const errors = {}
  if (!values.comment.trim()) errors.comment = 'Enter a written assessment.'
  for (const metric of SCORE_METRICS) {
    const value = values[metric]
    if (
      badInput[metric] ||
      (value !== '' && (!Number.isInteger(Number(value)) || Number(value) < 1 || Number(value) > 5))
    ) {
      errors[`scores.${metric}`] = 'Choose a whole number from 1 to 5, or leave blank.'
    }
  }
  if (values.recommendation && !['pass', 'fail'].includes(values.recommendation)) {
    errors.recommendation = 'Choose Pass or Fail, or leave blank.'
  }
  return errors
}

export function assessmentBody(values) {
  const body = { comment: values.comment.trim() }
  const scores = Object.fromEntries(
    SCORE_METRICS.filter((metric) => values[metric] !== '').map((metric) => [metric, Number(values[metric])]),
  )
  if (Object.keys(scores).length) body.scores = scores
  if (values.recommendation) body.recommendation = values.recommendation
  return body
}

export function interviewTime(value) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    dateStyle: 'medium',
    timeStyle: 'short',
    hour12: false,
  }).format(new Date(value))
}
