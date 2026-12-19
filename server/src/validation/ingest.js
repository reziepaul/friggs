import { z } from 'zod';
import { CHANGE_EVENT_TYPES, CHANGE_SOURCES } from '../models/change.js';

export const ingestInputSchema = z.object({
  source: z.enum(CHANGE_SOURCES),
  externalEventId: z.string().trim().min(1),
  serviceName: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Service name must be a lowercase slug'),
  environment: z.enum(['dev', 'staging', 'prod']),
  eventType: z.enum(CHANGE_EVENT_TYPES),
  title: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  author: z.string().trim().min(1),
  occurredAt: z.coerce.date(),
  simulated: z.boolean().default(true),
}).strict();
