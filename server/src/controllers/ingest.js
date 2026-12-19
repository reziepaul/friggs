import mongoose from 'mongoose';
import { Change } from '../models/change.js';
import { Service } from '../models/service.js';
import { ingestInputSchema } from '../validation/ingest.js';

function isDuplicateOn(error, indexName, keyPattern) {
  if (error.code !== 11000) return false;
  if (error.keyPattern) {
    return Object.keys(error.keyPattern).length === Object.keys(keyPattern).length
      && Object.entries(keyPattern).every(([key, value]) => error.keyPattern[key] === value);
  }
  return error.message?.match(/index: ([^ ]+)/)?.[1] === indexName;
}

async function recordEvent(event) {
  const identity = { source: event.source, externalEventId: event.externalEventId };
  const serviceIdentity = { name: event.serviceName, environment: event.environment };
  const documentation = [
    `Recorded ${event.eventType} event from ${event.source}.`,
    `Service: ${event.serviceName} (${event.environment}).`,
    `External event: ${event.externalEventId}.`,
    event.summary,
  ].join('\n');

  // A competing service upsert can surface as a duplicate key error instead of a retryable write conflict.
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await mongoose.connection.transaction(async (session) => {
        const existing = await Change.findOne(identity).session(session).lean();
        if (existing) return { created: false, change: existing };

        const now = new Date();
        const service = await Service.findOneAndUpdate(
          serviceIdentity,
          { $setOnInsert: { ...serviceIdentity, createdAt: now, updatedAt: now } },
          { session, upsert: true, returnDocument: 'after', timestamps: false },
        );
        const change = await new Change({
          ...identity,
          serviceId: service._id,
          eventType: event.eventType,
          title: event.title,
          summary: event.summary,
          documentation,
          author: event.author,
          simulated: event.simulated,
          occurredAt: event.occurredAt,
        }).save({ session });

        return { created: true, change };
      });
    } catch (error) {
      if (isDuplicateOn(error, 'uniq_change_source_external_event', { source: 1, externalEventId: 1 })) {
        const existing = await Change.findOne(identity).lean();
        if (existing) return { created: false, change: existing };
      }
      if (attempt < 2 && isDuplicateOn(error, 'uniq_service_name_environment', { name: 1, environment: 1 })) {
        continue;
      }
      throw error;
    }
  }
}

export async function ingestEvent(request, response, next) {
  try {
    const event = ingestInputSchema.parse(request.body);
    const { created, change } = await recordEvent(event);
    return response.status(created ? 201 : 200).json({
      result: created ? 'created' : 'duplicate_ignored',
      data: change,
    });
  } catch (error) {
    return next(error);
  }
}
