import { z } from 'zod';

export const changeSearchSchema = z.object({
  q: z.string().trim().max(120).optional(),
  serviceId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  environment: z.enum(['dev', 'staging', 'prod']).optional(),
  status: z.enum(['needs_review', 'reviewed', 'dismissed']).optional(),
  source: z.enum(['github', 'docker', 'ci-cd', 'aws', 'shankh', 'manual']).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}).strict().superRefine((query, ctx) => {
  if (query.from && query.to && query.from > query.to) ctx.addIssue({ code: 'custom', path: ['to'], message: 'to must be on or after from' });
});

export const reportRangeSchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  days: z.coerce.number().int().min(1).max(90).default(7),
}).strict().superRefine((range, ctx) => {
  if (range.from && range.to && range.from > range.to) ctx.addIssue({ code: 'custom', path: ['to'], message: 'to must be on or after from' });
});
