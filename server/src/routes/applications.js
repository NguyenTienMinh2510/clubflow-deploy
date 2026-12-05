import { Router, json } from 'express';
import multer from 'multer';
import { badRequest } from '../errors.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import {
  readApplications,
  readApplication,
  changeApplication,
  noQuery,
  createApplication,
  applicationStatistics,
  exportApplications,
  applicationCv,
} from '../data/applications.js';

export const applicationsRouter = Router();
const params = (req) => new URL(req.originalUrl, 'http://clubflow.invalid').searchParams;
applicationsRouter.use((_req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
});
applicationsRouter.use(requireAuth);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 64, parts: 66 },
  // Browsers and curl send the file name as UTF-8; Multer would read it as latin1.
  defParamCharset: 'utf8',
}).single('cv');
applicationsRouter.post(
  '/',
  requireRole('applicant'),
  (req, res, next) => {
    noQuery(params(req));
    if (!req.is('multipart/form-data')) return next(badRequest({}, 'Send a valid multipart form.'));
    upload(req, res, (error) => {
      if (error?.code === 'LIMIT_FILE_SIZE') return next(badRequest({ cv: 'The CV must be at most 5 MB.' }));
      if (error instanceof multer.MulterError)
        return next(
          badRequest(
            error.code === 'LIMIT_FIELD_VALUE'
              ? { [error.field]: 'The field is too large.' }
              : error.code === 'LIMIT_FILE_COUNT' || error.code === 'LIMIT_UNEXPECTED_FILE'
                ? { cv: 'Upload exactly one PDF file.' }
                : {},
            'Some fields are not valid.',
          ),
        );
      if (error) return next(badRequest({}, 'Send a valid multipart form.'));
      next();
    });
  },
  async (req, res) => res.status(201).json({ application: await createApplication(req.user, req.body, req.file) }),
);
applicationsRouter.get('/', requireRole('applicant', 'executive'), async (req, res) =>
  res.json(await readApplications(req.user, params(req))),
);
// Register literal resource paths before the opaque application-id route.
applicationsRouter.get('/statistics', requireRole('executive'), async (req, res) =>
  res.json(await applicationStatistics(params(req))),
);
applicationsRouter.get('/export.csv', requireRole('executive'), async (req, res) => {
  const bytes = await exportApplications(params(req));
  res.set('Content-Type', 'text/csv; charset=utf-8');
  res.set('Content-Disposition', 'attachment; filename="clubflow-applications.csv"');
  res.send(bytes);
});
applicationsRouter.get('/:id/cv', requireRole('applicant', 'executive', 'interviewer'), async (req, res) => {
  noQuery(params(req));
  const bytes = await applicationCv(req.user, req.params.id);
  res.set('Content-Type', 'application/pdf');
  res.set('Content-Disposition', 'inline; filename="cv.pdf"');
  res.send(bytes);
});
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
