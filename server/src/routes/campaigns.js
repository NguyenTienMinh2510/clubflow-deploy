import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import {
  listCampaigns,
  listAllCampaigns,
  createCampaign,
  readCampaign,
  writeCampaign,
  closeCampaign,
} from '../data/campaigns.js';

export const campaignsRouter = Router();
const executive = [requireAuth, requireRole('executive')];
campaignsRouter.get('/campaigns', async (_req, res) => res.json({ campaigns: await listCampaigns() }));
campaignsRouter.get('/campaigns/:campaignId', async (req, res) =>
  res.json({ campaign: await readCampaign(req.params.campaignId) }),
);
campaignsRouter.get('/executive/campaigns', ...executive, async (_req, res) => res.json(await listAllCampaigns()));
campaignsRouter.post('/executive/campaigns', ...executive, async (req, res) =>
  res.status(201).json({ campaign: await createCampaign(req.body, Boolean(req.is('application/json'))) }),
);
campaignsRouter.get('/executive/campaigns/:campaignId', ...executive, async (req, res) =>
  res.json({ campaign: await readCampaign(req.params.campaignId, true) }),
);
for (const operation of ['draft', 'preview', 'publish']) {
  campaignsRouter[operation === 'draft' ? 'put' : 'post'](
    `/executive/campaigns/:campaignId/${operation}`,
    ...executive,
    async (req, res) =>
      res.json({
        campaign: await writeCampaign(req.params.campaignId, req.body, operation, Boolean(req.is('application/json'))),
      }),
  );
}
campaignsRouter.post('/executive/campaigns/:campaignId/close-applications', ...executive, async (req, res) =>
  res.json({
    campaign: await closeCampaign(
      req.params.campaignId,
      req.body === undefined ? {} : req.body,
      Boolean(req.is('application/json')) ||
        (!req.headers['transfer-encoding'] && Number(req.get('content-length') ?? 0) === 0),
    ),
  }),
);
