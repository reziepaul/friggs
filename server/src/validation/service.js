import { z } from 'zod';

export const serviceInputSchema = z.object({
  name: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Name must be a lowercase slug'),
  environment: z.enum(['dev', 'staging', 'prod']),
  owner: z.string().trim().min(1).default('Unassigned'),
  costSpikeThreshold: z.coerce.number().min(0).default(100),
}).strict();

export const serviceIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid service id');
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}).strict();
