// Which campaign the executive screens show: ?campaignId=, else the last one chosen, else the first.
import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'

const KEY = 'clubflow.campaign'
const stored = () => {
  try {
    return sessionStorage.getItem(KEY)
  } catch {
    return null
  }
}
function remember(id) {
  try {
    sessionStorage.setItem(KEY, id)
  } catch {
    // Private mode: the address still carries the choice
  }
}

export function useCampaign(campaigns = []) {
  const [params, setParams] = useSearchParams()
  const find = (id) => campaigns.find((campaign) => campaign.id === id)
  const campaign = find(params.get('campaignId')) ?? find(stored()) ?? campaigns[0]
  const requested = campaign && campaign.id === params.get('campaignId') ? campaign.id : null
  // Also for a link that names a campaign, so the menu keeps to it.
  useEffect(() => {
    if (requested) remember(requested)
  }, [requested])
  const choose = (id) => setParams({ campaignId: id })
  return [campaign, choose]
}
