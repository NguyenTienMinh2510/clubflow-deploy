// createApp() builds the Express app without listening, so tests can listen on port 0.
import express from 'express';
import { join, resolve } from 'node:path';
import { serverRoot } from './config.js';
import { interviewSetupRouter } from './routes/interviewSetup.js';
import { campaignsRouter } from './routes/campaigns.js';
import { errorHandler, notFound, notFoundHandler } from './errors.js';
import { authRouter } from './routes/auth.js';
import { notificationsRouter, resultsRouter } from './routes/results.js';
import { scheduleRouter } from './routes/schedule.js';
import { applicationsRouter } from './routes/applications.js';
import { assessmentsRouter } from './routes/assessments.js';

const clientDist = resolve(serverRoot, '..', 'client', 'dist');

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  // This resource authenticates/authorizes before its JSON or multipart parsing.
  app.use('/api/applications', applicationsRouter);
  app.use('/api/interviews', assessmentsRouter);
  app.use(express.json({ limit: '100kb' }));

  // Resource routers are mounted here, one per docs/api file (01-auth … 07-results).
  app.use('/api/auth', authRouter);
  app.use('/api/campaigns', scheduleRouter);
  app.use('/api/campaigns', resultsRouter);
  app.use('/api/notifications', notificationsRouter);

  app.use('/api', campaignsRouter);
  app.use('/api', interviewSetupRouter);
  app.use('/api', notFoundHandler);
  // In production one process serves the built client too, so /api stays on the same origin.
  // Any other path is a client route and gets index.html; without a build it is a 404.
  app.use(express.static(clientDist));
  app.get('/{*path}', (_req, res, next) =>
    res.sendFile(join(clientDist, 'index.html'), (err) => err && next(res.headersSent ? err : notFound())),
  );
  app.use(errorHandler);
  return app;
}
