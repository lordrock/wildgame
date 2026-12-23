import { randomUUID } from 'crypto';
import { Schema, model } from 'mongoose';

export const STAGES = ['rendered', 'visible', 'viewable'] as const;
export type Stage = (typeof STAGES)[number];

const schema = new Schema({
  impressionId: { type: String, required: true, unique: true, default: () => `imp_${randomUUID()}` },
  campaignId: { type: String, required: true },
  placementId: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
  // 1 rendered, 2 visible, 3 viewable. Stored as a number so it only ever moves up.
  viewabilityRank: { type: Number, required: true },
  dedupeKey: { type: String, required: true, unique: true },
});
schema.index({ timestamp: 1, campaignId: 1 });
schema.virtual('viewabilityStatus').get(function () {
  return STAGES[this.viewabilityRank - 1];
});

export const AdImpression = model('AdImpression', schema);
