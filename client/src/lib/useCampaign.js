// Which campaign the executive screens show: ?campaignId=, else the last one chosen, else the first.
import { useSearchParams } from 'react-router-dom'

const KEY = 'clubflow.campaign'
const stored = () => {
  try {
    return sessionStorage.getItem(KEY)
  } catch {
    return null
  }
}
export function rememberCampaign(id) {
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
  const choose = (id) => {
    rememberCampaign(id)
    setParams({ campaignId: id })
  }
  return [campaign, choose]
}
