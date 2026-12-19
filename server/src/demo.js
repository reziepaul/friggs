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
} catch (error) {
  const kind = error?.name;
  const authFailure = /authentication failed|bad auth|auth failed|unable to authenticate/i.test(error?.message ?? '');
  const detail = kind === 'MongoParseError' || kind === 'MongoInvalidArgumentError'
    ? 'Invalid MONGODB_URI format.'
    : authFailure || (kind === 'MongoServerError' && error?.code === 18)
      ? 'MongoDB authentication failed. Check the database user and password.'
      : kind === 'MongooseServerSelectionError' || kind === 'MongoServerSelectionError'
        ? 'MongoDB server selection failed. Check Atlas network access and credentials.'
        : kind === 'MongoServerError' && error?.code === 13
          ? 'MongoDB denied access. Check database user permissions.'
          : 'Database connection or index initialization failed.';
  const safeKind = ['MongoParseError', 'MongoInvalidArgumentError', 'MongoServerError', 'MongooseError', 'MongooseServerSelectionError', 'MongoServerSelectionError'].includes(kind) ? kind : 'OtherError';
  const safeCode = Number.isSafeInteger(error?.code) ? error.code : 'none';
  console.error(`Unable to start the CostLog demo. ${detail} (${safeKind}, code ${safeCode})`);
  process.exitCode = 1;
}
