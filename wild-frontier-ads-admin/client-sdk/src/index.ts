import { fetchAds, sendImpression, visitorId } from './api';
import { renderAd } from './render';
import { isLive, pickAd } from './rotation';
import type { ActiveAds, Ad, AdsOptions, PlacementId, Screen } from './types';
import { watchViewability } from './viewability';

export * from './types';

interface Slot {
  element: HTMLElement;
  campaignId: string | null;
  index: number;
  shown: string;
  stopWatching: () => void;
}

const IDS: PlacementId[] = ['position-01', 'position-02'];

const loadImage = (src: string) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    const image = new Image();
    const timer = setTimeout(() => resolve(null), 5000);
    image.onload = () => (clearTimeout(timer), resolve(image));
    image.onerror = () => (clearTimeout(timer), resolve(null));
    image.src = src;
  });

export function createWildFrontierAds(options: AdsOptions) {
  const apiUrl = options.apiUrl.replace(/\/$/, '');
  const visitor = visitorId();
  const slots = Object.fromEntries(
    IDS.map((id) => [id, { element: options.slots[id], campaignId: null, index: 0, shown: '', stopWatching: () => undefined }])
  ) as Record<PlacementId, Slot>;

  let screen: Screen | null = null;
  let data: ActiveAds | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let generation = 0; // discards work started for a screen the player has left

  const clear = (slot: Slot) => {
    slot.stopWatching();
    slot.element.replaceChildren();
    slot.shown = '';
  };

  async function show(id: PlacementId, advance: boolean, run: number) {
    const slot = slots[id];
    // Only the second position avoids the first. If both avoided each other, two shared campaigns would never rotate.
    const avoid = id === IDS[0] ? null : slots[IDS[0]].campaignId;
    let queue: Ad[] = (data?.placements.find((p) => p.placementId === id)?.ads ?? []).filter((a) => isLive(a));

    while (queue.length) {
      const pick = pickAd(queue, slot.campaignId, slot.index, advance, avoid)!;
      const { ad } = pick;
      const signature = JSON.stringify([ad.campaignId, ad.title, ad.description, ad.imageUrl, ad.destinationUrl]);
      slot.campaignId = ad.campaignId;
      slot.index = pick.index;

      if (signature === slot.shown) {
        // Same creative: refresh the token without flashing or re-counting.
        const input = slot.element.querySelector<HTMLInputElement>('input[name=token]');
        if (input) input.value = ad.token;
        return;
      }
      const image = await loadImage(ad.imageUrl);
      if (run !== generation) return;
      if (!image) {
        queue = queue.filter((a) => a !== ad); // unavailable: skip it
        advance = false;
        continue;
      }
      slot.stopWatching();
      const card = renderAd(ad, image, apiUrl, visitor, () => screen);
      slot.element.replaceChildren(card); // message, image and link swap together
      slot.shown = signature;
      sendImpression(apiUrl, ad.token, visitor, 'rendered');
      slot.stopWatching = watchViewability(card, (stage) => sendImpression(apiUrl, ad.token, visitor, stage));
      return;
    }
    clear(slot);
    slot.campaignId = null;
  }

  async function update(advance: boolean) {
    const run = generation;
    const target = screen;
    if (!target) return;
    const fresh = await fetchAds(apiUrl, target);
    if (run !== generation) return;
    if (fresh) data = fresh; // otherwise keep rotating what we already have
    // One after the other, so the second position can avoid duplicating the first.
    for (const id of IDS) await show(id, advance, run);
    if (run !== generation) return;
    const seconds = data?.rotationIntervalSeconds ?? 60;
    clearTimeout(timer);
    timer = setTimeout(tick, Math.max(10, seconds) * 1000);
  }

  const safely = (work: Promise<void>) => void work.catch((e) => console.warn('[ads]', e));

  function tick() {
    if (document.hidden) timer = setTimeout(tick, 1000);
    else safely(update(true));
  }

  return {
    /** Call on every screen change. Pass null where ads are not wanted. */
    setScreen(next: Screen | null) {
      if (next === screen) return;
      screen = next;
      generation++;
      clearTimeout(timer);
      data = null;
      IDS.forEach((id) => clear(slots[id]));
      if (next) safely(update(false));
    },
    destroy() {
      screen = null;
      generation++;
      clearTimeout(timer);
      IDS.forEach((id) => clear(slots[id]));
    },
  };
}
