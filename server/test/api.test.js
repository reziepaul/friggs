import assert from 'node:assert/strict';
import 'dotenv/config';
import mongoose from 'mongoose';
import { after, before, test } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { Change } from '../src/models/change.js';
import { Service } from '../src/models/service.js';

const testUri = process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017/costlog_test?replicaSet=rs0';
const testDatabaseName = new URL(testUri).pathname.replace(/^\//, '').split('/')[0].split('?')[0];
assert.match(testDatabaseName, /(?:^|[_-])test$/i, 'MONGODB_TEST_URI must point to a database ending in _test or -test');

const app = createApp();
const sampleEvent = (overrides = {}) => ({
  source: 'github', externalEventId: 'evt-100', serviceName: 'billing-api', environment: 'dev',
  eventType: 'pr_merged', title: 'Reduce retry loop', summary: 'Merged retry backoff change',
  author: 'Rae', occurredAt: '2026-12-18T12:00:00.000Z', simulated: true, ...overrides,
});

before(async () => {
  await mongoose.connect(testUri);
  await Promise.all([Service.init(), Change.init()]);
  await Promise.all([Service.deleteMany({}), Change.deleteMany({})]);
});

after(async () => {
  if (mongoose.connection.readyState === 1) {
    await Promise.all([Service.deleteMany({}), Change.deleteMany({})]);
    await mongoose.disconnect();
  }
});

test('service endpoints create, list, validate, reject duplicates, and paginate history', async () => {
  const created = await request(app).post('/api/services').send({ name: 'billing-api', environment: 'dev' });
  assert.equal(created.status, 201);
  assert.equal(created.body.data.owner, 'Unassigned');
  assert.equal(created.body.data.costSpikeThreshold, 100);

  const invalid = await request(app).post('/api/services').send({ name: 'Not a slug!', environment: 'dev' });
  assert.equal(invalid.status, 400);
  assert.equal(invalid.body.error.code, 'invalid_input');

  const duplicate = await request(app).post('/api/services').send({ name: 'billing-api', environment: 'dev' });
  assert.equal(duplicate.status, 409);
  assert.equal(duplicate.body.error.code, 'duplicate_service');

  const listed = await request(app).get('/api/services?page=1&limit=10');
  assert.equal(listed.status, 200);
  assert.equal(listed.body.data.length, 1);

  await Change.create([1, 2, 3].map((n) => ({
    serviceId: created.body.data._id, source: 'manual', externalEventId: `history-${n}`,
    eventType: 'infra', title: `Change ${n}`, summary: `Summary ${n}`, documentation: `Doc ${n}`,
    author: 'Test', occurredAt: new Date(Date.UTC(2026, 0, n)), costDelta: null,
  })));
  const history = await request(app).get(`/api/services/${created.body.data._id}?page=2&limit=2`);
  assert.equal(history.status, 200);
  assert.equal(history.body.data.changes.length, 1);
  assert.equal(history.body.pagination.total, 3);

  const missing = await request(app).get(`/api/services/${new mongoose.Types.ObjectId()}`);
  assert.equal(missing.status, 404);
  assert.equal(missing.body.error.code, 'service_not_found');
});

test('ingest accepts a valid event and rejects invalid input', async () => {
  const accepted = await request(app).post('/api/ingest').send(sampleEvent());
  assert.equal(accepted.status, 201);
  assert.equal(accepted.body.data.status, 'needs_review');
  assert.equal(accepted.body.data.costDelta, null);
  assert.match(accepted.body.data.documentation, /Recorded pr_merged event from github/);

  const invalid = await request(app).post('/api/ingest').send(sampleEvent({ source: 'unknown' }));
  assert.equal(invalid.status, 400);
  assert.equal(invalid.body.error.code, 'invalid_input');
});

test('duplicate replay preserves all stored Change fields and does not create or move a Service', async () => {
  const first = await request(app).post('/api/ingest').send(sampleEvent({ externalEventId: 'immutable-1' }));
  assert.equal(first.status, 201);
  await Change.updateOne({ _id: first.body.data._id }, {
    $set: { title: 'Human edited title', summary: 'Human edited summary', documentation: 'Reviewed notes', status: 'reviewed', version: 7 },
  });
  const before = await Change.findById(first.body.data._id).lean();
  const servicesBefore = await Service.countDocuments();

  const replay = await request(app).post('/api/ingest').send(sampleEvent({
    externalEventId: 'immutable-1', serviceName: 'different-service', environment: 'prod',
    title: 'Replay title', summary: 'Replay summary', author: 'Different author',
  }));

  assert.equal(replay.status, 200);
  assert.equal(replay.body.result, 'duplicate_ignored');
  assert.deepEqual(replay.body.data, JSON.parse(JSON.stringify(before)));
  assert.equal(await Service.countDocuments(), servicesBefore);
  assert.equal(await Service.countDocuments({ name: 'different-service' }), 0);
});

test('concurrent replays create one Change after unique indexes are ready', async () => {
  const event = sampleEvent({ externalEventId: 'concurrent-1', serviceName: 'concurrent-api' });
  const responses = await Promise.all(Array.from({ length: 10 }, () => request(app).post('/api/ingest').send(event)));
  assert.equal(responses.filter((response) => response.status === 201).length, 1);
  assert.equal(responses.filter((response) => response.status === 200 && response.body.result === 'duplicate_ignored').length, 9);
  assert.equal(await Change.countDocuments({ source: event.source, externalEventId: event.externalEventId }), 1);
});

test('the same external event id is unique per source, not across sources', async () => {
  const event = sampleEvent({ externalEventId: 'cross-source-1', serviceName: 'shared-event-api' });
  const github = await request(app).post('/api/ingest').send(event);
  const docker = await request(app).post('/api/ingest').send({ ...event, source: 'docker' });
  assert.equal(github.status, 201);
  assert.equal(docker.status, 201);
});

test('competing replays leave no unused service and preserve services used by other events', async () => {
  const sharedEvent = sampleEvent({ externalEventId: 'shared-race', serviceName: 'race-left' });
  const post = (event) => request(app).post('/api/ingest').send(event);
  const [first, second, third, independent] = await Promise.all([
    post(sharedEvent),
    post({ ...sharedEvent, externalEventId: ' shared-race ', serviceName: 'race-right' }),
    post({ ...sharedEvent, serviceName: 'race-unused' }),
    post({ ...sharedEvent, externalEventId: 'independent-race', serviceName: 'race-right' }),
  ]);

  assert.deepEqual([first.status, second.status, third.status].sort(), [200, 200, 201]);
  assert.equal(independent.status, 201);
  const winner = [first, second, third].find((response) => response.status === 201);
  for (const response of [first, second, third].filter((response) => response.status === 200)) {
    assert.equal(response.body.result, 'duplicate_ignored');
    assert.equal(response.body.data._id, winner.body.data._id);
  }

  const services = await Service.find({ name: { $in: ['race-left', 'race-right', 'race-unused'] } }).lean();
  const serviceIds = new Set(services.map((service) => String(service._id)));
  assert.deepEqual(serviceIds, new Set([winner.body.data.serviceId, independent.body.data.serviceId]));
  assert.equal(services.find((service) => String(service._id) === independent.body.data.serviceId)?.name, 'race-right');
  assert.equal(await Change.countDocuments({ source: sharedEvent.source, externalEventId: 'shared-race' }), 1);
});
