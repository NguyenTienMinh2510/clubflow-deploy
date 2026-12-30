import { useApi } from '../lib/useApi.js'

// The interview answers carry only the campaign's ID (06-assessments.md).
export default function CampaignName({ id }) {
  const { data } = useApi(`/api/campaigns/${encodeURIComponent(id)}`)
  return data?.campaign.name ?? id
}
