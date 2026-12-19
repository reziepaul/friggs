import 'dotenv/config';
import mongoose from 'mongoose';
import { Change } from '../src/models/change.js';
import { Service } from '../src/models/service.js';

if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI to a dedicated demo database before seeding.');
const databaseName = new URL(process.env.MONGODB_URI).pathname.replace(/^\//, '').split('/')[0].split('?')[0];
if (!/(?:^|[_-])demo$/i.test(databaseName)) {
  throw new Error('Demo seed is limited to a database name ending in _demo or -demo; no data was changed.');
}

const eventRows = [
  { source: 'manual', externalEventId: 'costlog-demo-reviewed-001', eventType: 'infra', title: 'Cache policy adjustment', summary: 'Demo recorded estimate for reduced cache churn.', author: 'Demo seed', costDelta: -185, costEvidence: { type: 'estimated', notes: 'Illustrative engineer estimate for the demo only.' }, status: 'reviewed', reviewedAt: new Date(), dayOffset: 2 },
  { source: 'manual', externalEventId: 'costlog-demo-review-001', eventType: 'deploy', title: 'Queue worker tuning', summary: 'Demo event awaiting impact review.', author: 'Demo seed', costDelta: null, costEvidence: null, status: 'needs_review', dayOffset: 1 },
  { source: 'manual', externalEventId: 'costlog-demo-increase-001', eventType: 'infra', title: 'Additional replica capacity', summary: 'Illustrative measured increase for threshold demonstration.', author: 'Demo seed', costDelta: 135, costEvidence: { type: 'estimated', notes: 'Illustrative estimate; not billing data.' }, status: 'reviewed', reviewedAt: new Date(), dayOffset: 3 },
];

try {
  await mongoose.connect(process.env.MONGODB_URI);
  await Promise.all([Service.init(), Change.init()]);
  const service = await Service.findOneAndUpdate(
    { name: 'demo-api', environment: 'dev' },
    { $setOnInsert: { owner: 'Demo team', costSpikeThreshold: 100 } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  for (const row of eventRows) {
    const { dayOffset, ...data } = row;
    const occurredAt = new Date(Date.now() - dayOffset * 24 * 60 * 60 * 1000);
    await Change.findOneAndUpdate(
      { source: data.source, externalEventId: data.externalEventId },
      { $setOnInsert: { ...data, serviceId: service._id, documentation: `Recorded demo ${data.eventType} event.\nService: demo-api (dev).\n${data.summary}`, simulated: true, occurredAt } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }
  console.log('Demo records ensured in the dedicated demo database; existing records were left unchanged.');
} finally {
  await mongoose.disconnect();
}
