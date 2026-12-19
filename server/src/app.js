import cors from 'cors';
import express from 'express';
import { databaseHealth } from './config/database.js';
import servicesRouter from './routes/services.js';
import ingestRouter from './routes/ingest.js';
import { errorHandler } from './middleware/errors.js';
import changesRouter from './routes/changes.js';
import reportsRouter from './routes/reports.js';

export function createApp({ getDatabaseHealth = databaseHealth } = {}) {
  const app = express();

  app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
  app.use(express.json());

  app.get('/api/health', (_request, response) => {
    const database = getDatabaseHealth();
    response.status(database.connected ? 200 : 503).json({ status: 'ok', process: 'healthy', database });
  });

  app.use('/api/services', servicesRouter);
  app.use('/api/ingest', ingestRouter);
  app.use('/api/changes', changesRouter);
  app.use('/api/reports', reportsRouter);
  app.use(errorHandler);

  return app;
}

export default createApp();
