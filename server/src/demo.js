import 'dotenv/config';
import { timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { env } from './config/env.js';
import { connectDatabase } from './config/database.js';
import { createApp } from './app.js';

const password = process.env.COSTLOG_DEMO_PASSWORD;
if (!password || password.length < 24) {
  throw new Error('Set COSTLOG_DEMO_PASSWORD to a random password of at least 24 characters.');
}

const expected = Buffer.from(`reviewer:${password}`, 'utf8');
const clientDirectory = fileURLToPath(new URL('../../client/dist/', import.meta.url));
const clientIndex = fileURLToPath(new URL('../../client/dist/index.html', import.meta.url));
const app = express();

app.disable('x-powered-by');
app.use((request, response, next) => {
  response.set('Cache-Control', 'private, no-store');
  const match = /^Basic ([A-Za-z0-9+/]+={0,2})$/i.exec(request.get('Authorization') ?? '');
  const provided = match ? Buffer.from(match[1], 'base64') : Buffer.alloc(0);
  if (provided.length === expected.length && timingSafeEqual(provided, expected)) return next();

  response.set('WWW-Authenticate', 'Basic realm="CostLog demo", charset="UTF-8"');
  return response.status(401).send('CostLog demo credentials required.');
});

app.use(createApp());
app.use(express.static(clientDirectory, { index: false, cacheControl: false }));
app.get('*', (request, response) => {
  if (request.path === '/api' || request.path.startsWith('/api/')) return response.sendStatus(404);
  return response.sendFile(clientIndex);
});

try {
  await connectDatabase(env.MONGODB_URI);
  app.listen(env.PORT, '0.0.0.0', () => console.log(`CostLog demo listening on port ${env.PORT}`));
} catch {
  console.error('Unable to start the CostLog demo. Check the database connection and deployment settings.');
  process.exitCode = 1;
}
