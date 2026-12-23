import type { PipelineStage } from 'mongoose';
import { env } from '../config/env';
import { AdCampaign, AdClick, AdImpression } from '../models';
import { eligibleFilter } from './eligibility';

interface Counts {
  impressions: number;
  viewableImpressions: number;
  clicks: number; // valid only
  recordedClicks: number; // valid + duplicate + suspicious
}
const empty = (): Counts => ({ impressions: 0, viewableImpressions: 0, clicks: 0, recordedClicks: 0 });
const withCtr = (c: Counts) => ({ ...c, ctr: c.viewableImpressions ? c.clicks / c.viewableImpressions : null });

const day = { $dateToString: { format: '%Y-%m-%d', date: '$timestamp', timezone: env.ANALYTICS_TIMEZONE } };

function pipeline(from: Date, to: Date, sums: Record<string, unknown>): PipelineStage[] {
  return [
    { $match: { timestamp: { $gte: from, $lte: to } } },
    { $group: { _id: { campaignId: '$campaignId', placementId: '$placementId', day }, ...sums } },
  ];
}
const countIf = (cond: unknown) => ({ $sum: { $cond: [cond, 1, 0] } });

export async function analytics(from: Date, to: Date) {
  const [impressions, clicks, campaigns, totalCampaigns, activeCampaigns] = await Promise.all([
    AdImpression.aggregate(
      pipeline(from, to, { impressions: { $sum: 1 }, viewableImpressions: countIf({ $gte: ['$viewabilityRank', 3] }) })
    ),
    AdClick.aggregate(
      pipeline(from, to, { recordedClicks: { $sum: 1 }, clicks: countIf({ $eq: ['$validationStatus', 'valid'] }) })
    ),
    AdCampaign.find().select('campaignId title deletedAt').lean(),
    AdCampaign.countDocuments({ deletedAt: null }),
    AdCampaign.countDocuments(eligibleFilter()),
  ]);

  const totals = empty();
  const byCampaign = new Map<string, Counts>();
  const byPlacement = new Map<string, Counts>();
  const byDay = new Map<string, Counts>();

  for (const row of [...impressions, ...clicks]) {
    const bump = (map: Map<string, Counts>, key: string) => {
      if (!map.has(key)) map.set(key, empty());
      return map.get(key)!;
    };
    const targets = [
      totals,
      bump(byCampaign, row._id.campaignId),
      bump(byPlacement, row._id.placementId),
      bump(byDay, row._id.day),
    ];
    for (const t of targets) {
      for (const k of Object.keys(t) as (keyof Counts)[]) t[k] += row[k] ?? 0;
    }
  }

  const titles = new Map(campaigns.map((c) => [c.campaignId, c.deletedAt ? `${c.title} (deleted)` : c.title]));
  return {
    totals: { totalCampaigns, activeCampaigns, ...withCtr(totals) },
    byCampaign: [...byCampaign].map(([campaignId, c]) => ({ campaignId, title: titles.get(campaignId) ?? campaignId, ...withCtr(c) })),
    byPlacement: [...byPlacement].sort().map(([placementId, c]) => ({ placementId, ...withCtr(c) })),
    overTime: [...byDay].sort().map(([date, c]) => ({ date, ...withCtr(c) })),
  };
}
