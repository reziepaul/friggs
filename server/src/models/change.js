import mongoose from 'mongoose';

export const CHANGE_SOURCES = ['github', 'docker', 'ci-cd', 'aws', 'shankh', 'manual'];
export const CHANGE_EVENT_TYPES = ['pr_merged', 'deploy', 'bugfix', 'infra', 'alert_resolved'];

const costEvidenceSchema = new mongoose.Schema({
  type: { type: String, enum: ['estimated', 'measured'], required: true },
  notes: { type: String, required: true, trim: true },
  evidenceUrl: { type: String, trim: true },
  observedFrom: Date,
  observedTo: Date,
}, { _id: false });

const changeSchema = new mongoose.Schema({
  serviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
  source: { type: String, enum: CHANGE_SOURCES, required: true },
  externalEventId: { type: String, required: true, trim: true },
  eventType: { type: String, enum: CHANGE_EVENT_TYPES, required: true },
  title: { type: String, required: true, trim: true },
  summary: { type: String, required: true, trim: true },
  documentation: { type: String, required: true, trim: true },
  author: { type: String, required: true, trim: true },
  referenceUrl: { type: String, trim: true },
  costDelta: { type: Number, default: null },
  costEvidence: { type: costEvidenceSchema, default: null },
  status: { type: String, enum: ['needs_review', 'reviewed', 'dismissed'], default: 'needs_review', required: true },
  reviewedAt: Date,
  simulated: { type: Boolean, default: false, required: true },
  occurredAt: { type: Date, required: true },
  version: { type: Number, default: 0, min: 0, required: true },
}, { timestamps: true, versionKey: false });

changeSchema.pre('validate', function validateCostEvidence() {
  if (this.costDelta !== null && this.costDelta !== undefined && !this.costEvidence) {
    this.invalidate('costEvidence', 'A cost value requires evidence notes');
  }
  if (this.costEvidence?.type === 'measured') {
    if (!this.costEvidence.evidenceUrl) this.invalidate('costEvidence.evidenceUrl', 'Measured cost requires an evidence URL');
    if (!this.costEvidence.observedFrom || !this.costEvidence.observedTo || this.costEvidence.observedFrom >= this.costEvidence.observedTo) {
      this.invalidate('costEvidence.observedTo', 'Measured cost requires valid ordered observation dates');
    }
  }
});

changeSchema.index({ source: 1, externalEventId: 1 }, { unique: true, name: 'uniq_change_source_external_event' });
changeSchema.index({ occurredAt: -1 }, { name: 'changes_recent' });
changeSchema.index({ serviceId: 1, occurredAt: -1 }, { name: 'changes_service_history' });

export const Change = mongoose.models.Change || mongoose.model('Change', changeSchema);
