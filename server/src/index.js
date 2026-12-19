import 'dotenv/config';
import { env } from './config/env.js';
import { connectDatabase } from './config/database.js';
import { createApp } from './app.js';

try {
  await connectDatabase(env.MONGODB_URI);
  createApp().listen(env.PORT, () => console.log(`CostLog API listening on port ${env.PORT}`));
} catch (error) {
  console.error('Unable to start CostLog API; check database availability and MONGODB_URI.');
  if (env.NODE_ENV !== 'production') console.error(error.message);
  process.exitCode = 1;
}
