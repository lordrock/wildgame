import { randomUUID } from 'crypto';
import { Schema, model, InferSchemaType } from 'mongoose';

export const PLACEMENT_IDS = ['position-01', 'position-02'] as const;
export type PlacementId = (typeof PLACEMENT_IDS)[number];

const schema = new Schema(
  {
    campaignId: { type: String, required: true, unique: true, default: () => `cmp_${randomUUID()}` },
    title: { type: String, required: true },
    description: { type: String, required: true },
    imageUrl: { type: String, required: true },
    destinationUrl: { type: String, required: true },
    status: { type: String, enum: ['active', 'inactive'], default: 'inactive' },
    startDate: { type: Date, required: true },
    endDate: { type: Date, default: null },
    priority: { type: Number, default: 0 },
    positions: { type: [{ type: String, enum: PLACEMENT_IDS }], required: true },
    // Soft delete keeps the analytics history of removed campaigns.
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export type Campaign = InferSchemaType<typeof schema>;
export const AdCampaign = model('AdCampaign', schema);
