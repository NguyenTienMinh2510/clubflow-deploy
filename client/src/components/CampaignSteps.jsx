import { t } from '../lib/i18n.js'
import { Link } from 'react-router-dom'
import './CampaignSteps.css'

// The way from a new campaign to a published one. Earlier steps are links; Next on each page saves and moves on.
export default function CampaignSteps({ campaignId, step }) {
  const query = `?campaignId=${encodeURIComponent(campaignId)}`
  const steps = [
    ['Details and positions', `/executive/campaign${query}`],
    ['Interview times', `/executive/interview-setup${query}`],
    ['Review and publish'],
  ]
  return (
    <ol className="campaign-steps" aria-label={t('Steps to publish')}>
      {steps.map(([label, to], i) => {
        const text = (
          <>
            <span className="campaign-step-number">{i + 1}</span>
            {t(label)}
          </>
        )
        return (
          <li key={label} aria-current={i + 1 === step ? 'step' : undefined}>
            {i + 1 < step ? <Link to={to}>{text}</Link> : <span>{text}</span>}
          </li>
        )
      })}
    </ol>
  )
}
