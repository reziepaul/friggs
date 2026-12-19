import { Change } from '../models/change.js';
import { reportRangeSchema } from '../validation/query.js';

function parseRange(request, schema = reportRangeSchema) {
  const result = schema.safeParse(request.query);
  if (!result.success) {
    const error = new Error('Request input is invalid');
    error.name = 'ZodError';
    error.issues = result.error.issues;
    throw error;
  }
  return result.data;
}

function rangeFilter(from, to) {
  return { occurredAt: { $gte: from, $lte: to } };
}

export async function getOverview(request, response, next) {
  try {
    const range = parseRange(request);
    const to = range.to ?? new Date();
    const from = range.from ?? new Date(to.getTime() - 30 * 24 * 60 * 60 * 1000);
    const filter = rangeFilter(from, to);
    const [summary] = await Change.aggregate([
      { $match: filter },
      { $group: {
        _id: null,
        changeCount: { $sum: 1 },
        unknownCount: { $sum: { $cond: [{ $eq: ['$costDelta', null] }, 1, 0] } },
        knownCount: { $sum: { $cond: [{ $ne: ['$costDelta', null] }, 1, 0] } },
        recordedNet: { $sum: { $ifNull: ['$costDelta', 0] } },
        increases: { $sum: { $cond: [{ $gt: ['$costDelta', 0] }, '$costDelta', 0] } },
        savings: { $sum: { $cond: [{ $lt: ['$costDelta', 0] }, { $abs: '$costDelta' }, 0] } },
        estimatedCount: { $sum: { $cond: [{ $eq: ['$costEvidence.type', 'estimated'] }, 1, 0] } },
        measuredCount: { $sum: { $cond: [{ $eq: ['$costEvidence.type', 'measured'] }, 1, 0] } },
      } },
    ]);
    const spikes = await Change.aggregate([
      { $match: { ...filter, costDelta: { $gt: 0 } } },
      { $lookup: { from: 'services', localField: 'serviceId', foreignField: '_id', as: 'service' } },
      { $unwind: '$service' },
      { $match: { $expr: { $gte: ['$costDelta', '$service.costSpikeThreshold'] } } },
      { $sort: { occurredAt: -1 } },
      { $project: { source: 1, title: 1, occurredAt: 1, costDelta: 1, costEvidence: 1, service: { _id: 1, name: 1, environment: 1, costSpikeThreshold: 1 } } },
    ]);
    return response.json({
      data: {
        period: { from, to },
        changeCount: summary?.changeCount ?? 0,
        unknownCount: summary?.unknownCount ?? 0,
        knownCount: summary?.knownCount ?? 0,
        recordedNet: summary?.recordedNet ?? 0,
        increases: summary?.increases ?? 0,
        savings: summary?.savings ?? 0,
        estimatedCount: summary?.estimatedCount ?? 0,
        measuredCount: summary?.measuredCount ?? 0,
        spikes,
        basis: 'Engineer-supplied recorded estimates and measurements; not cloud billing and not proof of causation.',
      },
    });
  } catch (error) { return next(error); }
}

export async function getDigest(request, response, next) {
  try {
    const range = parseRange(request);
    const to = range.to ?? new Date();
    const from = range.from ?? new Date(to.getTime() - range.days * 24 * 60 * 60 * 1000);
    const changes = await Change.find(rangeFilter(from, to))
      .sort({ occurredAt: -1, _id: -1 }).populate('serviceId', 'name environment').lean();
    const known = changes.filter((change) => change.costDelta !== null && change.costDelta !== undefined);
    const increases = known.filter((change) => change.costDelta > 0).reduce((sum, change) => sum + change.costDelta, 0);
    const savings = known.filter((change) => change.costDelta < 0).reduce((sum, change) => sum + Math.abs(change.costDelta), 0);
    const lines = [
      '# CostLog recorded-impact digest',
      '',
      `Period: ${from.toISOString()} through ${to.toISOString()}`,
      '',
      `- Changes recorded: ${changes.length}`,
      `- Known impact entries: ${known.length}`,
      `- Unknown impact entries: ${changes.length - known.length}`,
      `- Recorded increases: ${increases}`,
      `- Recorded savings: ${savings}`,
      '',
      'These are engineer-supplied estimates or measurements, not cloud bills and not evidence of causation.',
      '',
      '## Changes',
    ];
    for (const change of changes) {
      const service = change.serviceId ? `${change.serviceId.name} (${change.serviceId.environment})` : 'Unknown service';
      const impact = change.costDelta == null ? 'Impact unknown' : `${change.costDelta > 0 ? '+' : ''}${change.costDelta}`;
      const basis = change.costEvidence?.type ? `; ${change.costEvidence.type}` : '';
      lines.push(`- ${change.occurredAt.toISOString()} — **${change.title}** — ${service} — ${impact}${basis}`);
    }
    return response.type('text/markdown').send(`${lines.join('\n')}\n`);
  } catch (error) { return next(error); }
}
