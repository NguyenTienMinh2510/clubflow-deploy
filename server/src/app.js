// createApp() builds the Express app without listening, so tests can listen on port 0.
import express from 'express';
import { interviewSetupRouter } from './routes/interviewSetup.js';
import { campaignsRouter } from './routes/campaigns.js';
import { errorHandler, notFoundHandler } from './errors.js';
import { authRouter } from './routes/auth.js';
import { notificationsRouter, resultsRouter } from './routes/results.js';
import { scheduleRouter } from './routes/schedule.js';
import { applicationsRouter } from './routes/applications.js';
import { assessmentsRouter } from './routes/assessments.js';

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
  app.use(errorHandler);
  return app;
}
