import { t } from '../lib/i18n.js'
import { useState } from 'react'
import CampaignSteps from '../components/CampaignSteps.jsx'
import { ErrorState, Loading } from '../components/States.jsx'
import { useApi } from '../lib/useApi.js'
import { blankCampaign } from './campaign-form.js'
import { Editor } from './CampaignEditor.jsx'

// Step 1 for a campaign that does not exist yet: the same form as the editor.
export default function CreateCampaign() {
  const list = useApi('/api/executive/campaigns')
  const published = useApi('/api/campaigns') // only for the club name, so its failure does not matter
  return (
    <section className="page campaign-editor">
      <h1>{t('New campaign')}</h1>
      <CampaignSteps campaignId="" step={1} />
      {list.loading || published.loading ? (
        <Loading label={t('Loading campaigns')} />
      ) : list.error ? (
        <ErrorState error={list.error} onRetry={list.reload} title={t('Campaigns could not be loaded')} />
      ) : (
        <NewCampaign list={list.data} club={published.data?.campaigns.at(-1)?.club ?? ''} />
      )}
    </section>
  )
}

function NewCampaign({ list, club }) {
  const [campaign, setCampaign] = useState(() => blankCampaign(list.now, club))
  return (
    <Editor
      campaign={campaign}
      setCampaign={setCampaign}
      takenDates={list.campaigns.map(({ interviewDate }) => interviewDate)}
    />
  )
}
