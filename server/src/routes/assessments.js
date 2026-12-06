import { Router, json } from 'express';
import { badRequest } from '../errors.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { readInterviews, readInterview, readAssessment, createAssessment } from '../data/assessments.js';

export const assessmentsRouter = Router();
const params = (req) => new URL(req.originalUrl, 'http://clubflow.invalid').searchParams;
const parse = json({ limit: '100kb' });
assessmentsRouter.use((_req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
});
assessmentsRouter.use(requireAuth);
assessmentsRouter.get('/', requireRole('interviewer'), async (req, res) =>
  res.json({ interviews: await readInterviews(req.user, params(req)) }),
);
assessmentsRouter.get('/:id/assessment', requireRole('interviewer', 'executive'), async (req, res) =>
  res.json({ assessment: await readAssessment(req.user, req.params.id, params(req)) }),
);
assessmentsRouter.post('/:id/assessment', requireRole('interviewer'), async (req, res) => {
  const assessment = await createAssessment(req.user, req.params.id, params(req), async () => {
    if (!req.is('application/json')) throw badRequest({}, 'Send an application/json body.');
    await new Promise((resolve, reject) => parse(req, res, (error) => (error ? reject(error) : resolve())));
    return req.body;
  });
  res.status(201).json({ assessment });
});
assessmentsRouter.get('/:id', requireRole('interviewer'), async (req, res) =>
  res.json({ interview: await readInterview(req.user, req.params.id, params(req)) }),
);
