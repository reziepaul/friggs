import { z } from 'zod';
import { CHANGE_EVENT_TYPES, CHANGE_SOURCES } from '../models/change.js';

const evidenceSchema = z.object({
  type: z.enum(['estimated', 'measured']),
  notes: z.string().trim().min(1),
  evidenceUrl: z.string().url().optional(),
  observedFrom: z.coerce.date().optional(),
  observedTo: z.coerce.date().optional(),
}).superRefine((evidence, ctx) => {
  if (evidence.type === 'measured') {
    if (!evidence.evidenceUrl) ctx.addIssue({ code: 'custom', path: ['evidenceUrl'], message: 'Measured cost requires an evidence URL' });
    if (!evidence.observedFrom || !evidence.observedTo) ctx.addIssue({ code: 'custom', path: ['observedFrom'], message: 'Measured cost requires observation dates' });
    else if (evidence.observedFrom >= evidence.observedTo) ctx.addIssue({ code: 'custom', path: ['observedTo'], message: 'Observation dates must be ordered' });
  }
});

export const changeInputSchema = z.object({
  serviceId: z.string().regex(/^[a-f\d]{24}$/i),
  source: z.enum(CHANGE_SOURCES),
  externalEventId: z.string().trim().min(1),
  eventType: z.enum(CHANGE_EVENT_TYPES),
  title: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  author: z.string().trim().min(1),
  referenceUrl: z.string().url().optional(),
  costDelta: z.number().nullable().default(null),
  costEvidence: evidenceSchema.nullable().optional(),
  status: z.enum(['needs_review', 'reviewed', 'dismissed']).default('needs_review'),
  simulated: z.boolean().default(false),
  occurredAt: z.coerce.date(),
  version: z.number().int().min(0).default(0),
}).strict().superRefine((change, ctx) => {
  if (change.costDelta !== null && !change.costEvidence) {
    ctx.addIssue({ code: 'custom', path: ['costEvidence'], message: 'A cost value requires evidence notes' });
  }
});

export const reviewInputSchema = z.object({
  version: z.number().int().min(0),
  costDelta: z.number().nullable(),
  costEvidence: evidenceSchema.nullable().optional(),
}).strict().superRefine((review, ctx) => {
  if (review.costDelta !== null && !review.costEvidence) {
    ctx.addIssue({ code: 'custom', path: ['costEvidence'], message: 'Recorded cost impact requires evidence notes' });
  }
});
