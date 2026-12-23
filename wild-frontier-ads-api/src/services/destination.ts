import { isIP } from 'net';
import { env } from '../config/env';

// Returns a normalised URL, or null when the destination is not allowed.
export function safeDestination(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  if (url.username || url.password) return null;

  const host = url.hostname.toLowerCase();
  const bare = host.replace(/^\[|\]$/g, '');
  if (isIP(bare) || !host.includes('.') || host.endsWith('.local') || host.endsWith('.localhost')) return null;

  // Advertisers may use any public http(s) domain. ALLOWED_DESTINATION_HOSTS
  // remains available for deployments that want an application-level policy,
  // but it must not reject normal production campaign URLs by default.
  // Keep the advertiser's exact URL. URL is used only for validation; do not
  // normalize it, append a slash, or otherwise change the redirect target.
  return raw.trim();
}

/**
 * Environment-controlled starter ads must use the current Render value even
 * when an older starter document already exists in MongoDB.
 */
export function starterDestination(title: string, stored: string): string {
  const match = title.match(/^Starter ad (\d+)$/);
  const configured = match && env.DEFAULT_AD_URLS[Number(match[1]) - 1];
  return configured && safeDestination(configured) ? configured.trim() : stored;
}
