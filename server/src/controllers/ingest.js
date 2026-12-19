import { Change } from '../models/change.js';
import { Service } from '../models/service.js';
import { ingestInputSchema } from '../validation/ingest.js';

const eventIndexName = 'uniq_change_source_external_event';

function isDuplicateOn(error, indexName, keyPattern) {
  if (error.code !== 11000) return false;
  if (error.message?.includes(indexName)) return true;
  return Object.entries(keyPattern).every(([key, value]) => error.keyPattern?.[key] === value);
}

async function findOrCreateService(name, environment) {
  const filter = { name, environment };
  const existing = await Service.findOne(filter);
  if (existing) return { service: existing, created: false };

  try {
    const service = await Service.create(filter);
    return { service, created: true };
  } catch (error) {
    if (!isDuplicateOn(error, 'uniq_service_name_environment', { name: 1, environment: 1 })) throw error;
    const service = await Service.findOne(filter);
    if (!service) throw error;
    return { service, created: false };
  }
}

async function removeUnusedCreatedService(service, created) {
  if (!created) return;
  const inUse = await Change.exists({ serviceId: service._id });
  if (!inUse) await Service.deleteOne({ _id: service._id });
}

export async function ingestEvent(request, response, next) {
  let newService;
  try {
    const parsed = ingestInputSchema.safeParse(request.body);
    if (!parsed.success) {
      const error = new Error('Request input is invalid');
      error.name = 'ZodError';
      error.issues = parsed.error.issues;
      throw error;
    }

    const event = parsed.data;
    const identity = { source: event.source, externalEventId: event.externalEventId };
    const existing = await Change.findOne(identity).lean();
    if (existing) return response.status(200).json({ result: 'duplicate_ignored', data: existing });

    newService = await findOrCreateService(event.serviceName, event.environment);
    const documentation = [
      `Recorded ${event.eventType} event from ${event.source}.`,
      `Service: ${event.serviceName} (${event.environment}).`,
      `External event: ${event.externalEventId}.`,
      event.summary,
    ].join('\n');

    const change = await Change.create({
      serviceId: newService.service._id,
      source: event.source,
      externalEventId: event.externalEventId,
      eventType: event.eventType,
      title: event.title,
      summary: event.summary,
      documentation,
      author: event.author,
      status: 'needs_review',
      simulated: event.simulated,
      occurredAt: event.occurredAt,
      costDelta: null,
      costEvidence: null,
    });

    return response.status(201).json({ result: 'created', data: change });
  } catch (error) {
    if (isDuplicateOn(error, eventIndexName, { source: 1, externalEventId: 1 })) {
      try {
        await removeUnusedCreatedService(newService?.service, newService?.created);
        const existing = await Change.findOne({ source: request.body.source, externalEventId: request.body.externalEventId }).lean();
        if (existing) return response.status(200).json({ result: 'duplicate_ignored', data: existing });
      } catch (cleanupError) { return next(cleanupError); }
    }
    return next(error);
  }
}
