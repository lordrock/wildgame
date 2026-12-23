import type { ActiveAds, Screen, Stage } from './types';

export function visitorId(): string {
  const make = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
  try {
    let id = localStorage.getItem('wf_ad_visitor');
    if (!id) localStorage.setItem('wf_ad_visitor', (id = make()));
    return id;
  } catch {
    return make();
  }
}

/** Resolves to null on any failure: the game must keep working without ads. */
export async function fetchAds(apiUrl: string, screen: Screen): Promise<ActiveAds | null> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 5000);
  try {
    const res = await fetch(`${apiUrl}/api/ads/active?location=${screen}`, { signal: abort.signal });
    if (!res.ok) return null;
    const data = (await res.json()) as ActiveAds;
    return Array.isArray(data?.placements) ? data : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function sendImpression(apiUrl: string, token: string, visitor: string, stage: Stage): void {
  try {
    void fetch(`${apiUrl}/api/ads/impression`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, visitorId: visitor, stage }),
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    /* analytics never breaks the game */
  }
}
