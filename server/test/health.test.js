import assert from 'node:assert/strict';
import { test } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';

const connectionUri = 'mongodb://user:secret@localhost:27017/costlog';

function appWithConnectionState(connected) {
  return createApp({
    getDatabaseHealth: () => ({
      connected,
      state: connected ? 'connected' : 'disconnected',
    }),
  });
}

test('health reports process and connected database state without exposing the URI', async () => {
  const response = await request(appWithConnectionState(true)).get('/api/health');

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, {
    status: 'ok',
    process: 'healthy',
    database: { connected: true, state: 'connected' },
  });
  assert.doesNotMatch(response.text, /mongodb:\/\/user:secret@localhost:27017\/costlog/);
});

test('health reports process and disconnected database state without exposing the URI', async () => {
  const response = await request(appWithConnectionState(false)).get('/api/health');

  assert.equal(response.status, 503);
  assert.deepEqual(response.body, {
    status: 'ok',
    process: 'healthy',
    database: { connected: false, state: 'disconnected' },
  });
  assert.doesNotMatch(response.text, /mongodb:\/\/user:secret@localhost:27017\/costlog/);
});
