export type Screen = 'menu' | 'mission_select' | 'gameplay';
export type PlacementId = 'position-01' | 'position-02';
export type Stage = 'rendered' | 'visible' | 'viewable';

export interface Ad {
  campaignId: string;
  title: string;
  description: string;
  imageUrl: string;
  destinationUrl: string;
  endDate: string | null;
  token: string;
}

export interface ActiveAds {
  rotationIntervalSeconds: number;
  placements: { placementId: PlacementId; ads: Ad[] }[];
}

export interface AdsOptions {
  apiUrl: string;
  /** Containers the game reserves outside its play area. */
  slots: Record<PlacementId, HTMLElement>;
}
