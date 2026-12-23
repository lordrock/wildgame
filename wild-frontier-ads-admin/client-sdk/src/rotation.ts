import type { Ad } from './types';

export const isLive = (ad: Ad, now = Date.now()) => !ad.endDate || Date.parse(ad.endDate) > now;

/**
 * Chooses what a position shows.
 * advance=false keeps the current campaign (screen changes, first load).
 * `avoid` is the other position's campaign, skipped when there is an alternative.
 */
export function pickAd(
  queue: Ad[],
  currentId: string | null,
  currentIndex: number,
  advance: boolean,
  avoid: string | null
): { ad: Ad; index: number } | null {
  if (!queue.length) return null;
  const found = queue.findIndex((a) => a.campaignId === currentId);
  let start: number;
  if (found >= 0) start = advance ? found + 1 : found;
  else start = currentId ? currentIndex : 0; // current one disappeared: its successor slid into place

  for (let step = 0; step < queue.length; step++) {
    const index = (start + step) % queue.length;
    if (queue[index].campaignId !== avoid) return { ad: queue[index], index };
  }
  const index = start % queue.length;
  return { ad: queue[index], index };
}
