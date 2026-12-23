import mongoose from 'mongoose';
import { AdCampaign, AdClick, AdImpression, AdminUser, AdPlacement, Setting } from '../models';
import { env } from './env';
import { safeDestination } from '../services/destination';

export const PLACEMENTS = [
  { placementId: 'position-01', placementName: 'Position 01' },
  { placementId: 'position-02', placementName: 'Position 02' },
] as const;

export async function connectDb(uri: string) {
  await mongoose.connect(uri);
  // Deduplication depends on the unique indexes, so build them before serving traffic.
  await Promise.all([AdClick.init(), AdImpression.init(), AdminUser.init(), AdPlacement.init(), Setting.init()]);
  await ensureDefaults();
}

export async function ensureDefaults() {
  for (const p of PLACEMENTS) {
    await AdPlacement.updateOne({ placementId: p.placementId }, { $setOnInsert: p }, { upsert: true });
  }
  await Setting.updateOne({ key: 'global' }, { $setOnInsert: { key: 'global' } }, { upsert: true });
  await createStarterAds();
}

async function createStarterAds() {
  for (const [index, rawUrl] of env.DEFAULT_AD_URLS.entries()) {
    const destinationUrl = safeDestination(rawUrl);
    if (!destinationUrl) {
      console.warn(`Ignoring invalid DEFAULT_AD_URLS entry ${index + 1}`);
      continue;
    }
    await AdCampaign.findOneAndUpdate(
      { title: `Starter ad ${index + 1}`, destinationUrl, deletedAt: null },
      {
        $setOnInsert: {
          title: `Starter ad ${index + 1}`,
          description: 'Discover this featured promotion.',
          imageUrl: env.DEFAULT_AD_IMAGE_URL,
          destinationUrl,
          status: 'active',
          startDate: new Date(),
          endDate: null,
          priority: 0,
          positions: ['position-01', 'position-02'],
          deletedAt: null,
        },
      },
      { upsert: true }
    );
  }
}
