import { Schema, model } from 'mongoose';

export const LOCATIONS = ['menu', 'mission_select', 'gameplay'] as const;
export type Location = (typeof LOCATIONS)[number];

const schema = new Schema(
  {
    placementId: { type: String, required: true, unique: true },
    placementName: { type: String, required: true },
    // Shown first in this position's rotation when eligible.
    assignedCampaignId: { type: String, default: null },
    displayLocations: { type: [{ type: String, enum: LOCATIONS }], default: () => [...LOCATIONS] },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  },
  { timestamps: true }
);

export const AdPlacement = model('AdPlacement', schema);
