import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { readSetup, writeSetup } from '../data/interviewSetup.js';
export const interviewSetupRouter = Router();
const executive = [requireAuth, requireRole('executive')];
const base = '/executive/campaigns/:campaignId';
interviewSetupRouter.get(base + '/interview-setup', ...executive, async (req, res) =>
  res.json({ setup: await readSetup(req.params.campaignId) }),
);
interviewSetupRouter.get(base + '/rooms', ...executive, async (req, res) =>
  res.json({ rooms: await readSetup(req.params.campaignId, 'rooms') }),
);
interviewSetupRouter.get(base + '/interviewers', ...executive, async (req, res) =>
  res.json({ interviewers: await readSetup(req.params.campaignId, 'interviewers') }),
);
interviewSetupRouter.put(base + '/interview-setup', ...executive, async (req, res) =>
  res.json({ setup: await writeSetup(req.params.campaignId, req.body, Boolean(req.is('application/json'))) }),
);
