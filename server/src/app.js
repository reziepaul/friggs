import cors from 'cors';
import express from 'express';
import { databaseHealth } from './config/database.js';

export function createApp({ getDatabaseHealth = databaseHealth } = {}) {
  const app = express();

  app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
  app.use(express.json());

  app.get('/api/health', (_request, response) => {
    const database = getDatabaseHealth();
    response.status(database.connected ? 200 : 503).json({ status: 'ok', process: 'healthy', database });
  });

  return app;
}

export default createApp();
