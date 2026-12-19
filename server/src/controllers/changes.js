import mongoose from 'mongoose';
import { Change } from '../models/change.js';
import { Service } from '../models/service.js';
import { reviewInputSchema } from '../validation/change.js';
import { changeSearchSchema } from '../validation/query.js';

function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    const error = new Error('Request input is invalid');
    error.name = 'ZodError';
    error.issues = result.error.issues;
    throw error;
  }
  return result.data;
}

function escapedRegex(value) { return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

export async function reviewChange(request, response, next) {
  try {
    if (!mongoose.isValidObjectId(request.params.id)) return response.status(400).json({ error: { code: 'invalid_input', message: 'Invalid change id' } });
    const review = parse(reviewInputSchema, request.body);
    const updated = await Change.findOneAndUpdate(
      { _id: request.params.id, version: review.version, status: 'needs_review' },
      { $set: { costDelta: review.costDelta, costEvidence: review.costEvidence ?? null, status: 'reviewed', reviewedAt: new Date() }, $inc: { version: 1 } },
      { new: true, runValidators: true },
    ).populate('serviceId', 'name environment owner');
    if (updated) return response.json({ data: updated });
    const current = await Change.findById(request.params.id).select('_id version status').lean();
    if (!current) return response.status(404).json({ error: { code: 'change_not_found', message: 'Change not found' } });
    return response.status(409).json({ error: { code: 'stale_version', message: 'Change has already changed; reload before reviewing', currentVersion: current.version } });
  } catch (error) { return next(error); }
}

export async function listChanges(request, response, next) {
  try {
    const query = parse(changeSearchSchema, request.query);
    const filter = {};
    if (query.serviceId) filter.serviceId = query.serviceId;
    if (query.status) filter.status = query.status;
    if (query.source) filter.source = query.source;
    if (query.from || query.to) filter.occurredAt = { ...(query.from && { $gte: query.from }), ...(query.to && { $lte: query.to }) };
    if (query.q) {
      const pattern = new RegExp(escapedRegex(query.q), 'i');
      filter.$or = [{ title: pattern }, { summary: pattern }, { author: pattern }, { documentation: pattern }];
    }
    if (query.environment) {
      const services = await Service.find({ environment: query.environment }).distinct('_id');
      filter.serviceId = { $in: services };
    }
    const [items, total] = await Promise.all([
      Change.find(filter).sort({ occurredAt: -1, _id: -1 }).skip((query.page - 1) * query.limit).limit(query.limit).populate('serviceId', 'name environment owner').lean(),
      Change.countDocuments(filter),
    ]);
    return response.json({ data: items, pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) } });
  } catch (error) { return next(error); }
}

export async function getChange(request, response, next) {
  try {
    if (!mongoose.isValidObjectId(request.params.id)) return response.status(400).json({ error: { code: 'invalid_input', message: 'Invalid change id' } });
    const change = await Change.findById(request.params.id).populate('serviceId', 'name environment owner').lean();
    if (!change) return response.status(404).json({ error: { code: 'change_not_found', message: 'Change not found' } });
    return response.json({ data: change });
  } catch (error) { return next(error); }
}
