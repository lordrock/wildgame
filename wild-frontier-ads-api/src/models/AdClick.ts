import { randomUUID } from 'crypto';
import { Schema, model } from 'mongoose';

const schema = new Schema({
  clickId: { type: String, required: true, unique: true, default: () => `clk_${randomUUID()}` },
  campaignId: { type: String, required: true },
  placementId: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
  validationStatus: { type: String, enum: ['valid', 'duplicate', 'suspicious'], required: true },
  ipHash: { type: String, required: true },
  // Present only on valid clicks; the unique index makes deduplication race-free.
  validKey: { type: String },
});
schema.index({ validKey: 1 }, { unique: true, sparse: true });
schema.index({ ipHash: 1, timestamp: 1 });
schema.index({ timestamp: 1, campaignId: 1 });

export const AdClick = model('AdClick', schema);
