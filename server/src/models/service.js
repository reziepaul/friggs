import mongoose from 'mongoose';

const serviceSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
  },
  environment: { type: String, enum: ['dev', 'staging', 'prod'], required: true },
  owner: { type: String, trim: true, default: 'Unassigned' },
  costSpikeThreshold: { type: Number, min: 0, default: 100 },
}, { timestamps: true });

serviceSchema.index({ name: 1, environment: 1 }, { unique: true, name: 'uniq_service_name_environment' });

export const Service = mongoose.models.Service || mongoose.model('Service', serviceSchema);
