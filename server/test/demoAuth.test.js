import assert from 'node:assert/strict';
import { test } from 'node:test';
import express from 'express';
import request from 'supertest';
import { demoAuth } from '../src/demoAuth.js';

const password = 'test-only-password-with-24-characters';
function app() {
  const server = express();
  server.use(demoAuth(password, { secure: false }));
  server.get('/', (_req, res) => res.send('demo'));
  server.get('/api/health', (_req, res) => res.json({ ok: true }));
  return server;
}
const login = (server, supplied = password) => request(server).post('/login')
  .set('Origin', 'http://localhost').set('Host', 'localhost')
  .type('form').send({ username: 'reviewer', password: supplied });

test('demo protects pages and API and accepts a valid sign-in', async () => {
  const server = app();
  assert.equal((await request(server).get('/')).headers.location, '/login');
  assert.equal((await request(server).get('/api/health')).status, 401);
  assert.match((await request(server).get('/login')).text, /Sign in/);
  assert.equal((await login(server, 'wrong')).status, 401);
  const result = await login(server);
  assert.equal(result.status, 303);
  const cookie = result.headers['set-cookie'][0].split(';')[0];
  assert.match(result.headers['set-cookie'][0], /HttpOnly/);
  assert.match(result.headers['set-cookie'][0], /SameSite=Strict/);
  assert.equal((await request(server).get('/api/health').set('Cookie', cookie)).status, 200);
  assert.equal((await request(server).get('/').set('Cookie', `${cookie}a`)).headers.location, '/login');
});

test('cross-origin sign-in is rejected', async () => {
  assert.equal((await request(app()).post('/login').set('Origin', 'https://other.example')
    .type('form').send({ username: 'reviewer', password })).status, 403);
});
