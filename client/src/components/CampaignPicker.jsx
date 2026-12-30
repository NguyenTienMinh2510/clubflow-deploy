import { t } from '../lib/i18n.js'
import SelectControl from './SelectControl.jsx'

export default function CampaignPicker({ campaigns = [], campaign, onChoose }) {
  if (campaigns.length < 2 || !campaign) return null
  return (
    <div className="field campaign-picker">
      <label htmlFor="campaign-picker">{t('Campaign')}</label>
      <SelectControl id="campaign-picker" value={campaign.id} onChange={(event) => onChoose(event.target.value)}>
        {campaigns.map(({ id, name, status }) => (
          <option key={id} value={id}>
            {name || t('Untitled campaign')}
            {status === 'draft' && t(' (draft)')}
          </option>
        ))}
      </SelectControl>
    </div>
  )
}
