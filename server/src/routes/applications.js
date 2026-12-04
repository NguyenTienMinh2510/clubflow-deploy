import { Router, json } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { readApplications, readApplication, changeApplication, noQuery } from '../data/applications.js';

export const applicationsRouter = Router();
const params = (req) => new URL(req.originalUrl, 'http://clubflow.invalid').searchParams;
applicationsRouter.use((_req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
});
applicationsRouter.use(requireAuth);
applicationsRouter.get('/', requireRole('applicant', 'executive'), async (req, res) =>
  res.json(await readApplications(req.user, params(req))),
);
applicationsRouter.get('/:id', requireRole('applicant', 'executive'), async (req, res) => {
  noQuery(params(req));
  res.json({ application: await readApplication(req.user, req.params.id) });
});
for (const operation of ['note', 'screening'])
  applicationsRouter.patch(
    '/:id/' + operation,
    requireRole('executive'),
    json({ limit: '100kb' }),
    async (req, res) => {
      noQuery(params(req));
      res.json({
        application: await changeApplication(req.params.id, req.body, operation, Boolean(req.is('application/json'))),
      });
    },
  );
