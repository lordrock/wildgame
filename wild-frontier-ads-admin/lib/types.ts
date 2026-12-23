export const POSITIONS = [
  { id: 'position-01', name: 'Position 01' },
  { id: 'position-02', name: 'Position 02' },
] as const;

export const LOCATIONS = [
  { id: 'menu', name: 'Main menu' },
  { id: 'mission_select', name: 'Mission selection' },
  { id: 'gameplay', name: 'Gameplay' },
] as const;

export interface Campaign {
  campaignId: string;
  title: string;
  description: string;
  imageUrl: string;
  destinationUrl: string;
  status: 'active' | 'inactive';
  startDate: string;
  endDate: string | null;
  priority: number;
  positions: string[];
}

export interface Placement {
  placementId: string;
  placementName: string;
  assignedCampaignId: string | null;
  displayLocations: string[];
  status: 'active' | 'inactive';
}

export interface Counts {
  impressions: number;
  viewableImpressions: number;
  clicks: number;
  recordedClicks: number;
  ctr: number | null;
}

export interface Analytics {
  totals: Counts & { totalCampaigns: number; activeCampaigns: number };
  byCampaign: (Counts & { campaignId: string; title: string })[];
  byPlacement: (Counts & { placementId: string })[];
  overTime: (Counts & { date: string })[];
}

export function campaignState(c: Campaign, now = Date.now()) {
  if (c.status !== 'active') return 'Inactive';
  if (c.endDate && Date.parse(c.endDate) <= now) return 'Expired';
  return Date.parse(c.startDate) > now ? 'Scheduled' : 'Live';
}
