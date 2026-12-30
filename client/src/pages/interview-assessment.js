// Contract 06: omitted optional values stay omitted; no client clock grants access.
import { dateFormat, t } from '../lib/i18n.js'

export const SCORE_METRICS = ['fit', 'communication', 'motivation']

const formatInterviewTime = dateFormat({
  timeZone: 'Asia/Ho_Chi_Minh',
  dateStyle: 'medium',
  timeStyle: 'short',
  hour12: false,
})

export function assessmentErrors(values, badInput = {}) {
  const errors = {}
  if (!values.comment.trim()) errors.comment = t('Enter a written assessment.')
  for (const metric of SCORE_METRICS) {
    const value = values[metric]
    if (
      badInput[metric] ||
      (value !== '' && (!Number.isInteger(Number(value)) || Number(value) < 1 || Number(value) > 5))
    ) {
      errors[`scores.${metric}`] = t('Choose a whole number from 1 to 5, or leave blank.')
    }
  }
  if (values.recommendation && !['pass', 'fail'].includes(values.recommendation)) {
    errors.recommendation = t('Choose Pass or Fail, or leave blank.')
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
  return formatInterviewTime.format(new Date(value))
}
