import { AdCampaign, AdPlacement, Location, Setting } from '../models';
import { signServeToken } from './serveToken';
import { starterDestination } from './destination';

export const eligibleFilter = (now = new Date()) => ({
  status: 'active' as const,
  deletedAt: null,
  startDate: { $lte: now },
  $or: [{ endDate: null }, { endDate: { $gt: now } }],
});

export async function activeAds(location?: Location) {
  const [placements, campaigns, setting] = await Promise.all([
    AdPlacement.find().sort({ placementId: 1 }).lean(),
    AdCampaign.find(eligibleFilter()).sort({ priority: -1, createdAt: 1 }).lean(),
    Setting.findOne({ key: 'global' }).lean(),
  ]);

  return {
    rotationIntervalSeconds: setting?.rotationIntervalSeconds ?? 60,
    placements: placements.map((p) => {
      const enabled = p.status === 'active' && (!location || p.displayLocations.includes(location));
      const queue = enabled ? campaigns.filter((c) => c.positions.includes(p.placementId as never)) : [];
      // Stable sort: the assigned campaign moves to the front, the rest keep priority order.
      queue.sort((a, b) => Number(b.campaignId === p.assignedCampaignId) - Number(a.campaignId === p.assignedCampaignId));
      return {
        placementId: p.placementId,
        displayLocations: p.displayLocations,
        ads: queue.map((c) => ({
          campaignId: c.campaignId,
          title: c.title,
          description: c.description,
          imageUrl: c.imageUrl,
          destinationUrl: starterDestination(c.title, c.destinationUrl),
          endDate: c.endDate,
          token: signServeToken(c.campaignId, p.placementId),
        })),
      };
    }),
  };
}
