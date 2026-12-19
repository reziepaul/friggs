import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { env } from './config/env.js';
import { connectDatabase } from './config/database.js';
import { createApp } from './app.js';
import { demoAuth } from './demoAuth.js';

const password = process.env.COSTLOG_DEMO_PASSWORD;
if (!password || password.length < 24) {
  throw new Error('Set COSTLOG_DEMO_PASSWORD to a random password of at least 24 characters.');
}

const clientDirectory = fileURLToPath(new URL('../../client/dist/', import.meta.url));
const clientIndex = fileURLToPath(new URL('../../client/dist/index.html', import.meta.url));
const app = express();

app.disable('x-powered-by');
app.use(demoAuth(password, { secure: process.env.NODE_ENV === 'production' }));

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
