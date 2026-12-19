import { Change } from '../models/change.js';
import { Service } from '../models/service.js';
import { paginationSchema, serviceIdSchema, serviceInputSchema } from '../validation/service.js';

function parseOrThrow(schema, value) {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    const error = new Error('Request input is invalid');
    error.name = 'ZodError';
    error.issues = parsed.error.issues;
    throw error;
  }
  return parsed.data;
}

export async function createService(request, response, next) {
  try {
    const input = parseOrThrow(serviceInputSchema, request.body);
    const service = await Service.create(input);
    response.status(201).json({ data: service });
  } catch (error) { next(error); }
}

export async function listServices(request, response, next) {
  try {
    const { page, limit } = parseOrThrow(paginationSchema, request.query);
    const [items, total] = await Promise.all([
      Service.find().sort({ name: 1, environment: 1 }).skip((page - 1) * limit).limit(limit).lean(),
      Service.countDocuments(),
    ]);
    response.json({ data: items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
}

export async function getService(request, response, next) {
  try {
    const id = parseOrThrow(serviceIdSchema, request.params.id);
    const { page, limit } = parseOrThrow(paginationSchema, request.query);
    const service = await Service.findById(id).lean();
    if (!service) return response.status(404).json({ error: { code: 'service_not_found', message: 'Service not found' } });

    const filter = { serviceId: service._id };
    const [changes, total] = await Promise.all([
      Change.find(filter).sort({ occurredAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Change.countDocuments(filter),
    ]);
    response.json({ data: { ...service, changes }, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
}
