// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createWildFrontierAds } from '../src';
import { pickAd } from '../src/rotation';
import type { Ad, PlacementId } from '../src/types';

const ad = (id: string, extra: Partial<Ad> = {}): Ad => ({
  campaignId: id,
  title: `Title ${id}`,
  description: `Text ${id}`,
  imageUrl: `https://cdn.test/${id}.png`,
  destinationUrl: `https://${id}.example.com/`,
  endDate: null,
  token: `token-${id}`,
  ...extra,
});

let queues: Record<PlacementId, Ad[]>;
let online: boolean;

class FakeImage {
  onload?: () => void;
  onerror?: () => void;
  set src(value: string) {
    queueMicrotask(() => (value.includes('broken') ? this.onerror?.() : this.onload?.()));
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  online = true;
  queues = { 'position-01': [ad('a'), ad('b')], 'position-02': [ad('c')] };
  vi.stubGlobal('Image', function () {
    const el = document.createElement('img');
    const fake = new FakeImage();
    Object.defineProperty(el, 'src', { set: (v: string) => ((fake.onload = () => el.onload?.(new Event('load'))), (fake.onerror = () => el.onerror?.(new Event('error'))), (fake.src = v)) });
    return el;
  });
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (!online) throw new Error('offline');
    const body = { rotationIntervalSeconds: 60, placements: Object.entries(queues).map(([placementId, ads]) => ({ placementId, ads })) };
    return { ok: true, json: async () => (url.includes('/active') ? body : {}) };
  }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function setup() {
  const one = document.createElement('div');
  const two = document.createElement('div');
  const ads = createWildFrontierAds({ apiUrl: 'https://api.test/', slots: { 'position-01': one, 'position-02': two } });
  const title = (el: HTMLElement) => el.querySelector('.wf-ad__title')?.textContent;
  return { ads, one, two, shown: () => [title(one), title(two)] };
}
const settle = () => vi.advanceTimersByTimeAsync(10);
const rotate = () => vi.advanceTimersByTimeAsync(60_010);

describe('pickAd', () => {
  it('avoids the other position only when there is an alternative', () => {
    expect(pickAd([ad('a'), ad('b')], null, 0, false, 'a')!.ad.campaignId).toBe('b');
    expect(pickAd([ad('a')], null, 0, false, 'a')!.ad.campaignId).toBe('a');
  });
});

describe('ad client', () => {
  it('shows both labelled positions and rotates every 60 seconds', async () => {
    const t = setup();
    t.ads.setScreen('menu');
    await settle();
    expect(t.shown()).toEqual(['Title a', 'Title c']);
    expect(t.one.textContent).toContain('Advertisement');
    expect(t.one.querySelector('form')!.action).toBe('https://api.test/api/ads/click');
    await rotate();
    expect(t.shown()).toEqual(['Title b', 'Title c']);
    expect(t.one.querySelector<HTMLInputElement>('input[name=token]')!.value).toBe('token-b');
  });

  it('keeps rotating when both positions share the same two campaigns', async () => {
    queues = { 'position-01': [ad('a'), ad('b')], 'position-02': [ad('a'), ad('b')] };
    const t = setup();
    t.ads.setScreen('menu');
    await settle();
    expect(t.shown()).toEqual(['Title a', 'Title b']);
    await rotate();
    expect(t.shown()).toEqual(['Title b', 'Title a']);
    await rotate();
    expect(t.shown()).toEqual(['Title a', 'Title b']);
  });

  it('skips expired and broken campaigns', async () => {
    queues['position-01'] = [ad('old', { endDate: '2000-01-01' }), ad('broken'), ad('b')];
    const t = setup();
    t.ads.setScreen('menu');
    await settle();
    expect(t.shown()[0]).toBe('Title b');
  });

  it('never throws when the service is down, and keeps rotating what it has', async () => {
    online = false;
    const t = setup();
    t.ads.setScreen('menu');
    await settle();
    expect(t.shown()).toEqual([undefined, undefined]);
    online = true;
    await rotate();
    expect(t.shown()).toEqual(['Title a', 'Title c']);
    online = false;
    await rotate();
    expect(t.shown()).toEqual(['Title b', 'Title c']);
  });

  it('does not let keys reach the ad in gameplay, and blocks scripted clicks', async () => {
    const t = setup();
    t.ads.setScreen('gameplay');
    await settle();
    const link = t.one.querySelector('button')!;
    expect(link.tabIndex).toBe(-1);
    expect(link.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', cancelable: true }))).toBe(false);
    const submit = new Event('submit', { cancelable: true });
    expect(t.one.querySelector('form')!.dispatchEvent(submit)).toBe(false);
  });

  it('clears both positions when the screen has no ads', async () => {
    const t = setup();
    t.ads.setScreen('menu');
    await settle();
    t.ads.setScreen(null);
    expect(t.one.childElementCount + t.two.childElementCount).toBe(0);
  });
});
